import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { ChevronRightIcon } from '@/components/icons';
import { renderWithProviders } from '@/test/render';

import { SectionAction } from './SectionAction';

/** A `text-xs` line: 1 rem of line height, and NativeWind's rem is 14 dp here. */
const LINE_DP = 14;

describe("a section's title-line action", () => {
  // A slop of 12 around the 14 dp line left a 38 dp target.
  it('reaches the 44 dp touch floor around its one line', async () => {
    const onPress = jest.fn();
    await renderWithProviders(
      <SectionAction label="Diary" Icon={ChevronRightIcon} onPress={onPress} />,
    );
    const button = screen.getByRole('button', { name: 'Diary' });
    const { top, bottom } = button.props.hitSlop as { top: number; bottom: number };
    expect(top + LINE_DP + bottom).toBeGreaterThanOrEqual(44);
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
