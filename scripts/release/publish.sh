#!/usr/bin/env bash
# Publishes a release on EAS from a checkout of its tag (the current directory,
# dependencies installed), as decide.sh chose:
#   KIND=apk  builds the APK (`preview` profile, which listens on the `beta`
#             channel) and WAITS for EAS to finish it. Output `build`: the path
#             of the finished build's JSON, which attach.sh downloads from
#   KIND=ota  publishes the update to the `beta` channel. Output `runtime`: the
#             runtimeVersion EAS stamped on it
#
#   TAG          the release tag
#   FINGERPRINT  fingerprint.sh's output: what EAS must stamp
#   WORK_DIR     where the JSON goes (lib.sh: the runner's temp dir)
# Run WITHOUT the GitHub token: eas-cli and the app config it evaluates are
# third-party code. No dry run: publishing is all this does.

# shellcheck source=scripts/release/lib.sh
. "$(dirname "$0")/lib.sh"

read_tag
[ -n "${FINGERPRINT:-}" ] || fail "No runtime fingerprint for \`$TAG\` (FINGERPRINT is empty)."

case "${KIND:-}" in
  apk)
    # `--wait` holds the job until EAS has finished the build (1.25.0 queued
    # for about two hours; the job's timeout is the bound). `--output` is no
    # option, EAS rejects it for cloud builds: attach.sh downloads the artifact
    # from the URL the finished build reports. With `--json` eas-cli prints the
    # builds when they end, and exits non-zero for an errored one but zero for
    # a cancelled one: the status below decides, not the exit code.
    rc=0
    eas build --platform "$PLATFORM" --profile "$EAS_PROFILE" \
      --non-interactive --wait --json >"$WORK_DIR/builds.json" || rc=$?
    jq '.[0] // empty' "$WORK_DIR/builds.json" >"$WORK_DIR/build.json" 2>/dev/null || true
    [ -s "$WORK_DIR/build.json" ] ||
      fail "\`eas build\` for \`$TAG\` exited $rc and reported no build. Read its log above."
    id=$(jq -r .id "$WORK_DIR/build.json")
    status=$(jq -r '.status | ascii_upcase | gsub("-"; "_")' "$WORK_DIR/build.json")
    link=$(jq -r --arg owner "$(jq -r .expo.owner app.json)" --arg slug "$(jq -r .expo.slug app.json)" \
      "$JQ_BUILD_LINK" "$WORK_DIR/build.json")
    [ "$status" = FINISHED ] ||
      fail "\`$TAG\`: EAS build $link is $status. Read its logs; to build it again, dispatch release.yml with \`$TAG\`."
    # attach.sh writes the runtime EAS stamped. One that differs from the
    # fingerprint means fingerprint.sh no longer matches EAS, and the next
    # release could misjudge APK against OTA: say so, the APK itself is good.
    runtime=$(jq -r '.runtime.version // .runtimeVersion // empty' "$WORK_DIR/build.json")
    [ "$runtime" = "$FINGERPRINT" ] ||
      annotate warning "EAS stamped runtime '$runtime' on build $id, but fingerprint.sh computed '$FINGERPRINT'. Fix fingerprint.sh before the next release."
    say "EAS build [$id]($link) finished."
    output build "$WORK_DIR/build.json"
    ;;
  ota)
    # `--channel`, never `--auto`: `--auto` publishes to an EAS branch named
    # after the git branch, and the `beta` channel the APK listens on would
    # never see it. The channel resolves its branch on EAS's side.
    eas update --channel "$EAS_CHANNEL" --platform "$PLATFORM" --non-interactive \
      --message "metri $VERSION" --json >"$WORK_DIR/update.json" ||
      fail "\`eas update\` failed for \`$TAG\`. Read its log above; to publish it again, dispatch release.yml with \`$TAG\`."
    runtime=$(jq -r --arg platform "$PLATFORM" \
      '[.[] | select(.platform == $platform)][0].runtimeVersion // empty' "$WORK_DIR/update.json" 2>/dev/null) || true
    [ -n "$runtime" ] || fail "\`eas update\` for \`$TAG\` reported no $PLATFORM update."
    # The update reaches only installs of its runtime. decide.sh chose OTA
    # because the fingerprint is the APK release's runtime; an update stamped
    # otherwise reaches none of them, and the release must not say it does.
    [ "$runtime" = "$FINGERPRINT" ] ||
      fail "EAS stamped runtime '$runtime' on the update for \`$TAG\`, but fingerprint.sh computed '$FINGERPRINT'. It reaches no install of the APK release; fix fingerprint.sh, then dispatch release.yml with \`$TAG\`."
    group=$(jq -r --arg platform "$PLATFORM" '[.[] | select(.platform == $platform)][0].group // empty' "$WORK_DIR/update.json")
    say "Published update group \`$group\` to the \`$EAS_CHANNEL\` channel (runtime \`$runtime\`)."
    output runtime "$runtime"
    ;;
  *)
    fail "KIND is '${KIND:-}', not apk or ota."
    ;;
esac
