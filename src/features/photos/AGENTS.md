# Progress photos (`src/features/photos/`)

Read with the root `AGENTS.md`. The privacy lock over these screens is in
`src/features/AGENTS.md`, the progress share card in `src/features/share/AGENTS.md`.

- **Progress media** (`features/photos/`) is LOCAL-ONLY: never synced, never in an export's files
  (the export carries metadata only), never written to the gallery. SQLite holds rows and the
  PATH of each file in `documents/progress/`; it never stores an image or a clip. A path is
  resolved by its file NAME at read (`mediaUri`, `media-path.ts`) because an app container can
  move — never render a stored `uri`/`thumbUri` directly. A CHECK-IN (`progress_checkins`, one
  sitting, a local date that is not unique) holds at most ONE photo per pose — `POSES` is
  front, back, left, right, flex in capture order (stored: add, never rename) — and any number of
  clips; a retake replaces the pose's photo (new files first, then the old ones go),
  `setMediaPose` swaps, and deleting the last item deletes the check-in. The table keeps its
  first name, `progress_photos`, because `progressPhotos` is an export key; `kind` tells a photo
  from a clip. Rows written before check-ins carry `checkin_id` NULL until `adoptLegacyPhotos`
  (idempotent, run by `useProgressLog` on mount) files them one check-in per local day. Photos are
  re-encoded at 2160 px on the long edge with a 600 px thumbnail; a clip is copied as recorded
  with a poster frame from `expo-video` (`thumbUri` '' when none could be read). Numbers beside
  a photo are READ from the body log, never stored on it: the 7-day average ending that day, the
  key tape site from the last 14 days, the phase and its week (`stats.ts`), worded once in
  `format.ts`. Every read is owner-scoped: the routes are deep-linkable.
- **The progress screens.** The timeline (`/progress`) is a FlashList of month headings and
  check-in cards, filtered by pose or clips (`filterTimeline`). A check-in (`/progress/checkin/[id]`)
  shows the five pose slots (an empty one opens the camera on that pose), its clips, the date and
  a note (a form), and deletes with a hold. The viewer (`/progress/[id]`) re-tags a photo's pose or
  plays a clip muted and looping at 0.25/0.5/1×; "Share clip" hands the file to the OS sheet. The
  CAMERA (`/progress/capture`) shoots every pose in one 3:4 frame (`ratio="4:3"`), walking `POSES`
  (`poseAfterSave`), front camera first; the ghost is the same pose from the previous check-in
  (`ghostFor`) at an adjustable opacity, FLIPPED on the front camera to match the mirrored
  preview — the saved photo is never mirrored. A check-in is created by the first SAVE, in the same transaction as its first
  photo (`addMedia` with `{ checkinId: null, date }`; today's latest is reused), so leaving the
  camera — or a save that fails — leaves nothing behind. Clips are silent (`mute`; the
  plugin strips the microphone), carry no pose and stop at `CLIP_MAX_MS` (15 s). The self-timer
  (3/5/10 s) ticks with `timerTick`, a haptic tick and an announcement. COMPARE
  (`/progress/compare`) is side by side, a wipe, a fade or a grid of four, over one pose, with the
  change in days, weekly-average weight and key tape site under it. A photo's `MediaAlign` is
  edited only there (side by side, or the After photo in a fade), clamped by `align.ts` so the
  photo always covers its frame, and the share card draws the same geometry. A progress screen whose
  subject is gone leaves with `<LeaveTo>` (`dismissTo` on focus), never `<Redirect>`, which
  replaced and stacked a second timeline.
