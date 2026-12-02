# CI & release (`.github/`)

Read with the root `AGENTS.md`, whose "Commits & release" holds what a dependency change needs.
The finisher's logic lives in `scripts/release/`.

## CI & release (sideloaded beta — no store pushes a binary for you)

The workflows' own comments carry the why (`.github/workflows/`). Breakable rules:

- Never pass `--output` to a cloud `eas build`; the finisher downloads the artifact from the URL
  `eas build:list --json` reports.
- OTA publishes with `--channel beta`, never `--auto`. The build profile stays named `preview` —
  profile and channel names are independent.
- `runtimeVersion` = `fingerprint` policy + `fingerprint.config.js` (skips `ExpoConfigVersions` and
  `ExpoConfigExtraSection`, and hashes package.json's `enriched-markdown` block as an extra
  source). Don't revert to `appVersion`, don't delete the config — either strands every install
  from OTA.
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
- **A release is two workflows, and it is complete only once the second has attached its files.**
  `release-apk.yml` (called by release-please with the new tag, or dispatched with an existing one)
  only queues the EAS `preview` build of the tagged commit (`--no-wait`) and ends: it never waits
  on Expo's queue, which once outlasted a 90-minute job (1.25.0 shipped with no files).
  `release-finish.yml` checks every 15 minutes (its logic is `scripts/release/`): a scan of the
  newest five `metri-v*` releases lists any missing `metri-<version>.apk`, `.apk.sha256` or
  `release.json`, and for each it waits while a dispatched `release-apk.yml` run of the tag is
  under way, then takes the newest EAS build of the tag's exact commit, version and profile.
  Finished: it writes the three files, uploads them (`release.json` last) and calls the webhook.
  Queued or building: it waits for the next check. No build at all, 30 minutes after publishing:
  it dispatches `release-apk.yml` once. EAS expires an internal build's APK (`expirationDate`, two
  weeks for 1.25.0); past it, only a rebuild helps.
- **A stuck release warns, it never fails** (owner's call, 2026-12-01: "avoid the 96 failure
  emails; only notify after all success"). An errored, cancelled or expired build, or a dispatched
  `release-apk.yml` run that left no build, is a STATE that holds until a person rebuilds, and the
  scan lists the release on every check: `resolve.sh` answers `stuck` — a `::warning::` naming the
  release, the build's state and its expo.dev link, the same in the step summary with the way out
  (dispatch `release-apk.yml` with the tag) — and exits 0, since a red run on each check was up to
  96 failure emails a day. Nothing is ever rebuilt automatically (it would loop). Only a DEFECT
  fails the run (`fail`): a `gh` or `eas` call that fails, an answer that cannot be read, a tag
  `app.json` disagrees with, an unknown build status, a failed upload. The one notification is the
  metri.info webhook, after the files are attached.
- **The two workflows never share a concurrency group**: `release-apk-<tag>` for `release-apk.yml`,
  `release-finish-<tag>` for the attach job. GitHub cancels a PENDING job when a newer one joins
  its group, so a shared group let an attach job cancel the `release-apk.yml` run the finisher had
  just dispatched, which then left no build. `resolve.sh` waits on a `release-apk.yml` run of the
  tag itself, found by its `run-name` (`RELEASE_APK_TITLE` in `lib.sh`: keep the two in step).
- **Rebuild or replace an APK**: dispatch `release-apk.yml` with the tag, wait for that build (its
  expo.dev link is in the run's summary), then dispatch `release-finish.yml` with the tag: a
  dispatched tag re-attaches its newest build even when the release has its files. A release
  still missing them (a stuck one's warning included) needs only the first step; the next check
  attaches it. By hand, `TAG=metri-v<version> bash scripts/release/resolve.sh` (read-only;
  `FORCE=1` for a release that has its files) shows what the finisher would do, and `attach.sh`
  with the same `TAG`, its `BUILD` and `DRY_RUN=1` writes the files and uploads nothing (without
  `DRY_RUN=1` it uploads).
- `release.json` keys (`version`, `tag`, `runtimeVersion`, `apk`, `sha256`, `sizeBytes`) are a
  contract with metri.info: add, never rename. That tagged release is the ONLY download source
  (the rolling `apk-beta` release is gone). In-app links open the website's download page, never
  an asset URL or `releases/latest` — GitHub creates the release well before its APK is attached.
- The metri.info notify webhook (`METRI_RELEASE_WEBHOOK_SECRET`) runs last in the finisher and
  never fails a release.
