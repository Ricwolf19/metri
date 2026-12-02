#!/usr/bin/env bash
# Lists the releases that still need their files, as a JSON array of tags for
# release-finish.yml's matrix (output `tags`). A GitHub API call or two and
# nothing installed, so a check with nothing to do ends in seconds.
#
#   TAG         check only this tag, and list it even if it has its files
#               (a re-attach, after a rebuild)
#   SCAN_LIMIT  how many of the newest metri-v* releases to look at (5)

# shellcheck source=scripts/release/lib.sh
. "$(dirname "$0")/lib.sh"

if [ -n "${TAG:-}" ]; then
  read_tag
  gh api "repos/$REPO/releases/tags/$TAG" >/dev/null ||
    fail "No GitHub release for tag \`$TAG\`."
  say "Checking \`$TAG\` only: its newest build is attached even if it has its files."
  output tags "$(jq -cn --arg tag "$TAG" '[$tag]')"
  exit 0
fi

releases=$(gh api "repos/$REPO/releases?per_page=30") ||
  fail "Cannot list the releases of $REPO."
report=$(jq -c --arg re "$TAG_RE" --argjson limit "${SCAN_LIMIT:-5}" "$JQ_MISSING"'
  [.[] | select((.draft | not) and (.tag_name | test($re)))]
  | sort_by(.created_at) | reverse | .[:$limit]
  | map({tag: .tag_name, missing: missing})' <<<"$releases")

say "### Release files"
while IFS= read -r line; do say "$line"; done < <(jq -r '.[]
  | "- `\(.tag)`: "
    + if .missing == [] then "complete"
      else "missing " + (.missing | map("`\(.)`") | join(", ")) end' <<<"$report")

output tags "$(jq -c 'map(select(.missing != []) | .tag)' <<<"$report")"
