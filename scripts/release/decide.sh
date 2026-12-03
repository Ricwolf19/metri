#!/usr/bin/env bash
# Decides whether a release ships as an APK or as an OTA update (the release
# contract with metrifitness.com), and says why in the job summary. CI decides,
# never a person: the tag's runtime fingerprint against the runtimeVersion of
# the newest EARLIER release whose release.json is an APK release.
#   different, or no such release → `apk`: EAS builds it, and the release
#                                   carries the APK, its .sha256 and release.json
#   the same                      → `ota`: an `eas update` on the beta channel,
#                                   and the release carries release.json alone,
#                                   naming that APK release (`apkTag`): its APK
#                                   installs, then takes this update
#
#   TAG          the release tag (metri-v<version>)
#   FINGERPRINT  fingerprint.sh's output, from a checkout of the tag
# Run from that checkout: its app.json must carry the tag's version. Read-only.
# Outputs `version` and `kind`.

# shellcheck source=scripts/release/lib.sh
. "$(dirname "$0")/lib.sh"

read_tag
output version "$VERSION"
[ -n "${FINGERPRINT:-}" ] || fail "No runtime fingerprint for \`$TAG\` (FINGERPRINT is empty)."

# Fail before an EAS build or update nobody can attach: the tag needs a
# release, and release-please bumps app.json in the tagged commit.
app_version=$(jq -r '.expo.version // empty' app.json)
[ "$app_version" = "$VERSION" ] ||
  fail "Tag \`$TAG\` does not match app.json version '$app_version'."
gh api "repos/$REPO/releases/tags/$TAG" >/dev/null || fail "No GitHub release for tag \`$TAG\`."

find_apk_release
if [ -z "$APK_RELEASE" ]; then
  say "\`$TAG\`: **APK release.** No earlier release is an APK release to compare with."
  output kind apk
  exit 0
fi

base=$(jq -r .tag <<<"$APK_RELEASE")
base_runtime=$(jq -r .runtimeVersion <<<"$APK_RELEASE")
if [ "$base_runtime" = "$FINGERPRINT" ]; then
  say "\`$TAG\`: **OTA release.** Its runtime \`$FINGERPRINT\` is \`$base\`'s, the newest APK release: an update on the \`$EAS_CHANNEL\` channel reaches every install of it."
  output kind ota
else
  say "\`$TAG\`: **APK release.** Its runtime \`$FINGERPRINT\` differs from \`$base_runtime\` of \`$base\`, the newest APK release: the native layer changed."
  output kind apk
fi
