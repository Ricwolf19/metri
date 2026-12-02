#!/usr/bin/env bash
# Decides what release-finish.yml does for one release, and says why in the job
# summary. Read-only: it uploads, dispatches and notifies nothing.
#
#   TAG       the release tag (metri-v<version>)
#   FORCE=1   act even if the release already has its files (a re-attach)
#   WORK_DIR  scratch directory (lib.sh: the runner's temp dir by default)
#
# Outputs `version`, and `action`:
#   attach  the newest EAS build of the tagged commit has finished; `build` is
#           the path of its JSON
#   wait    that build is still queued or building, or a release-apk.yml run of
#           the tag is still under way; the next check looks again
#   queue   there is no build, and release-apk.yml was never dispatched for the
#           tag: the workflow dispatches it, once
#   stuck   only a rebuild helps: the newest build errored, was cancelled or
#           its APK expired, or a dispatched release-apk.yml run left no build.
#           A warning on the run page and the summary say so and how to
#           rebuild, and the step SUCCEEDS (`stuck` below says why)
#   done    another run attached the files meanwhile
# Rebuilding is a person's call: an automatic retry of a broken build would
# loop every 15 minutes. It fails (a red run) only on a defect: a gh or eas
# call that fails, an answer it cannot read, a tag app.json disagrees with, a
# build status it does not know.

# shellcheck source=scripts/release/lib.sh
. "$(dirname "$0")/lib.sh"

# A release only a person can move on, named with its state and its link as a
# warning on the run page and in the summary, beside the way out. The step
# stays green: the scan lists the release on every 15-minute check until
# someone rebuilds, and a red run each time was up to 96 failure emails a day
# (owner's call, 2026-12-01: notify only once it all succeeded, which is the
# webhook after the files are attached).
stuck() {
  annotate warning "$1"
  say "**Needs a rebuild:** $1"
  say "To rebuild, dispatch release-apk.yml with \`$TAG\` (Actions → Release APK → Run workflow, or \`gh workflow run release-apk.yml -f tag=$TAG\`)."
  if [ "${FORCE:-0}" = 1 ]; then
    say "Once that build has finished, dispatch release-finish.yml with \`$TAG\` again to attach it."
  else
    say "The next check attaches the new build once EAS has finished it. Until then every check repeats this warning, and none of them fails."
  fi
  output action stuck
  exit 0
}

# Nothing to do yet; the next 15-minute check looks again.
waiting() {
  say "\`$TAG\`: waiting. $1"
  if [ "${FORCE:-0}" = 1 ]; then
    say "The 15-minute check skips a release that already has its files: dispatch release-finish.yml with \`$TAG\` again once its build has finished."
  fi
  output action wait
  exit 0
}

# release-please's own run calls release-apk.yml right after cutting the
# release, and that job queues the build in about a minute (capped at 15).
# Until this long after publishing, a release with no build is still that
# run's to queue: dispatching another would build the same commit twice.
GRACE_MINUTES=30

read_tag
output version "$VERSION"
work=$WORK_DIR

release=$(gh api "repos/$REPO/releases/tags/$TAG") ||
  fail "No GitHub release for tag \`$TAG\`."

if [ "${FORCE:-0}" != 1 ]; then
  missing=$(jq -r "$JQ_MISSING"' missing | join(", ")' <<<"$release")
  if [ -z "$missing" ]; then
    say "\`$TAG\` already has its files (another run attached them)."
    output action done
    exit 0
  fi
fi

# The exact commit the tag names, and the version its app.json carries:
# release-please bumps both in one commit, and EAS records that commit on the
# build release-apk.yml queued from a checkout of the tag.
commit=$(gh api "repos/$REPO/commits/refs/tags/$TAG" --jq .sha) ||
  fail "Cannot resolve the commit of tag \`$TAG\`."
app_json=$(gh api -H 'Accept: application/vnd.github.raw+json' \
  "repos/$REPO/contents/app.json?ref=$commit") ||
  fail "Cannot read app.json at $commit (tag \`$TAG\`)."
app_version=$(jq -r '.expo.version // empty' <<<"$app_json")
[ "$app_version" = "$VERSION" ] ||
  fail "Tag \`$TAG\` does not match app.json version '$app_version' at $commit."
owner=$(jq -r '.expo.owner // empty' <<<"$app_json")
slug=$(jq -r '.expo.slug // empty' <<<"$app_json")

