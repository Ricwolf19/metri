import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { SummaryFooter } from './SummaryFooter';

describe('SummaryFooter', () => {
  beforeEach(() => settings.setLocale('en'));

  it('puts Share first, the lime action, large, with Done beside it', async () => {
    const onShare = jest.fn();
    const onDone = jest.fn();
    await renderWithProviders(<SummaryFooter onShare={onShare} onDone={onDone} />);
    const share = screen.getByRole('button', { name: 'Share' });
    const done = screen.getByRole('button', { name: 'Done' });
    expect(screen.getAllByRole('button')).toEqual([share, done]);
    expect(String(share.props.className)).toContain('bg-brand');
    expect(String(share.props.className)).toContain('min-h-14');
    expect(String(done.props.className)).not.toContain('bg-brand');

    await fireEvent.press(share);
    expect(onShare).toHaveBeenCalledTimes(1);
    await fireEvent.press(done);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('offers Done alone when the session has no card to make', async () => {
    await renderWithProviders(<SummaryFooter onShare={null} onDone={jest.fn()} />);
    expect(screen.queryByRole('button', { name: 'Share' })).toBeNull();
    expect(screen.getAllByRole('button')).toEqual([screen.getByRole('button', { name: 'Done' })]);
  });
});
