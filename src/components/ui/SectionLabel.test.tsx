import { describe, expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { renderWithProviders } from '@/test/render';

import { SectionLabel } from './SectionLabel';
import { CONTROL_FONT_SCALE, LEAD_TEXT, SECTION_TITLE } from './typography';

const classes = (node: { props: Record<string, unknown> } | null | undefined): string[] =>
  String(node?.props.className ?? '').split(' ');

/** The heading's outer box: the label's row's parent. */
const block = (label: string) => screen.getByText(label).parent?.parent;

describe('SectionLabel', () => {
  // Owner's call, 2026-12-01: the 10.5 dp mono label was too small to read or to
  // tell one section from the next.
  it('titles the section as a header in the section size, never the small mono label', async () => {
    await renderWithProviders(<SectionLabel label="Your training data" />);
    const title = screen.getByRole('header', { name: 'Your training data' });
    expect(classes(title)).toEqual(expect.arrayContaining(SECTION_TITLE.split(' ')));
    expect(SECTION_TITLE).toContain('text-[20px]');
    expect(SECTION_TITLE).toContain('text-ink-50');
    expect(classes(title)).not.toContain('uppercase');
    expect(classes(title)).not.toContain('text-xs');
    // Capped like the page title, and it wraps rather than clips past that.
    expect(title.props.maxFontSizeMultiplier).toBe(CONTROL_FONT_SCALE);
    expect(title.props.numberOfLines).toBeUndefined();
  });

  // A hint beside the label overflowed in Spanish: it stacks under it, as body copy.
  it('stacks the hint under the label, in the lead size and never capped', async () => {
    const hint = 'Mancuernas, un banco, una barra de dominadas y bandas';
    await renderWithProviders(<SectionLabel label="Entrena en casa" hint={hint} />);
    const row = screen.getByText('Entrena en casa').parent;
    const hintText = screen.getByText(hint);
    expect(hintText.parent).not.toBe(row);
    expect(hintText.parent).toBe(row?.parent);
    expect(classes(hintText)).toEqual(expect.arrayContaining(LEAD_TEXT.split(' ')));
    expect(hintText.props.maxFontSizeMultiplier).toBeUndefined();
  });

  it('keeps a trailing control on the label’s own line', async () => {
    await renderWithProviders(
      <SectionLabel label="Body" right={<Text>Customize</Text>} className="mt-0" />,
    );
    const row = screen.getByText('Body').parent;
    expect(screen.getByText('Customize').parent?.parent).toBe(row);
  });

  // The "?" of a section's manual sits right after its title, before any trailing control.
  it('puts an info control after the title, on the same line', async () => {
    await renderWithProviders(
      <SectionLabel label="Reports" info={<Text>?</Text>} right={<Text>Arrows</Text>} />,
    );
    const row = screen.getByText('Reports').parent;
    const info = screen.getByText('?').parent;
    const arrows = screen.getByText('Arrows').parent;
    expect(info?.parent).toBe(row);
    const line = row?.children ?? [];
    expect(line.indexOf(info!)).toBeLessThan(line.indexOf(arrows!));
    expect(classes(info)).not.toContain('ml-auto');
    expect(classes(arrows)).toContain('ml-auto');
  });

  // Sections stand apart by default; a caller's class replaces only the space above.
  it('leaves room above unless the caller sets its own', async () => {
    await renderWithProviders(<SectionLabel label="Sessions" />);
    expect(classes(block('Sessions'))).toEqual(['mb-3', 'mt-9']);
    await renderWithProviders(<SectionLabel label="First" className="mt-0" />);
    expect(classes(block('First'))).toEqual(['mb-3', 'mt-0']);
  });
});
