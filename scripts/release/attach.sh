#!/usr/bin/env bash
# Turns one finished EAS build into its release's three files and attaches
# them: `metri-<version>.apk`, its `.sha256`, and `release.json` with version,
# tag, runtimeVersion, apk, sha256 and sizeBytes, in that order. Those keys
# are a contract with metri.info: add, never rename.
#
#   TAG       the release tag; the version follows from it
#   BUILD     the build's JSON object (resolve.sh's `build` output)
#   WORK_DIR  where the files are written (lib.sh: the runner's temp dir)
#   DRY_RUN=1 write the files, upload nothing

# shellcheck source=scripts/release/lib.sh
. "$(dirname "$0")/lib.sh"

read_tag
[ -s "${BUILD:-}" ] || fail "No build to attach for \`$TAG\` (BUILD is empty)."
build=$(cat "$BUILD")
cd "$WORK_DIR"

# `--output` never fetched this: EAS rejects it for cloud builds. The build
# reports its artifact URL instead.
url=$(jq -r '.artifacts.applicationArchiveUrl // .artifacts.buildUrl // empty' <<<"$build")
[ -n "$url" ] || fail "EAS build $(jq -r .id <<<"$build") reports no artifact URL."

# The runtimeVersion decides which OTA updates an install can take, so the
# site shows it next to each build. It comes from the build EAS actually made
# (fingerprint policy), not from a local recomputation that could disagree.
# Current eas-cli reports it as `runtime.version`, older ones as a top-level
# `runtimeVersion`.
runtime=$(jq -r '.runtime.version // .runtimeVersion // empty' <<<"$build")
[ -n "$runtime" ] || fail "EAS build $(jq -r .id <<<"$build") reports no runtimeVersion."

apk="metri-$VERSION.apk"
curl -fsSL --retry 3 --retry-all-errors "$url" -o "$apk"
# An APK is a zip. Anything else (an error page served as a 200) never ships.
[ "$(head -c 2 "$apk")" = PK ] || fail "The artifact at $url is not an APK."

# GNU `sha256sum` on the runner; `shasum` prints the same line on a Mac.
if command -v sha256sum >/dev/null; then sha256sum "$apk"; else shasum -a 256 "$apk"; fi >"$apk.sha256"
jq -n \
  --arg version "$VERSION" \
  --arg tag "$TAG" \
  --arg runtimeVersion "$runtime" \
  --arg apk "$apk" \
  --arg sha256 "$(cut -d' ' -f1 "$apk.sha256")" \
  --argjson sizeBytes "$(wc -c <"$apk" | tr -d ' ')" \
  '{version: $version,
    tag: $tag,
    runtimeVersion: $runtimeVersion,
    apk: $apk,
    sha256: $sha256,
    sizeBytes: $sizeBytes}' >release.json

say "### APK $VERSION"
say "From EAS build \`$(jq -r .id <<<"$build")\` of \`$(jq -r .gitCommitHash <<<"$build")\`."
say '```json'
say "$(cat release.json)"
say '```'

if is_dry_run; then
  say "DRY_RUN: would upload \`$apk\` and \`$apk.sha256\`, then \`release.json\`, to \`$TAG\` (written to $PWD)."
  exit 0
fi

# --clobber lets a re-attach replace the files instead of failing. GitHub's
# automatic "Source code" archives stay on the release; they cannot be removed
# and the site ignores them. The SHA-256 ships beside the APK: sideloaded
# installs bypass Play integrity checks, so it is the one way to verify a
# download by hand. release.json goes up last: it is what metri.info trusts,
# so it never names an APK that is not there yet, and until it is attached
# the scan keeps listing the release.
gh release upload "$TAG" "$apk" "$apk.sha256" --clobber --repo "$REPO"
gh release upload "$TAG" release.json --clobber --repo "$REPO"
say "Attached to [\`$TAG\`](https://github.com/$REPO/releases/tag/$TAG)."
