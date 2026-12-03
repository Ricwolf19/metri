# shellcheck shell=bash
# Shared by scripts/release/*.sh: sourced, never run on its own. They run in
# .github/workflows/release.yml (and release-finish.yml, its manual re-attach),
# and by hand from a checkout with `gh` and `eas` logged in (DRY_RUN=1: attach.sh
# writes the files and uploads nothing, notify.sh sends nothing). Everything
# arrives through the environment: a tag typed into a dispatch form is data
# here, never shell.
#
# The contract with metrifitness.com (lib/releases/github.ts there): a release tag is
# `metri-v<version>` (its TAG_RE) and carries `release.json`, and an APK release
# also `metri-<version>.apk` and `metri-<version>.apk.sha256`. Never
# `releases/latest`: release-please creates the release well before its files
# are attached.

set -euo pipefail

TAG_RE='^metri-v([0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?)$'

# Android only for now. The fingerprint, the build and the update all take this
# platform, so iOS is a second value here (and its own files), not a rewrite.
PLATFORM=android

# The profile release.yml builds (an APK) and the channel it listens on, which
# is the channel an OTA release publishes to.
EAS_PROFILE=preview
EAS_CHANNEL=beta

NOTIFY_URL=https://metrifitness.com/api/releases/notify

# jq: the expo.dev page of an EAS build object. Current eas-cli calls the
# project `app`, older ones `project`; $owner and $slug (app.json) cover both.
JQ_BUILD_LINK='(.app // .project // {}) as $p
  | "https://expo.dev/accounts/\($p.ownerAccount.name // $owner)/projects/\($p.slug // $slug)/builds/\(.id)"'

REPO=${REPO:-${GITHUB_REPOSITORY:-}}
if [ -z "$REPO" ]; then
  REPO=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
fi

# Scratch space for downloads and the files to attach: the runner's temp dir,
# or a fresh one for a run by hand.
WORK_DIR=${WORK_DIR:-${RUNNER_TEMP:-$(mktemp -d)}}

is_dry_run() { [ "${DRY_RUN:-0}" = 1 ]; }

# A line for the job summary, and for the log (all a local run has).
say() {
  printf '%s\n' "$*" >&2
  if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
    printf '%s\n' "$*" >>"$GITHUB_STEP_SUMMARY"
  fi
}

# A step output for the steps after this one; printed too, so a local run
# shows what the workflow would have acted on.
output() {
  printf '%s=%s\n' "$1" "$2"
  if [ -n "${GITHUB_OUTPUT:-}" ]; then
    printf '%s=%s\n' "$1" "$2" >>"$GITHUB_OUTPUT"
  fi
}

# An annotation on the run page (level `error` or `warning`), its message
# escaped the way the runner reads a workflow command back.
annotate() {
  local message=${2//%/%25}
  message=${message//$'\r'/%0D}
  message=${message//$'\n'/%0A}
  printf '::%s::%s\n' "$1" "$message"
}

# Fails the step with an annotation that names the problem on the run page.
fail() {
  annotate error "$*"
  say "**Failed:** $*"
  exit 1
}

# Validates TAG before it reaches a URL or a command line, and sets VERSION
# (`metri-v1.25.0` → `1.25.0`).
read_tag() {
  [[ ${TAG:-} =~ $TAG_RE ]] || fail "'${TAG:-}' is not a release tag (metri-v<version>)."
  VERSION=${BASH_REMATCH[1]}
}

# Sets RELEASE_JSON to a release's release.json, or to nothing when it has
# none (an APK release before its files are attached). $1 is the GitHub
# release object. A global, not printed: `fail` in a $(…) would only end the
# subshell, its annotation swallowed with the output.
read_release_json() {
  local id
  RELEASE_JSON=
  id=$(jq -r '[.assets[] | select(.name == "release.json" and .state == "uploaded")][0].id // empty' <<<"$1")
  [ -n "$id" ] || return 0
  RELEASE_JSON=$(gh api -H 'Accept: application/octet-stream' "repos/$REPO/releases/assets/$id") ||
    fail "Cannot read the release.json of \`$(jq -r .tag_name <<<"$1")\`."
}

# Sets APK_RELEASE to the release.json of the newest release before VERSION
# (by version number; drafts never count) whose release.json describes an APK
# it carries: `kind` "apk", or no `kind` (every release before OTA releases),
# and its `metri-<version>.apk` uploaded. With $1, only one whose
# runtimeVersion is $1. Empty when there is none: the first release ever, or a
# runtime no APK release has. A release without release.json is passed over,
# and so is an OTA release (it names its APK release instead).
find_apk_release() {
  local runtime=${1:-} releases tag
  APK_RELEASE=
  releases=$(gh api --paginate "repos/$REPO/releases?per_page=100" --jq '.[]') ||
    fail "Cannot list the releases of $REPO."
  while IFS= read -r tag; do
    read_release_json "$(jq -c --arg tag "$tag" 'select(.tag_name == $tag)' <<<"$releases")"
    if jq -e --arg tag "$tag" --arg runtime "$runtime" '
        (.kind // "apk") == "apk" and .tag == $tag
        and .apk == "metri-\($tag | ltrimstr("metri-v")).apk"
        and ($runtime == "" or .runtimeVersion == $runtime)' <<<"$RELEASE_JSON" >/dev/null 2>&1; then
      APK_RELEASE=$RELEASE_JSON
      return 0
    fi
  done < <(jq -rs --arg re "$TAG_RE" --arg version "$VERSION" '
    def number: split("-")[0] | split(".") | map(tonumber);
    [.[] | select((.draft | not) and (.tag_name | test($re)))
      | (.tag_name | ltrimstr("metri-v")) as $v
      | select(($v | number) < ($version | number))
      | select(["release.json", "metri-\($v).apk"]
          - [.assets[] | select(.state == "uploaded") | .name] == [])
      | {tag: .tag_name, n: ($v | number)}]
    | sort_by(.n) | reverse | .[].tag' <<<"$releases")
}
