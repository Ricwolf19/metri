import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import RecipeScreen from '@/app/food/recipe/[id]';
import SavedMealScreen from '@/app/food/saved/[id]';
import { scale } from '@/features/nutrition/diary';
import { FOODS } from '@/features/nutrition/foods.data';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

// Screens live in `src/app`, where Expo Router would read a test file as a route: their
// tests sit here. Nothing is written: the repos' writers are the test's.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
jest.mock('react-native-gesture-handler/lib/commonjs/RNGestureHandlerModule', () =>
  jest.requireActual('react-native-gesture-handler/lib/commonjs/mocks/mocks'),
);
let mockParams: Record<string, string> = {};
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useFocusEffect: () => {},
  useLocalSearchParams: () => mockParams,
  useNavigation: () => ({ addListener: () => () => {} }),
  useRouter: () => ({ back: mockBack, push: () => {} }),
}));
// The staples only: five thousand FNDDS rows would all render in a list Jest never lays out.
jest.mock('@/features/nutrition/fndds.data', () => ({ fnddsRows: () => [] }));
jest.mock('@/features/auth/auth-context', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
jest.mock('@/db/client', () => ({ db: {}, sqlite: {} }));
let mockReads: Record<string, object[]> = {};
jest.mock('@/db/useLiveQuery', () => ({
  useLiveQuery: (query: string) => ({ data: mockReads[query] ?? [] }),
}));
jest.mock('@/features/nutrition/food-log.repo', () => ({
  customFoodsQuery: () => 'custom',
  addMealEntries: (...args: unknown[]) => mockAddMeal(...args),
}));
const mockSaveRecipe = jest.fn();
jest.mock('@/features/nutrition/recipes.repo', () => ({
  ...jest.requireActual<object>('@/features/nutrition/recipes.repo'),
  recipeQuery: () => 'recipe',
  recipeItemsQuery: () => 'recipeItems',
  saveRecipe: (...args: unknown[]) => mockSaveRecipe(...args),
  deleteRecipe: () => {},
}));
const mockUpdateMeal = jest.fn();
const mockAddMeal = jest.fn();
jest.mock('@/features/nutrition/saved-meals.repo', () => ({
  ...jest.requireActual<object>('@/features/nutrition/saved-meals.repo'),
  savedMealQuery: () => 'saved',
  savedMealItemsQuery: () => 'savedItems',
  updateSavedMeal: (...args: unknown[]) => mockUpdateMeal(...args),
  deleteSavedMeal: () => {},
}));
const mockToast = { success: jest.fn(), error: jest.fn(), info: jest.fn() };
jest.mock('@/components/ui', () => ({
  ...jest.requireActual<object>('@/components/ui'),
  useToast: () => mockToast,
  useUnsavedGuard: () => ({ leave: (go: () => void) => go() }),
}));
jest.mock('@/lib/announce', () => ({ announce: () => {} }));

const OATS = FOODS.find((f) => f.id === 'oats-raw')!;

describe('a recipe', () => {
  beforeEach(() => {
    settings.setLocale('en');
    mockParams = { id: 'new' };
    mockReads = {};
    jest.clearAllMocks();
  });

  it('is built from weighed ingredients, read per serving, and saved with them', async () => {
    await renderWithProviders(<RecipeScreen />);
    await fireEvent.changeText(screen.getByLabelText('Recipe name'), 'Porridge ');
    await fireEvent.changeText(screen.getByLabelText('Servings'), '2');

    await fireEvent.press(screen.getByRole('button', { name: 'Add an ingredient' }));
    await fireEvent.changeText(screen.getByLabelText('Search for food'), 'oats');
    await waitFor(() => expect(screen.getByText('Oats (dry)')).toBeTruthy());
    await fireEvent.press(screen.getByText('Oats (dry)'));
    await fireEvent.changeText(screen.getByLabelText('Grams'), '100');
    await fireEvent.press(screen.getByRole('button', { name: 'Add' }));

    // Two servings of a 100 g pot.
    expect(screen.getByText('50 g of a 100 g dish.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(mockSaveRecipe).toHaveBeenCalledWith('u1', null, {
      name: 'Porridge',
      servings: 2,
      cookedG: null,
      items: [{ foodId: 'oats-raw', name: 'Oats, dry', grams: 100, ...scale(OATS, 100) }],
    });
    expect(mockToast.success).toHaveBeenCalledWith(
      'Recipe saved. Find it under My foods, Recipes.',
    );
  });

  it('saves nothing without an ingredient', async () => {
    await renderWithProviders(<RecipeScreen />);
    await fireEvent.changeText(screen.getByLabelText('Recipe name'), 'Porridge');
    expect(screen.getByText('No ingredients yet.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('says so when the recipe is gone', async () => {
    mockParams = { id: 'r-gone' };
    await renderWithProviders(<RecipeScreen />);
    expect(screen.getByText('That recipe is no longer here: it was deleted.')).toBeTruthy();
  });
});

describe('a saved meal', () => {
  const ITEMS = [
    {
      savedMealId: 'm-1',
      foodId: 'oats-raw',
      name: 'Oats',
      grams: 60,
      kcal: 228,
      proteinG: 10,
      carbsG: 40,
      fatG: 4,
      fiberG: 6,
      orderIndex: 0,
    },
    {
      savedMealId: 'm-1',
      foodId: null,
      name: 'Coffee',
      grams: null,
      kcal: 5,
      proteinG: 0,
      carbsG: 0,
      fatG: 0,
      fiberG: 0,
      orderIndex: 1,
    },
  ];

  beforeEach(() => {
    settings.setLocale('en');
    mockParams = { id: 'm-1', date: '2026-12-02', meal: 'breakfast' };
    mockReads = { saved: [{ id: 'm-1', userId: 'u1', name: 'Usual' }], savedItems: ITEMS };
    jest.clearAllMocks();
  });

  it('changes an amount and drops a food, then saves the meal whole', async () => {
    await renderWithProviders(<SavedMealScreen />);
    await fireEvent.changeText(screen.getByLabelText('Grams of Oats, dry'), '90');
    await fireEvent.press(screen.getByRole('button', { name: 'Remove Coffee' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(mockUpdateMeal).toHaveBeenCalledWith('u1', 'm-1', 'Usual', [
      expect.objectContaining({ foodId: 'oats-raw', grams: 90, kcal: 342 }),
    ]);
  });

  it('logs what it shows to the meal it was opened for', async () => {
    await renderWithProviders(<SavedMealScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Add to Breakfast' }));
    expect(mockAddMeal).toHaveBeenCalledWith('u1', {
      date: '2026-12-02',
      meal: 'breakfast',
      items: [
        expect.objectContaining({ name: 'Oats', grams: 60, kcal: 228 }),
        expect.objectContaining({ name: 'Coffee', grams: null, kcal: 5 }),
      ],
    });
    expect(mockToast.success).toHaveBeenCalledWith('Added to Breakfast.');
    expect(mockBack).toHaveBeenCalled();
  });

  // A double tap, or a second press before the screen is gone, logged the meal twice.
  it('logs it once however often the button is pressed', async () => {
    await renderWithProviders(<SavedMealScreen />);
    const add = screen.getByRole('button', { name: 'Add to Breakfast' });
    await fireEvent.press(add);
    await fireEvent.press(add);
    expect(mockAddMeal).toHaveBeenCalledTimes(1);
    expect(mockToast.success).toHaveBeenCalledTimes(1);
  });
});
