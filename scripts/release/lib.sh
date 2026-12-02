# shellcheck shell=bash
# Shared by scripts/release/*.sh: sourced, never run on its own. They run in
# .github/workflows/release-finish.yml, and by hand from a checkout with `gh`
# and `eas` logged in (DRY_RUN=1 writes files but uploads, dispatches and
# notifies nothing). Everything arrives through the environment: a tag typed
# into a dispatch form is data here, never shell.
#
# The contract with metri.info (lib/releases/github.ts there): a release tag is
# `metri-v<version>` (its TAG_RE) and carries `metri-<version>.apk`,
# `metri-<version>.apk.sha256` and `release.json`. Never `releases/latest`:
# release-please creates the release well before its files are attached.

set -euo pipefail

TAG_RE='^metri-v([0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?)$'

# The profile release-apk.yml builds: an APK on the `beta` channel.
EAS_PROFILE=preview

# Coupled to release-apk.yml's `run-name`: how a dispatched run names its tag.
RELEASE_APK_TITLE='Release APK'

NOTIFY_URL=https://metri.info/api/releases/notify

# jq: `missing` is the list of files a release (a GitHub API release object)
# still lacks. An asset mid-upload is not `uploaded`, so it counts as missing.
JQ_MISSING='def missing:
  (.tag_name | sub("^metri-v"; "")) as $v
  | ["metri-\($v).apk", "metri-\($v).apk.sha256", "release.json"]
    - [.assets[] | select(.state == "uploaded") | .name];'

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
# For a defect only (a call that fails, an answer that cannot be read): a red
# run emails the owner, and a state that holds until someone acts would do so
# on every 15-minute check. resolve.sh's `stuck` is the green way to say one.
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
