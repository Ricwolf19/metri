#!/usr/bin/env bash
# Decides what release-finish.yml re-attaches for one release, and says why in
# the job summary. That workflow is the manual way out for a release whose run
# ran out of time waiting on EAS, or whose upload or webhook failed; it never
# builds or publishes. Read-only.
#
# The kind is the one the release run published, read back from what it left:
#   release.json says `kind` "ota"  → `ota`: release.json is written again from
#                                     its runtimeVersion (output `runtime`)
#   anything else                   → `apk`: the newest EAS build of the tag's
#     (an APK release.json, or none:  exact commit, version and profile, once it
#     the wait ran out)               has finished (output `build`, the path of
#                                     its JSON)
# An OTA release with no release.json at all (its upload failed after the
# update was published) has no build either: it fails with the way out, which
# is dispatching release.yml with the tag again. So does a build that is still
# running, errored, was cancelled, or whose APK expired.
#
#   TAG       the release tag (metri-v<version>)
#   WORK_DIR  scratch directory (lib.sh: the runner's temp dir by default)
# Outputs `version` and `kind`, and `build` or `runtime`.

# shellcheck source=scripts/release/lib.sh
. "$(dirname "$0")/lib.sh"

read_tag
output version "$VERSION"
work=$WORK_DIR
rebuild="To build it again, dispatch release.yml with \`$TAG\`: it decides, publishes and attaches in one run."

release=$(gh api "repos/$REPO/releases/tags/$TAG") || fail "No GitHub release for tag \`$TAG\`."
read_release_json "$release"

if [ "$(jq -r '.kind // empty' <<<"${RELEASE_JSON:-null}" 2>/dev/null)" = ota ]; then
  runtime=$(jq -r '.runtimeVersion // empty' <<<"$RELEASE_JSON")
  [ -n "$runtime" ] || fail "The release.json of \`$TAG\` names no runtimeVersion."
  say "\`$TAG\` is an OTA release of runtime \`$runtime\`: writing its release.json again."
  output runtime "$runtime"
  output kind ota
  exit 0
fi

# The exact commit the tag names, and the version its app.json carries:
# release-please bumps both in one commit, and EAS records that commit on the
# build release.yml made from a checkout of the tag.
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

# Listing builds needs only the project id. The real app config resolves its
# plugins from node_modules, which would cost a full install, so eas-cli reads
# a stub project that names the same id.
project="$work/eas-project"
mkdir -p "$project"
printf '{ "private": true }\n' >"$project/package.json"
jq '{expo: {name: .expo.name, slug: .expo.slug, owner: .expo.owner,
  extra: {eas: {projectId: .expo.extra.eas.projectId}}}}' <<<"$app_json" >"$project/app.json"

# eas-cli needs no GitHub token, and in the workflow that one can write to the
# repo: it never reaches eas-cli or its dependencies.
if ! (cd "$project" && env -u GH_TOKEN -u GITHUB_TOKEN eas build:list --platform "$PLATFORM" \
  --build-profile "$EAS_PROFILE" --app-version "$VERSION" --git-commit-hash "$commit" \
  --limit 10 --json --non-interactive) >"$work/builds.json" 2>"$work/eas.log"; then
  cat "$work/eas.log" >&2
  fail "\`eas build:list\` failed for \`$TAG\`."
fi

# The filters again, on our side: only this exact commit, version and profile
# can describe the release, whatever a CLI version does with its flags.
jq --arg commit "$commit" --arg version "$VERSION" --arg profile "$EAS_PROFILE" \
  --arg platform "$PLATFORM" '
  [.[] | select((.platform | ascii_downcase) == $platform and .gitCommitHash == $commit
    and .appVersion == $version and .buildProfile == $profile)]
  | sort_by(.createdAt) | last // empty' "$work/builds.json" >"$work/build.json"

[ -s "$work/build.json" ] ||
  fail "\`$TAG\` has no release.json and EAS has no \`$EAS_PROFILE\` build of $commit for $VERSION: nothing to attach. $rebuild"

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
      fail "\`$TAG\`: EAS build $link finished, but its APK expired on $(jq -r .expirationDate "$work/build.json"). $rebuild"
    say "\`$TAG\`: EAS build [$id]($link) finished. Attaching it."
    output build "$work/build.json"
    output kind apk
    ;;
  NEW | IN_QUEUE | IN_PROGRESS)
    fail "\`$TAG\`: EAS build $link is still $status. Dispatch release-finish.yml with \`$TAG\` again once it has finished."
    ;;
  ERRORED | CANCELED | CANCELLED | PENDING_CANCEL)
    fail "\`$TAG\`: the newest EAS build of $commit is $status: $link. Read its logs. $rebuild"
    ;;
  *)
    fail "\`$TAG\`: EAS build $link has a status this script does not know: '$status'."
    ;;
esac
