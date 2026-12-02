# Share cards (`src/features/share/`, `src/components/ui/share/`)

Read with the root `AGENTS.md`: every file handed to the OS share sheet goes through
`shareFile` ("Telemetry is for surprises only").

- **Share cards** are two templates, and `useShareCard` has exactly two callers (`ShareComposer`
  and `/progress/share`). The SESSION card (owner's calls: 2026-11-09, one template — the
  exercise, plan and day variants are gone; 2026-11-29, styles, formats and the card in the
  summary's page): ONE template (`components/ui/share/ShareCard`, its data `card-model.ts`)
  filled by `sessionShareModel` (`features/share/models.ts`) in three STYLES. Summary: a hero
  number — the top exercise's top set with its name and its reason (the 8-week progress, the
  record's reason, its volume), or the session's volume when that set has no weight on it, the top
  exercise then set apart under it — and the stats, four two by two, or three beside a volume
  hero, which is the fourth. Records: each record's set and its reason in words (`recordReason`),
  the FULL exercise name on its own line, clamped with an ellipsis, 4 to a story and 3 to a
  square, then "+n more"; a session that set none is never offered the style (`shareLooks`: a
  card that says "no records" is nobody's post). Sticker: the split and the four stats on NO
  background — the PNG keeps its alpha, so the lifter lays it over their own photo in a story —
  white words with a shadow, in its own 4:3 shape. Two FORMATS, story 9:16 and square
  (`card-sizes.ts`: a story keeps its words clear of a story viewer's bars; the head and the
  footer hold their places and only the body between them shrinks, so nothing runs off). The
  records are `sessionRecords`', a set is `setText`'s and a reason `recordReason`'s, the summary
  screen's own helpers, so the card and the page read the same (the card printed "60×8 kg" beside
  the screen's "60 kg × 8"). The composer is `ShareSheet` (`ShareComposer`), opened from the
  summary's Share and its card and from a session's share button in the day sheet: the cards side
  by side in a paging scroller (swipe, or pick the style by name), the format (inert under the
  sticker), then Share; each open starts on Summary as a story, and only the card in view carries
  the capture ref. Every preview is `ScaledCard` (a session card's through `ScaledShareCard`, in
  the page and in the composer alike) — the card laid out at its own size and only DRAWN scaled
  (the capture renders the view, never the frame's transform), a sticker over a `Checkerboard`
  that is never in the PNG. The PROGRESS card (owner's call,
  2026-11-17: photos may be shared when the lifter composes the card) — `/progress/share`,
  `ProgressShareCard` from `progressShareModel` (`features/photos/share-model.ts`): ONE pose, 1–4
  check-ins oldest first (1 single, 2 before/after, 3–4 timeline), story 9:16 / post 4:5 /
  square, in the metri FRAME (mark, title, stat tiles, footer) or CLEAN (photos, optional dates,
  one line of numbers, no mark). Numbers default to CHANGES and print a body weight only when
  "Full" is picked; "Hide face" is a blurred copy of each photo clipped to a top band (native
  image views, so view-shot keeps it — never a Skia canvas, which it may not capture). It lives in
  `features/photos/components/` (it needs `AlignedPhoto` and `mediaUri`; ui never imports features)
  and draws with `share/palette.ts`. Card text is `allowFontScaling={false}` (`CardText`): a
  fixed-size PNG must not overflow. Either card is a PNG built on the device at a FIXED 1080 px
  width, never the screen's density (`outputSize`, `share/formats.ts`, which both cards lay out
  from: 360 dp ×3 — a story 1080 × 1920, a square 1080 × 1080, the sticker 1080 × 810), that the
  lifter hands to the OS share sheet themselves (`share({ width, height })`, which resolves to a
  `shareFile` outcome — toasted only when it really failed — or `null` for a tap while one is
  under way — the guard is a ref, since a double tap lands before `busy` re-renders); nothing
  else captures a view, and nothing is uploaded. No style draws a muscle map (not for now, owner's
  call 2026-11-29).
