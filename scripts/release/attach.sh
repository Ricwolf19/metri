#!/usr/bin/env bash
# Writes a release's files and attaches them, `release.json` last. Its keys are
# a contract with metrifitness.com, in this order: version, tag, runtimeVersion, apk,
# sha256, sizeBytes, kind, apkTag. Add, never rename.
#   KIND=apk  from the finished EAS build BUILD: `metri-<version>.apk`, its
#             `.sha256` and release.json (`apkTag` is the tag itself)
#   KIND=ota  from the update's RUNTIME: release.json alone, naming the newest
#             earlier APK release of that runtime (`apkTag`), whose `apk`,
#             `sha256` and `sizeBytes` it copies: that APK installs, then takes
#             this release's update
#
#   TAG       the release tag; the version follows from it
#   BUILD     KIND=apk: the build's JSON (publish.sh's or resolve.sh's `build`)
#   RUNTIME   KIND=ota: the runtimeVersion (publish.sh's or resolve.sh's `runtime`)
#   WORK_DIR  where the files are written (lib.sh: the runner's temp dir)
#   DRY_RUN=1 write the files, upload nothing

# shellcheck source=scripts/release/lib.sh
. "$(dirname "$0")/lib.sh"

read_tag

case "${KIND:-}" in
  apk)
    [ -s "${BUILD:-}" ] || fail "No build to attach for \`$TAG\` (BUILD is empty)."
    build=$(cat "$BUILD")
    id=$(jq -r .id <<<"$build")
    url=$(jq -r '.artifacts.applicationArchiveUrl // .artifacts.buildUrl // empty' <<<"$build")
    [ -n "$url" ] || fail "EAS build $id reports no artifact URL."
    # The runtimeVersion EAS actually stamped on the build, which decides the
    # OTA updates an install can take and the next release's APK-or-OTA call.
    # Current eas-cli reports it as `runtime.version`, older ones as a
    # top-level `runtimeVersion`.
    runtime=$(jq -r '.runtime.version // .runtimeVersion // empty' <<<"$build")
    [ -n "$runtime" ] || fail "EAS build $id reports no runtimeVersion."

    apk="metri-$VERSION.apk"
    curl -fsSL --retry 3 --retry-all-errors "$url" -o "$WORK_DIR/$apk"
    # An APK is a zip. Anything else (an error page served as a 200) never ships.
    [ "$(head -c 2 "$WORK_DIR/$apk")" = PK ] || fail "The artifact at $url is not an APK."
    # GNU `sha256sum` on the runner; `shasum` prints the same line on a Mac.
    (cd "$WORK_DIR" && if command -v sha256sum >/dev/null; then sha256sum "$apk"; else shasum -a 256 "$apk"; fi) \
      >"$WORK_DIR/$apk.sha256"
    # Uploaded before release.json, which names them.
    assets=("$WORK_DIR/$apk" "$WORK_DIR/$apk.sha256")
    apk_release=$(jq -n --arg tag "$TAG" --arg apk "$apk" \
      --arg sha256 "$(cut -d' ' -f1 "$WORK_DIR/$apk.sha256")" \
      --argjson sizeBytes "$(wc -c <"$WORK_DIR/$apk" | tr -d ' ')" \
      '{apk: $apk, sha256: $sha256, sizeBytes: $sizeBytes, apkTag: $tag}')
    say "### APK $VERSION"
    say "From EAS build \`$id\` of \`$(jq -r .gitCommitHash <<<"$build")\`."
    ;;
  ota)
    runtime=${RUNTIME:-}
    [ -n "$runtime" ] || fail "No runtimeVersion for the update of \`$TAG\` (RUNTIME is empty)."
    find_apk_release "$runtime"
    [ -n "$APK_RELEASE" ] ||
      fail "No release before \`$TAG\` is an APK release of runtime \`$runtime\`: no APK takes this update."
    apk_release=$(jq '{apk, sha256, sizeBytes, apkTag: .tag}' <<<"$APK_RELEASE")
    assets=()
    say "### OTA update $VERSION"
    say "Runtime \`$runtime\`: installs of the APK of \`$(jq -r .apkTag <<<"$apk_release")\` take it."
    ;;
  *)
    fail "KIND is '${KIND:-}', not apk or ota."
    ;;
esac

jq -n --arg version "$VERSION" --arg tag "$TAG" --arg runtimeVersion "$runtime" \
  --arg kind "$KIND" --argjson apk "$apk_release" \
  '{version: $version, tag: $tag, runtimeVersion: $runtimeVersion,
    apk: $apk.apk, sha256: $apk.sha256, sizeBytes: $apk.sizeBytes,
    kind: $kind, apkTag: $apk.apkTag}' >"$WORK_DIR/release.json"

say '```json'
say "$(cat "$WORK_DIR/release.json")"
say '```'

if is_dry_run; then
  say "DRY_RUN: would upload ${#assets[@]} file(s) and then \`release.json\` to \`$TAG\` (written to $WORK_DIR)."
  exit 0
fi

# --clobber lets a re-attach replace the files instead of failing. GitHub's
# automatic "Source code" archives stay on the release; they cannot be removed
# and the site ignores them. The SHA-256 ships beside the APK: sideloaded
# installs bypass Play integrity checks, so it is the one way to verify a
# download by hand. release.json goes up last, on its own: it is what
# metrifitness.com trusts, so it never names an APK that is not there yet.
if [ "${#assets[@]}" -gt 0 ]; then
  gh release upload "$TAG" "${assets[@]}" --clobber --repo "$REPO"
fi
gh release upload "$TAG" "$WORK_DIR/release.json" --clobber --repo "$REPO"
say "Attached to [\`$TAG\`](https://github.com/$REPO/releases/tag/$TAG)."
