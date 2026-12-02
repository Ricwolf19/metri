#!/usr/bin/env bash
# The runtime fingerprint of the checkout in the current directory: the
# `runtimeVersion` EAS stamps on a build or an update made from it (app.json's
# `fingerprint` policy, with fingerprint.config.js). `expo-updates
# runtimeversion:resolve` is the resolver eas-cli itself runs, and it gave the
# value EAS stamped on metri-v1.25.0 (0de9f157…) and metri-v1.26.0 (53a5ca45…)
# from checkouts of their commits.
#
# Run from the tag's checkout with its dependencies installed (the fingerprint
# hashes the native modules node_modules links), and WITHOUT the GitHub token:
# evaluating the app config runs its plugins, third-party code. Writes nothing
# into the checkout, which EAS uploads.
#
# Output `fingerprint`.

# shellcheck source=scripts/release/lib.sh
. "$(dirname "$0")/lib.sh"

npx expo-updates runtimeversion:resolve --platform "$PLATFORM" >"$WORK_DIR/fingerprint.json" ||
  fail "\`expo-updates runtimeversion:resolve\` failed."
fingerprint=$(jq -r '.runtimeVersion // empty' "$WORK_DIR/fingerprint.json" 2>/dev/null) || true
[ -n "$fingerprint" ] || fail "\`expo-updates runtimeversion:resolve\` reported no runtimeVersion."

say "Runtime fingerprint ($PLATFORM): \`$fingerprint\`."
output fingerprint "$fingerprint"
