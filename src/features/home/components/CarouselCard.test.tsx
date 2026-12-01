import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { BookIcon } from '@/components/icons';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { CarouselCard } from './CarouselCard';

describe("a card of Home's carousel", () => {
  beforeEach(() => settings.setLocale('en'));

  it('is one target that runs its action, and reads as what it is', async () => {
    const onPress = jest.fn();
    await renderWithProviders(
      <CarouselCard
        kicker="Guide"
        Icon={BookIcon}
        title="Weight tracking"
        body="Daily weight is noisy."
        action={{ label: 'Read the guide', onPress }}
      />,
    );
    const card = screen.getByRole('button', {
      name: 'Guide. Weight tracking. Daily weight is noisy.',
    });
    expect(card.props.accessibilityHint).toBe('Read the guide');
    await fireEvent.press(card);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('puts a promo away from its own cross, and only a promo has one', async () => {
    const onDismiss = jest.fn();
    const onPress = jest.fn();
    await renderWithProviders(
      <CarouselCard
        kicker="Widget"
        Icon={BookIcon}
        title="Try the widget"
        action={{ label: 'Add the widget', onPress }}
        onDismiss={onDismiss}
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Hide for now' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();

    await renderWithProviders(<CarouselCard kicker="Tip" Icon={BookIcon} title="Rest is part" />);
    expect(screen.queryByRole('button', { name: 'Hide for now' })).toBeNull();
    // A card with nothing to open is text to read, not a button.
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Rest is part')).toBeTruthy();
  });
});
