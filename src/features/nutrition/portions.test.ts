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

  // Each of these read wrong in Spanish before the 2026-12-02 pass ("1 pan de huevo" for an egg
  // roll, "1 rebanada de taza" for a cup of slices, "1 pieza, pieza chica" for a small fruit).
  it('reads a whole phrase that word by word would mean something else', () => {
    expect(portionEs('1 egg roll')).toBe('1 rollo primavera');
    expect(portionEs('2 egg rolls')).toBe('2 rollos primavera');
    expect(portionEs('1 miniature egg roll')).toBe('1 rollo primavera mini');
    expect(portionEs('1 chicken fry')).toBe('1 tira de pollo');
    expect(portionEs('1 pizza roll')).toBe('1 rollito de pizza');
    expect(portionEs('1 half circle')).toBe('1 medio círculo');
  });

  it('reads the words after a kitchen measure as the food in it', () => {
    expect(portionEs('1 cup slices')).toBe('1 taza, en rebanadas');
    expect(portionEs('1/2 cup pieces')).toBe('1/2 taza, en trozos');
    expect(portionEs('1 cup strips or slices')).toBe('1 taza, en tiras o rebanadas');
    expect(portionEs('1 cup, chips')).toBe('1 taza');
  });

  it('sizes the measure with a size written after the comma', () => {
    expect(portionEs('1 fruit, small')).toBe('1 pieza chica');
    expect(portionEs('1 drink, small (16 fl oz)')).toBe('1 bebida chica (16 fl oz)');
    expect(portionEs('1 ear, medium (6-3/4" to 7-1/2" long)')).toBe(
      '1 elote mediano (6-3/4" a 7-1/2" de largo)',
    );
    expect(portionEs('1 slice, thin')).toBe('1 rebanada, delgada');
  });

  it('makes the size words agree with many of a measure', () => {
    expect(portionEs('10 small')).toBe('10 piezas chicas');
    expect(portionEs('2 large eggs')).toBe('2 huevos grandes');
    expect(portionEs('10 rings, medium (2-3" dia)')).toBe('10 aros medianos (2-3" de diámetro)');
  });

  it('reads a weight before a measure as one measure of that weight, and two measures apart', () => {
    expect(portionEs('5 oz package')).toBe('1 paquete de 5 oz');
    expect(portionEs('1 tsp or 1 packet')).toBe('1 cucharadita o 1 sobre');
    expect(portionEs('1 head small (4" dia.)')).toBe('1 cabeza chica (4" de diámetro)');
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