# The newest release-apk.yml run dispatched for the tag (this workflow's, or a
# rebuild by hand). While it is under way it is about to queue a newer build
# than any EAS lists, so the build it replaces is not judged: an errored one
# would warn, a finished one would be attached. The two workflows' jobs used
# to share a concurrency group for this, but GitHub cancels a PENDING job when
# a newer one joins its group, so a check could cancel the very run it had
# just dispatched, and that run left no build.
runs=$(gh run list --repo "$REPO" --workflow release-apk.yml --event workflow_dispatch \
  --limit 100 --json displayTitle,status,conclusion,url,createdAt) ||
  fail "Cannot list the release-apk.yml runs of $REPO."
run=$(jq -c --arg title "$RELEASE_APK_TITLE $TAG" \
  '[.[] | select(.displayTitle == $title)] | sort_by(.createdAt) | last // empty' <<<"$runs")
if [ -n "$run" ] && [ "$(jq -r .status <<<"$run")" != completed ]; then
  waiting "release-apk.yml is queueing a build ($(jq -r .url <<<"$run"))."
fi

# Listing builds needs only the project id. The real app config resolves its
# plugins from node_modules, which would cost a full install on every check,
# so eas-cli reads a stub project that names the same id.
project="$work/eas-project"
mkdir -p "$project"
printf '{ "private": true }\n' >"$project/package.json"
jq '{expo: {name: .expo.name, slug: .expo.slug, owner: .expo.owner,
  extra: {eas: {projectId: .expo.extra.eas.projectId}}}}' <<<"$app_json" >"$project/app.json"

# eas-cli needs no GitHub token, and in the workflow that one can write to the
# repo: it never reaches eas-cli or its dependencies.
if ! (cd "$project" && env -u GH_TOKEN -u GITHUB_TOKEN eas build:list --platform android \
  --build-profile "$EAS_PROFILE" --app-version "$VERSION" --git-commit-hash "$commit" \
  --limit 10 --json --non-interactive) >"$work/builds.json" 2>"$work/eas.log"; then
  cat "$work/eas.log" >&2
  fail "\`eas build:list\` failed for \`$TAG\`."
fi

# The filters again, on our side: only this exact commit, version and profile
# can describe the release, whatever a CLI version does with its flags.
jq --arg commit "$commit" --arg version "$VERSION" --arg profile "$EAS_PROFILE" '
  [.[] | select(.platform == "ANDROID" and .gitCommitHash == $commit
    and .appVersion == $version and .buildProfile == $profile)]
  | sort_by(.createdAt) | last // empty' "$work/builds.json" >"$work/build.json"

if [ ! -s "$work/build.json" ]; then
  age=$(jq -r 'now - (.published_at | fromdateiso8601) | floor' <<<"$release")
  if [ "$age" -lt $((GRACE_MINUTES * 60)) ]; then
    waiting "Published $((age / 60)) min ago, and release-apk.yml has not queued its build of $commit yet."
  fi
  if [ -z "$run" ]; then
    say "\`$TAG\`: no EAS build of $commit, and release-apk.yml was never dispatched for it: queueing one."
    output action queue
    exit 0
  fi
  # The run is over (one under way was waited on above) and left nothing.
  stuck "\`$TAG\`: release-apk.yml ran ($(jq -r .url <<<"$run"), $(jq -r .conclusion <<<"$run")) but EAS has no \`$EAS_PROFILE\` build of $commit for $VERSION. Read that run."
fi

id=$(jq -r .id "$work/build.json")
status=$(jq -r '.status | ascii_upcase | gsub("-"; "_")' "$work/build.json")
link=$(jq -r --arg owner "$owner" --arg slug "$slug" "$JQ_BUILD_LINK" "$work/build.json")

case "$status" in
  FINISHED)
    # Internal-distribution artifacts expire on EAS; past that date there is
    # nothing to download, only a rebuild.
    expired=$(jq -r '(.expirationDate // empty) | sub("\\.[0-9]+Z$"; "Z")
      | fromdateiso8601 < now' "$work/build.json")
    [ "$expired" != true ] ||
      stuck "\`$TAG\`: EAS build $link finished, but its APK expired on $(jq -r .expirationDate "$work/build.json")."
    say "\`$TAG\`: EAS build [$id]($link) finished. Attaching it."
    output build "$work/build.json"
    output action attach
    ;;
  NEW | IN_QUEUE | IN_PROGRESS)
    waiting "EAS build [$id]($link) is $status; the next check picks it up."
    ;;
  ERRORED | CANCELED | CANCELLED | PENDING_CANCEL)
    stuck "\`$TAG\`: the newest EAS build of $commit is $status: $link. Read its logs."
    ;;
  *)
    fail "\`$TAG\`: EAS build $link has a status this script does not know: '$status'."
    ;;
esac
