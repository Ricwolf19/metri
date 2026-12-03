# CI & release (`.github/`)

Read with the root `AGENTS.md`, whose "Commits & release" holds what a dependency change needs.
The release's logic lives in `scripts/release/`, one script per workflow step.

## CI & release (sideloaded beta — no store pushes a binary for you)

The workflows' own comments carry the why (`.github/workflows/`). Breakable rules:

- Never pass `--output` to a cloud `eas build`; `attach.sh` downloads the artifact from the URL
  the finished build reports.
- OTA publishes with `--channel beta`, never `--auto`. The build profile stays named `preview` —
  profile and channel names are independent.
- `runtimeVersion` = `fingerprint` policy + `fingerprint.config.js` (skips `ExpoConfigVersions` and
  `ExpoConfigExtraSection`, and hashes package.json's `enriched-markdown` block as an extra
  source). Don't revert to `appVersion`, don't delete the config — either strands every install
  from OTA, and the release decides APK or OTA by it.
- `@shopify/react-native-skia` is native (its postinstall copies the prebuilt binaries from its
  sibling packages, so it sits in `trustedDependencies` — bun skips it otherwise and the build
  has no Skia). `react-native-enriched-markdown` sits there too, though its postinstall downloads
  nothing: the `enriched-markdown` block in package.json turns off code highlighting, math and
  video, which its Gradle build and podspec read to compile them out (a smaller APK, no second
  Media3 beside expo-video's, and a `node_modules` copy the same on every machine, which the
  fingerprint hashes). No default fingerprint source sees that block, hence the extra source:
  flipping a flag there is a native change and needs a new APK.
- `app.config.ts` fails safe to the production API URL (dev URL only under
  `NODE_ENV === 'development'`); `eas.json`/workflows pin `EXPO_PUBLIC_AUTH_URL` on top.
- **A release is ONE run, an APK or an OTA update, and CI decides which** (owner's call,
  2026-12-02; the contract is shared with metrifitness.com). release-please cuts `metri-v<version>`
  and calls `release.yml` with the tag (dispatchable with an existing one), which checks the tag
  out, installs, and computes its Android fingerprint (`fingerprint.sh`:
  `npx expo-updates runtimeversion:resolve --platform android`, the resolver eas-cli runs; it
  reproduced the `runtimeVersion` EAS stamped on 1.25.0 and 1.26.0 from their commits).
  `decide.sh` compares it with the `runtimeVersion` of the newest EARLIER release (by version)
  whose `release.json` is an APK release (`kind` "apk", or none: every release before OTA ones)
  with its APK uploaded. Different, or none: **APK** — `publish.sh` runs
  `eas build --profile preview --wait` and the job WAITS for EAS (`timeout-minutes: 330`, under
  GitHub's 360: 1.25.0 sat about two hours in Expo's queue, past the 90-minute cap of the
  original single run), then `attach.sh` attaches `metri-<version>.apk`, its `.sha256` and
  `release.json`. The same: **OTA** — `publish.sh` runs `eas update --channel beta` for Android
  from the tag (message `metri <version>`), then `release.json` ALONE, naming the APK release
  whose APK takes the update. Then `notify.sh` calls the webhook, in the same run. A build that
  errors or is cancelled, an update whose stamped runtime is not the fingerprint, a tag
  `app.json` disagrees with: a red run with the reason and the build's link. A build whose
  runtime is not the fingerprint is a warning: the APK is good, but `fingerprint.sh` no longer
  matches EAS.
- **OTA updates are published by releases only.** `eas-update.yml`, which published one on every
  push to main, is deleted rather than kept as a manual button: an update outside a release has
  no `release.json`, no webhook and no notes, and a release's own update is published again by
  dispatching `release.yml` with its tag. A fix ships when release-please cuts its release.
- **The GitHub token reaches only the steps that call `gh`** (`decide.sh`, `attach.sh`,
  `resolve.sh`), never the install, `fingerprint.sh`, `publish.sh` or the Sentry upload, which
  run third-party code; `resolve.sh` strips it from its one `eas build:list` call. Checkouts
  keep no credentials. `release.yml` runs the scripts from its OWN commit, moved out of the
  workspace before the tag is checked out: EAS uploads the checkout, untracked files included.
- **One run per tag**: `release.yml` and `release-finish.yml` share the group `release-<tag>`,
  never cancelled, so two uploads of a tag never overlap and a re-attach dispatched during the
  wait runs after it. Per tag, not one group for all: GitHub cancels a PENDING run when a newer
  one joins its group, and a cancelled release is one with no files. Two releases in flight is
  the price: the later one decides without the earlier one's `release.json`, so at worst it
  builds an APK it could have skipped, the safe direction. release-please's own group sits on its
  job, not the workflow: at workflow level it held the release job's hours-long wait too, and
  every push to main queued behind it.
- **The runbook.** Every way out is a dispatch with the tag:
  - _The wait ran out_ (the build finished later) _or the upload or the webhook failed_:
    dispatch `release-finish.yml` with the tag. It never builds or publishes; `resolve.sh` reads
    what the run left — an OTA `release.json` is written again from its `runtimeVersion`,
    anything else takes the tag's newest finished EAS build of its exact commit, version and
    profile — then `attach.sh` and `notify.sh` run as in the release. A build still running, an
    errored, cancelled or expired one (EAS expires an internal build's APK, two weeks for
    1.25.0), or a release with neither, is a red run saying which.
  - _The build errored, or the run failed before publishing_: dispatch `release.yml` with the
    tag. It decides again (the same answer: only earlier releases count), builds or publishes,
    and replaces the release's files.
  - By hand: `TAG=metri-v<version> bash scripts/release/resolve.sh` (read-only) shows what the
    finisher would attach; `attach.sh` with its `KIND` and `BUILD` or `RUNTIME` and `DRY_RUN=1`
    writes the files and uploads nothing, and `notify.sh` with `DRY_RUN=1` sends nothing.
    `decide.sh` (from a checkout of the tag, with `FINGERPRINT`) is read-only too. `FORCE` is
    gone: every run names its tag and acts on it.
- `release.json` keys (`version`, `tag`, `runtimeVersion`, `apk`, `sha256`, `sizeBytes`, `kind`,
  `apkTag`) are a contract with metrifitness.com: add, never rename. `kind` is "apk" or "ota" (absent =
  "apk", every release before this). An APK release names itself in `apkTag`; an OTA release
  names the newest earlier APK release of the same `runtimeVersion`, and its `apk`, `sha256` and
  `sizeBytes` are that release's. That tagged release is the ONLY download source (the rolling
  `apk-beta` release is gone). In-app links open the website's download page, never an asset URL
  or `releases/latest` — GitHub creates the release well before its APK is attached.
- The metrifitness.com notify webhook (`METRI_RELEASE_WEBHOOK_SECRET`) runs last and never fails a
  release.
