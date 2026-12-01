/**
 * Cap for the OS font-size multiplier on CONTROLS (buttons, fields, chips, navbar,
 * tabs) so a fixed-width control never wraps or clips. Body copy and docs are
 * never capped. @see AGENTS.md#conventions, Text on any device
 */
export const CONTROL_FONT_SCALE = 1.3;

/** A page's large title, where a tab's row or an account form names the page (`TabHeader`, `ScreenTitle`). */
export const LARGE_TITLE = 'font-sans-bold text-[28px] leading-9 text-ink-50';

/**
 * A section's title inside a page (`SectionLabel`): the step between the page's
 * 28 and a card's own title (14–17.5), bold and at full contrast, so a section
 * is read, and told apart from the cards under it, at a glance.
 */
export const SECTION_TITLE = 'font-sans-bold text-[20px] leading-7 text-ink-50';

/** The muted line that says what a page is for, under its title or as its first block (`ScreenLead`). */
export const LEAD_TEXT = 'text-sm leading-5 text-ink-400';
