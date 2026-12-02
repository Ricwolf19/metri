import { describe, expect, it } from 'vitest';

import { portionEs, portionText } from './portions';

describe('portionEs', () => {
  it.each([
    ['1 cup', '1 taza'],
    ['2 cups', '2 tazas'],
    ['1 tablespoon', '1 cucharada'],
    ['2 tbsp', '2 cucharadas'],
    ['1 teaspoon', '1 cucharadita'],
    ['1 slice', '1 rebanada'],
    ['1/2 bagel', '1/2 bagel'],
    ['1 egg', '1 huevo'],
    ['1 egg white', '1 clara'],
    ['1 tamale', '1 tamal'],
    ['3 tamales', '3 tamales'],
    ['10 chips', '10 piezas'],
  ])('%s → %s', (en, es) => {
    expect(portionEs(en)).toBe(es);
  });

  it('counts a food that is its own unit as pieces, its size agreeing', () => {
    expect(portionEs('1 large')).toBe('1 pieza grande');
    expect(portionEs('1 medium')).toBe('1 pieza mediana');
    expect(portionEs('1 small/regular')).toBe('1 pieza chica/regular');
  });

  it('puts the size words after the measure, agreeing with its gender', () => {
    expect(portionEs('1 large single serving bag')).toBe('1 bolsa individual grande');
    expect(portionEs('1 small fillet')).toBe('1 filete chico');
    expect(portionEs('1 medium slice')).toBe('1 rebanada mediana');
    expect(portionEs('1 large or thick slice')).toBe('1 rebanada grande o gruesa');
    expect(portionEs('1 extra large egg')).toBe('1 huevo extra grande');
  });

  it('writes a measure of something as "measure de something"', () => {
    expect(portionEs('1 chicken breast')).toBe('1 pechuga de pollo');
    expect(portionEs('1 pretzel stick')).toBe('1 barra de pretzel');
    expect(portionEs('1 100 calorie package')).toBe('1 paquete de 100 calorías');
    expect(portionEs('1 6 oz container')).toBe('1 envase de 6 oz');
  });

  it('keeps alternatives', () => {
    expect(portionEs('1 piece/slice, any size')).toBe('1 pieza/rebanada, cualquier tamaño');
  });

  it('translates the qualifiers after a comma and drops NFS', () => {
    expect(portionEs('1 cup, cooked, diced')).toBe('1 taza, cocido, en cubos');
    expect(portionEs('1 cup, NFS')).toBe('1 taza');
    expect(portionEs('1 slice, crust not eaten')).toBe('1 rebanada, sin orilla');
    expect(portionEs('1 cup sliced')).toBe('1 taza, en rebanadas');
  });

  it('writes the numbers in parentheses with Spanish words around them', () => {
    expect(portionEs('1 cup (8 fl oz)')).toBe('1 taza (8 fl oz)');
    expect(portionEs('1 can (12 fl oz)')).toBe('1 lata (12 fl oz)');
    expect(portionEs('1 bottle (16.9 fl oz or 500 ml)')).toBe('1 botella (16.9 fl oz o 500 ml)');
    expect(portionEs('1 personal size pizza (5-7" diameter)')).toBe(
      '1 pizza tamaño personal (5-7" de diámetro)',
    );
    expect(portionEs('1 fl oz (no ice)')).toBe('1 fl oz (sin hielo)');
  });

  // A half-English portion is worse than none: the build drops it.
  it('refuses a description with a word it does not know', () => {
    expect(portionEs('1 oz yields')).toBeNull();
    expect(portionEs('1 cubic inch')).toBeNull();
    expect(portionEs('1 jar Gerber Second Food (4 oz)')).toBeNull();
    expect(portionEs('Quantity not specified')).toBeNull();
    expect(portionEs('cup')).toBeNull();
  });
});

describe('portionText', () => {
  it("speaks the app's language", () => {
    expect(portionText('1 cup', 'en')).toBe('1 cup');
    expect(portionText('1 cup', 'es')).toBe('1 taza');
  });

  it('falls back to the English when no rule reads it', () => {
    expect(portionText('1 oz yields', 'es')).toBe('1 oz yields');
  });
});
