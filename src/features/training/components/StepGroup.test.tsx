import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { StepGroup } from './StepGroup';

jest.mock('@/lib/haptics', () => ({ haptic: jest.fn() }));

const mount = async (step = 2.5) => {
  const props = { onBump: jest.fn(), onKeep: jest.fn(), onHold: jest.fn() };
  await renderWithProviders(
    <StepGroup
      accessibilityLabel="Weight (kg)"
      legend="kg"
      step={step}
      steps={[0.5, 1.25, 2.5, 5]}
      {...props}
    />,
  );
  return props;
};

describe('StepGroup', () => {
  beforeEach(() => {
    settings.setLocale('en');
    settings.setNumberFormat('system');
  });

  it('a tap moves the number by the preset, each way', async () => {
    const { onBump } = await mount();
    await fireEvent.press(screen.getByRole('button', { name: 'Weight (kg) +2.5' }));
    expect(onBump).toHaveBeenLastCalledWith(2.5);
    await fireEvent.press(screen.getByRole('button', { name: 'Weight (kg) −2.5' }));
    expect(onBump).toHaveBeenLastCalledWith(-2.5);
  });

  it('a hold asks for the strip, saying which way, and moves nothing', async () => {
    const { onBump, onHold } = await mount();
    await fireEvent(screen.getByRole('button', { name: 'Weight (kg) −2.5' }), 'longPress');
    expect(onHold).toHaveBeenLastCalledWith(-1);
    await fireEvent(screen.getByRole('button', { name: 'Weight (kg) +2.5' }), 'longPress');
    expect(onHold).toHaveBeenLastCalledWith(1);
    expect(onBump).not.toHaveBeenCalled();
  });

  it('shows the preset small between the buttons', async () => {
    await mount(1.25);
    expect(screen.getAllByText('1.25', { includeHiddenElements: true }).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Weight (kg) +1.25' })).toBeTruthy();
  });

  it('gives a screen reader the hold’s choices as actions, each way', async () => {
    const { onBump, onKeep } = await mount();
    const minus = screen.getByRole('button', { name: 'Weight (kg) −2.5' });
    const labels = (minus.props.accessibilityActions as { label: string }[]).map((a) => a.label);
    expect(labels).toEqual([
      '−0.5 once',
      '−1.25 once',
      '−5 once',
      'Keep 0.5 as the step',
      'Keep 1.25 as the step',
      'Keep 5 as the step',
    ]);
    await fireEvent(minus, 'accessibilityAction', { nativeEvent: { actionName: 'once:5' } });
    expect(onBump).toHaveBeenLastCalledWith(-5);
    await fireEvent(minus, 'accessibilityAction', { nativeEvent: { actionName: 'keep:0.5' } });
    expect(onKeep).toHaveBeenLastCalledWith(0.5);
  });
});
