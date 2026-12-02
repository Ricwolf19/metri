/**
 * Cap for the OS font-size multiplier on CONTROLS (buttons, fields, chips, navbar,
 * tabs) so a fixed-width control never wraps or clips. Body copy and docs are
 * never capped. @see AGENTS.md#conventions, Text on any device
 */
export const CONTROL_FONT_SCALE = 1.3;

/*
 * The text hierarchy (owner's call, 2026-12-02: grey on black made every
 * section's copy read as if it did not matter). Grey is for secondary DATA;
 * anything a lifter reads as a sentence is light. One ink per role, app-wide:
 *
 *   title, value ............ ink-50   (page, section, card and row titles; the number read)
 *   body .................... ink-200  (sentences the lifter reads: an explanation, a step)
 *   lead, hint, label ....... ink-300  (what a page, section or card is for; a field's or
 *                                       stat's name; a sentence of guidance under a field)
 *   meta .................... ink-400  (fragments: a date, a unit, a count, a caption, an axis)
 *   faint ................... ink-500  (disabled, a state such as a future day, decoration)
 *
 * A sentence is never below ink-300; ink-500 never carries copy a lifter needs.
 * A caller whose size differs keeps its size and takes the role's ink.
 * `typography.test.ts` holds the order and the contrast.
 */

/** A page's large title, where a tab's row or an account form names the page (`TabHeader`, `ScreenTitle`). */
export const LARGE_TITLE = 'font-sans-bold text-[28px] leading-9 text-ink-50';

/**
 * A section's title inside a page (`SectionLabel`): the step between the page's
 * 28 and a card's own title (14–17.5), bold and at full contrast, so a section
 * is read, and told apart from the cards under it, at a glance.
 */
export const SECTION_TITLE = 'font-sans-bold text-[20px] leading-7 text-ink-50';

/** A card's own title: what the card holds (`SwitchRow`, `ReorderRow`, a settings card). */
export const CARD_TITLE = 'text-base font-sans-semibold text-ink-50';

/** A row's or a small block's name inside a card: the thing the row is about. */
export const ITEM_TITLE = 'text-sm font-sans-semibold text-ink-50';

/** A paragraph the lifter reads: an explanation, a dialog's message, a step, an answer. */
export const BODY_TEXT = 'text-sm leading-6 text-ink-200';

/**
 * The line that says what a page, a section or a card is for, under its title or
 * as its first block (`ScreenLead`, `SectionLabel`'s hint, a card's description):
 * a clear step below the title's ink, still read without effort.
 */
export const LEAD_TEXT = 'text-sm leading-5 text-ink-300';

/** A sentence of guidance under a field, a switch or a row (`Input`'s hint, `SwitchRow`'s body, `EmptyState`). */
export const HINT_TEXT = 'text-xs leading-5 text-ink-300';

/** A field's or a stat's name, above its value (`Input`, `Stat`, `Stepper`). */
export const LABEL_TEXT = 'font-mono-medium text-xs uppercase tracking-wider text-ink-300';

/** The number being read (`Stat`, `Stepper`, `ChartReadout`): heavier than its label; the caller sizes it. */
export const VALUE_TEXT = 'font-sans-bold text-ink-50';

/** A fragment beside the data: a date, a unit, a count, a caption. Never a sentence to read. */
export const META_TEXT = 'text-xs text-ink-400';
