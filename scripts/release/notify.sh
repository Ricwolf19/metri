#!/usr/bin/env bash
# Tells metrifitness.com a release has its files, so the site revalidates now
# instead of on its cache timer (POST /api/releases/notify, body `{tag}`; the
# site re-reads everything else from GitHub, release.json's `kind` included).
# By the time this runs the release is already public (an APK attached, or an
# update published), so a failed notify only delays the site: the workflow
# step is continue-on-error and the job summary is where anyone would look for
# it. A missing secret skips it (forks, a repo not yet wired to the site).
#
#   TAG        the release tag
#   SECRET     METRI_RELEASE_WEBHOOK_SECRET
#   DRY_RUN=1  say what would be sent, send nothing

# shellcheck source=scripts/release/lib.sh
. "$(dirname "$0")/lib.sh"

read_tag
body=$(jq -cn --arg tag "$TAG" '{tag: $tag}')

if is_dry_run; then
  say "DRY_RUN: would POST $body to $NOTIFY_URL."
  exit 0
fi
if [ -z "${SECRET:-}" ]; then
  say "Release webhook: skipped (METRI_RELEASE_WEBHOOK_SECRET not set)."
  exit 0
fi
if curl -fsS --retry 3 --retry-all-errors -X POST "$NOTIFY_URL" \
  -H "Authorization: Bearer $SECRET" \
  -H 'content-type: application/json' \
  -d "$body"; then
  say "Release webhook: metrifitness.com notified for \`$TAG\`."
else
  # Not "re-run this job": that would build or publish the release again.
  # release-finish.yml re-attaches what the run left, then notifies.
  say "Release webhook: FAILED for \`$TAG\` — the release is published; dispatch release-finish.yml with \`$TAG\` or revalidate the site by hand."
  exit 1
fi
