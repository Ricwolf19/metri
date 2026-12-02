import type { LocaleCode } from '@/lib/storage';

/**
 * A food's household measures in Spanish, by rule — the catalogue ships USDA's English ("1 cup",
 * "1 large single serving bag", "1 slice, crust not eaten") and this writes it the Mexican way
 * ("1 taza", "1 bolsa individual grande", "1 rebanada, sin orilla"). A description is read as an
 * amount, a head (size words before a measure: "large single serving bag"), the qualifiers after
 * its commas and its parentheses; Spanish puts the measure first and the size words after it,
 * agreeing with the measure's gender. With no measure the food is the unit ("1 large" egg), counted
 * as a "pieza". A description holding a word these tables do not know is not translated at all
 * (null): the build (`scripts/build-foods.ts`) drops that portion rather than ship it half in
 * English, so every portion the catalogue carries reads in both languages.
 */

type Noun = { one: string; many: string; f: boolean };

const noun = (one: string, f: boolean, many = `${one}s`): Noun => ({ one, many, f });

/** Measures and countable units, English singular and plural → Spanish. */
const NOUNS: Record<string, Noun> = {
  cup: noun('taza', true),
  tablespoon: noun('cucharada', true),
  tbsp: noun('cucharada', true),
  teaspoon: noun('cucharadita', true),
  tsp: noun('cucharadita', true),
  slice: noun('rebanada', true),
  piece: noun('pieza', true),
  item: noun('pieza', true),
  unit: noun('pieza', true),
  serving: noun('porción', true, 'porciones'),
  portion: noun('porción', true, 'porciones'),
  bag: noun('bolsa', true),
  container: noun('envase', false),
  carton: noun('envase', false),
  can: noun('lata', true),
  bottle: noun('botella', true),
  package: noun('paquete', false),
  packet: noun('sobre', false),
  envelope: noun('sobre', false),
  pouch: noun('bolsita', true),
  bar: noun('barra', true),
  stick: noun('barra', true),
  rod: noun('barra', true),
  egg: noun('huevo', false),
  'egg white': noun('clara', true),
  // Whole phrases a word-by-word reading gets wrong ("egg roll" is no "pan de huevo").
  'egg roll': noun('rollo primavera', false, 'rollos primavera'),
  'pizza roll': noun('rollito de pizza', false, 'rollitos de pizza'),
  'chicken fry': noun('tira de pollo', true, 'tiras de pollo'),
  'bagel chip': noun('chip de bagel', false, 'chips de bagel'),
  'cracker chip': noun('chip de galleta', false, 'chips de galleta'),
  'sandwich thin': noun('pan delgado para sándwich', false, 'panes delgados para sándwich'),
  'serving packet': noun('sobre de una porción', false, 'sobres de una porción'),
  'half circle': noun('medio círculo', false, 'medios círculos'),
  frankfurter: noun('salchicha', true),
  oyster: noun('ostión', false, 'ostiones'),
  sundae: noun('sundae', false),
  salad: noun('ensalada', true),
  chunk: noun('trozo', false),
  pat: noun('cuadrito', false),
  drop: noun('gota', true),
  cherry: noun('pieza', true),
  sprout: noun('pieza', true),
  pastry: noun('pieza', true),
  pepper: noun('pieza', true),
  corn: noun('elote', false),
  fillet: noun('filete', false),
  breast: noun('pechuga', true),
  thigh: noun('muslo', false),
  drumstick: noun('pierna', true),
  leg: noun('pierna', true),
  wing: noun('alita', true),
  drummette: noun('alita', true),
  quarter: noun('cuarto', false),
  patty: noun('medallón', false, 'medallones'),
  sandwich: noun('sándwich', false, 'sándwiches'),
  submarine: noun('sándwich submarino', false, 'sándwiches submarinos'),
  hoagie: noun('sándwich submarino', false, 'sándwiches submarinos'),
  slider: noun('slider', false),
  hamburger: noun('hamburguesa', true),
  cheeseburger: noun('hamburguesa con queso', true, 'hamburguesas con queso'),
  pizza: noun('pizza', true),
  taco: noun('taco', false),
  taquito: noun('taquito', false),
  tamale: noun('tamal', false, 'tamales'),
  enchilada: noun('enchilada', true),
  fajita: noun('fajita', true),
  flauta: noun('flauta', true),
  tortilla: noun('tortilla', true),
  burrito: noun('burrito', false),
  roll: noun('pan', false, 'panes'),
  bun: noun('pan', false, 'panes'),
  bagel: noun('bagel', false),
  muffin: noun('muffin', false),
  biscuit: noun('bísquet', false),
  croissant: noun('cuernito', false),
  cookie: noun('galleta', true),
  cracker: noun('galleta', true),
  chip: noun('pieza', true),
  pretzel: noun('pretzel', false),
  waffle: noun('waffle', false),
  pancake: noun('hot cake', false),
  cupcake: noun('panquecito', false),
  doughnut: noun('dona', true),
  scoop: noun('bola', true),
  bowl: noun('tazón', false, 'tazones'),
  tray: noun('charola', true),
  box: noun('caja', true, 'cajas'),
  order: noun('orden', true, 'órdenes'),
  drink: noun('bebida', true),
  glass: noun('vaso', false),
  shot: noun('caballito', false),
  jigger: noun('caballito', false),
  link: noun('pieza', true),
  meatball: noun('albóndiga', true),
  nugget: noun('nugget', false),
  strip: noun('tira', true),
  spear: noun('tallo', false),
  stalk: noun('tallo', false),
  floweret: noun('florete', false),
  ear: noun('elote', false),
  leaf: noun('hoja', true),
  wedge: noun('gajo', false),
  kernel: noun('grano', false),
  nut: noun('pieza', true),
  bean: noun('pieza', true),
  berry: noun('pieza', true),
  fruit: noun('pieza', true),
  ring: noun('aro', false),
  square: noun('cuadro', false),
  circle: noun('círculo', false),
  half: noun('mitad', true, 'mitades'),
  loaf: noun('pieza', true),
  pie: noun('pay', false, 'pays'),
  cake: noun('pastel', false, 'pasteles'),
  cone: noun('cono', false),
  steak: noun('bistec', false),
  chop: noun('chuleta', true),
  fry: noun('papa', true),
  sprig: noun('ramita', true),
  clove: noun('diente', false),
  head: noun('cabeza', true),
  pod: noun('vaina', true),
  cube: noun('cubo', false),
  tablet: noun('tableta', true),
  tub: noun('bote', false),
  jar: noun('frasco', false),
  sleeve: noun('paquete', false),
  baguette: noun('baguette', false),
  pita: noun('pan pita', false, 'panes pita'),
  quiche: noun('quiche', true),
  fish: noun('pescado', false),
  chicken: noun('pollo', false),
  potato: noun('papa', true),
  carrot: noun('zanahoria', true),
  pea: noun('chícharo', false),
  melon: noun('melón', false, 'melones'),
  bread: noun('pan', false, 'panes'),
  toast: noun('pan tostado', false, 'panes tostados'),
  puff: noun('pieza', true),
  twist: noun('pieza', true),
  section: noun('gajo', false),
  inch: noun('pulgada', true),
  oz: noun('oz', true, 'oz'),
  'fl oz': noun('fl oz', true, 'fl oz'),
  ml: noun('ml', false, 'ml'),
  lb: noun('lb', true, 'lb'),
  quart: noun('cuarto de galón', false, 'cuartos de galón'),
};

/** English plurals the descriptions use, to their singular above. */
const PLURALS: Record<string, string> = {
  cups: 'cup',
  slices: 'slice',
  pieces: 'piece',
  chips: 'chip',
  crackers: 'cracker',
  cookies: 'cookie',
  nuts: 'nut',
  beans: 'bean',
  berries: 'berry',
  servings: 'serving',
  tablespoons: 'tablespoon',
  teaspoons: 'teaspoon',
  eggs: 'egg',
  strips: 'strip',
  sticks: 'stick',
  wings: 'wing',
  nuggets: 'nugget',
  kernels: 'kernel',
  leaves: 'leaf',
  halves: 'half',
  fries: 'fry',
  pretzels: 'pretzel',
  scoops: 'scoop',
  bars: 'bar',
  cubes: 'cube',
  links: 'link',
  meatballs: 'meatball',
  fruits: 'fruit',
  pancakes: 'pancake',
  waffles: 'waffle',
  cakes: 'cake',
  pies: 'pie',
  tortillas: 'tortilla',
  tacos: 'taco',
  chunks: 'chunk',
  inches: 'inch',
};

/** An English plural's singular, when the tables know it ("tamales" → "tamale"). */
const singularOf = (word: string): string => {
  if (Object.hasOwn(PLURALS, word)) return PLURALS[word];
  if (Object.hasOwn(NOUNS, word)) return word;
  if (word.endsWith('s') && Object.hasOwn(NOUNS, word.slice(0, -1))) return word.slice(0, -1);
  if (word.endsWith('es') && Object.hasOwn(NOUNS, word.slice(0, -2))) return word.slice(0, -2);
  return word;
};

type Adjective = { m: string; f: string };

const adj = (m: string, f = m): Adjective => ({ m, f });

/** Size words before a measure, English → Spanish (agreeing with the measure). */
const ADJECTIVES: Record<string, Adjective> = {
  small: adj('chico', 'chica'),
  medium: adj('mediano', 'mediana'),
  large: adj('grande'),
  'extra large': adj('extra grande'),
  'extra-large': adj('extra grande'),
  jumbo: adj('jumbo'),
  regular: adj('regular'),
  standard: adj('estándar'),
  miniature: adj('mini'),
  mini: adj('mini'),
  little: adj('chico', 'chica'),
  tiny: adj('mini'),
  individual: adj('individual'),
  'single serving': adj('individual'),
  single: adj('individual'),
  thin: adj('delgado', 'delgada'),
  'very thin': adj('muy delgado', 'muy delgada'),
  thick: adj('grueso', 'gruesa'),
  whole: adj('entero', 'entera'),
  half: adj('medio', 'media'),
  double: adj('doble'),
  'personal size': adj('tamaño personal'),
  'snack size': adj('tamaño botana'),
  'snack-size': adj('tamaño botana'),
  'fun size': adj('tamaño mini'),
  'bite size': adj('tamaño bocado'),
  'sandwich size': adj('para sándwich'),
  'cracker-size': adj('tamaño galleta'),
  child: adj('infantil'),
  senior: adj('de adulto mayor'),
  fun: adj('mini'),
  kids: adj('infantil'),
  baby: adj('baby'),
  new: adj('cambray'),
  belgian: adj('belga'),
  french: adj('francés', 'francesa'),
  english: adj('inglés', 'inglesa'),
  frozen: adj('congelado', 'congelada'),
  boneless: adj('sin hueso'),
  cocktail: adj('tipo coctel'),
  'breakfast size': adj('de desayuno'),
  prepackaged: adj('empaquetado', 'empaquetada'),
  microwavable: adj('para microondas'),
  microwave: adj('para microondas'),
  square: adj('cuadrado', 'cuadrada'),
  round: adj('redondo', 'redonda'),
  triangular: adj('triangular'),
  rectangular: adj('rectangular'),
  full: adj('completo', 'completa'),
  'silver dollar': adj('mini'),
  'bun-size': adj('tamaño pan'),
  dinner: adj('de cena'),
  school: adj('escolar'),
  'fast food': adj('de comida rápida'),
};

/** What follows a comma or sits in parentheses: about the food, so masculine ("cocido"). */
const QUALIFIERS: Record<string, string | null> = {
  nfs: null,
  'ns as to size': null,
  'ns as to shape': null,
  cooked: 'cocido',
  raw: 'crudo',
  diced: 'en cubos',
  cubed: 'en cubos',
  cubes: 'en cubos',
  chopped: 'picado',
  'chopped or diced': 'picado',
  sliced: 'en rebanadas',
  slices: 'en rebanadas',
  shredded: 'rallado',
  grated: 'rallado',
  mashed: 'en puré',
  pureed: 'en puré',
  melted: 'derretido',
  crumbled: 'desmoronado',
  crushed: 'triturado',
  pieces: 'en trozos',
  'pieces or slices': 'en trozos o rebanadas',
  'pieces or chips': 'en trozos',
  strips: 'en tiras',
  'strips or slices': 'en tiras o rebanadas',
  sections: 'en gajos',
  kernels: 'en granos',
  'whole kernels': 'en granos enteros',
  flowerets: 'en floretes',
  sprigs: 'en ramitas',
  leaves: 'en hojas',
  'oyster crackers': 'galletas ostioneras',
  chips: null,
  'large chips': null,
  'mini chips': null,
  nuggets: null,
  'bite size': 'tamaño bocado',
  'very thin': 'muy delgada',
  'thin/small': 'delgada o chica',
  chunks: 'en trozos',
  halves: 'en mitades',
  whole: 'entero',
  dry: 'en seco',
  prepared: 'preparado',
  reconstituted: 'reconstituido',
  frozen: 'congelado',
  drained: 'escurrido',
  packed: 'compactado',
  popped: 'ya reventado',
  unpopped: 'sin reventar',
  boneless: 'sin hueso',
  'bone removed': 'sin hueso',
  'with bone': 'con hueso',
  skinless: 'sin piel',
  'with skin': 'con piel',
  'without shell': 'sin cáscara',
  'in shell': 'con cáscara',
  'any size': 'cualquier tamaño',
  pitted: 'sin hueso',
  ground: 'molido',
  unthawed: 'congelado',
  'not packed': 'sin compactar',
  '1" pieces': 'en trozos de 1 pulgada',
  farfalle: 'moñitos',
  penne: 'pluma',
  shells: 'conchitas',
  rotini: 'tornillos',
  elbows: 'coditos',
  spaghetti: 'espagueti',
  lasagne: 'lasaña',
  'any cut': 'cualquier corte',
  'crust not eaten': 'sin orilla',
  'no ice': 'sin hielo',
  'with ice': 'con hielo',
  'snack-size': 'tamaño botana',
  'snack size': 'tamaño botana',
  thin: 'delgada',
  thick: 'gruesa',
  '1 layer cake': 'pastel de 1 capa',
  '2+ layer cake': 'pastel de 2 o más capas',
  '1 slice bread': '1 rebanada de pan',
  'large pizza': 'pizza grande',
  'medium pizza': 'pizza mediana',
  'small pizza': 'pizza chica',
  'extra-large pizza': 'pizza extra grande',
  shoestring: 'corte delgado',
  'crinkle cut': 'corte ondulado',
  'straight cut': 'corte recto',
  'spiral or curly': 'corte en espiral',
  'excluding refuse': 'sin desperdicio',
  'about 9" long': 'unas 9 pulgadas de largo',
  'about 22" long': 'unas 22 pulgadas de largo',
};

/** Words that read as a separator between alternatives. */
const OR = new Set(['or', '/']);

/** Numbers and units inside parentheses: "(12 fl oz)", `(5-7" diameter)`, "(16.9 fl oz or 500 ml)". */
const MEASURE =
  /^(?:about |approx\.? )?[\d./\s-]+(?:"|fl oz|oz|ml|lb|g|in|inch|inches)?(?:\s*(?:diameter|dia|long|square|or|to|x|[\d./\s-]+(?:"|fl oz|oz|ml|lb|g)?))*$/i;

const measureEs = (text: string): string =>
  text
    .replace(/\babout\b/gi, 'unas')
    .replace(/\bapprox\.?/gi, 'aprox.')
    .replace(/\s*\bdiameter\b|\s*\bdia\b\.?/gi, ' de diámetro')
    .replace(/\blong\b/gi, 'de largo')
    .replace(/\bsquare\b/gi, 'en cuadro')
    .replace(/\bor\b/gi, 'o')
    .replace(/\bto\b/gi, 'a')
    .replace(/\binch(es)?\b|\bin\b/gi, 'pulgadas')
    .replace(/\s{2,}/g, ' ')
    .trim();

const AMOUNT = /^(\d+(?:\.\d+)?(?:\s+\d+\/\d+)?|\d+\/\d+)\s+(.+)$/;

/** Whether the amount reads as one ("1", "1/2", "0.5") or as many ("2", "1 1/2", "10"). */
const isPlural = (amount: string): boolean => {
  if (amount.includes(' ')) return true;
  if (amount.includes('/')) return false;
  return Number(amount) > 1;
};

type Token =
  | { kind: 'adj'; value: Adjective }
  | { kind: 'noun'; value: Noun }
  | { kind: 'or'; value: string }
  | { kind: 'measure'; value: string };

/** The longest phrase a table knows at the start of `words`, and how many words it took. */
const longest = <T>(table: Record<string, T>, words: string[]): [T, number] | null => {
  for (let n = Math.min(3, words.length); n > 0; n--) {
    const key = words.slice(0, n).join(' ');
    if (Object.hasOwn(table, key)) return [table[key], n];
  }
  return null;
};

/** The longest measure at the start of `words`, a plural read as its singular ("egg rolls"). */
const longestNoun = (words: string[]): [Noun, number] | null => {
  for (let n = Math.min(3, words.length); n > 0; n--) {
    const phrase = words.slice(0, n);
    const key = [...phrase.slice(0, -1), singularOf(phrase[n - 1])].join(' ');
    const first = [singularOf(phrase[0]), ...phrase.slice(1)].join(' ');
    if (Object.hasOwn(NOUNS, key)) return [NOUNS[key], n];
    if (Object.hasOwn(NOUNS, first)) return [NOUNS[first], n];
  }
  return null;
};

/** Invariable size words: "mini", "jumbo", and the ones that are a phrase ("de desayuno"). */
const INVARIABLE = /^(de|para|tipo|tamaño|sin|con) |^(mini|jumbo|baby|cambray|light)$/;

/** A size word agreeing in number with many of a measure: "grande" → "grandes", "regular" → "regulares". */
const pluralAdjective = (word: string): string => {
  if (INVARIABLE.test(word)) return word;
  if (/[aeo]$/.test(word)) return `${word}s`;
  if (/és$/.test(word)) return `${word.slice(0, -2)}eses`;
  if (/[lr]$/.test(word)) return `${word}es`;
  return word;
};

const tokenize = (head: string): Token[] | null => {
  const words = head.toLowerCase().replace(/\//g, ' / ').split(/\s+/).filter(Boolean);
  const out: Token[] = [];
  let i = 0;
  while (i < words.length) {
    const rest = words.slice(i);
    // "6 oz container", "100 calorie package": the number and its unit describe the measure.
    if (/^\d+(\.\d+)?$/.test(rest[0])) {
      const unit = longest(NOUNS, rest.slice(1));
      if (unit) {
        const one = Number(rest[0]) === 1;
        out.push({ kind: 'measure', value: `${rest[0]} ${one ? unit[0].one : unit[0].many}` });
        i += 1 + unit[1];
        continue;
      }
      if (rest[1] === 'calorie') {
        out.push({ kind: 'measure', value: `${rest[0]} calorías` });
        i += 2;
        continue;
      }
      return null;
    }
    if (OR.has(rest[0])) {
      out.push({ kind: 'or', value: rest[0] === '/' ? '/' : ' o ' });
      i += 1;
      continue;
    }
    // The longer phrase wins; on a tie a word with more after it is a size ("half circle"), and
    // the last word is the measure ("1 half").
    const a = longest(ADJECTIVES, rest);
    const n = longestNoun(rest);
    const isAdj = a && (!n || a[1] > n[1] || (a[1] === n[1] && i + a[1] < words.length));
    if (isAdj) {
      out.push({ kind: 'adj', value: a[0] });
      i += a[1];
    } else if (n) {
      out.push({ kind: 'noun', value: n[0] });
      i += n[1];
    } else return null;
  }
  return out;
};

/** "large single serving bag" → "bolsa individual grande"; null when a word is not known. */
const headEs = (head: string, many: boolean): string | null => {
  const tokens = tokenize(head);
  if (!tokens?.length) return null;
  const nouns = tokens.flatMap((t) => (t.kind === 'noun' ? [t.value] : []));
  const measures = tokens.flatMap((t) => (t.kind === 'measure' ? [t.value] : []));
  // The last noun is the measure; earlier ones say what it holds ("chicken breast" → "pechuga
  // de pollo"), unless they are alternatives ("piece/slice" → "pieza/rebanada").
  const main = nouns.at(-1) ?? noun('pieza', true);
  // Size words, kept in groups joined by "or" / "/"; Spanish reverses the groups' order.
  const groups: string[] = [];
  let join: string | null = null;
  const nounAlternatives: Noun[] = [];
  const complements: Noun[] = [];
  tokens.forEach((t, at) => {
    if (t.kind === 'or') {
      join = t.value;
      return;
    }
    if (t.kind === 'adj') {
      const one = main.f ? t.value.f : t.value.m;
      const word = many ? pluralAdjective(one) : one;
      if (join && groups.length) groups[groups.length - 1] += `${join}${word}`;
      else groups.push(word);
    } else if (t.kind === 'noun' && t.value !== main) {
      if (join || tokens[at + 1]?.kind === 'or') nounAlternatives.push(t.value);
      else complements.push(t.value);
    }
    join = null;
  });
  const lead = [...nounAlternatives, main].map((n) => (many ? n.many : n.one)).join('/');
  const sizes = groups.reverse();
  const of = complements.map((c) => `de ${c.one}`);
  const measureOf = measures.map((m) => `de ${m}`);
  return [lead, ...sizes, ...of, ...measureOf].join(' ');
};

const qualifierEs = (text: string, many: boolean): string | null | undefined => {
  const key = text.toLowerCase().trim();
  if (Object.hasOwn(QUALIFIERS, key)) return QUALIFIERS[key];
  if (MEASURE.test(key)) return measureEs(key);
  // A qualifier that is itself a head: "large pizza", "1 slice bread".
  const amount = AMOUNT.exec(key);
  if (amount) {
    const head = headEs(amount[2], isPlural(amount[1]));
    return head ? `${amount[1]} ${head}` : undefined;
  }
  const head = headEs(key, many);
  return head ?? undefined;
};

const cache = new Map<string, string | null>();

/**
 * A USDA portion description in Spanish, or null when it holds a word the tables do not know.
 * Pure and memoized: the same few hundred descriptions repeat across the catalogue.
 */
export const portionEs = (description: string): string | null => {
  const hit = cache.get(description);
  if (hit !== undefined) return hit;
  const out = translate(description);
  cache.set(description, out);
  return out;
};

/** Kitchen measures: the words after one say what is in it ("1 cup slices"). */
const VOLUMES = new Set(['cup', 'tablespoon', 'tbsp', 'teaspoon', 'tsp']);

/** A qualifier that is only size words ("small", "extra large"), none the qualifiers table reads. */
const isSizeOnly = (text: string): boolean => {
  const key = text.toLowerCase().trim();
  if (!key || Object.hasOwn(QUALIFIERS, key)) return false;
  const tokens = tokenize(key);
  return !!tokens?.length && tokens.every((t) => t.kind === 'adj' || t.kind === 'or');
};

const translate = (description: string): string | null => {
  const trimmed = description.trim();
  // "5 oz package" is one package of 5 oz, not five.
  const sized = /^\d+(?:\.\d+)?\s+(?:fl oz|oz|lb|ml|g)\s+(\S+)/i.exec(trimmed);
  if (sized && Object.hasOwn(NOUNS, singularOf(sized[1].toLowerCase()))) {
    return translate(`1 ${trimmed}`);
  }
  // "1 tsp or 1 packet": two measures, each read on its own.
  const either = /^(\d.*?) or (\d.*)$/.exec(trimmed);
  if (either && !trimmed.includes('(')) {
    const [a, b] = [translate(either[1]), translate(either[2])];
    return a && b ? `${a} o ${b}` : null;
  }
  const m = AMOUNT.exec(trimmed);
  if (!m) return null;
  const [, amount, rest] = m;
  const many = isPlural(amount);
  // Parentheses come out first; what is left splits on commas into the head and its qualifiers.
  const parens: string[] = [];
  const bare = rest.replace(/\(([^)]*)\)/g, (_, inner: string) => {
    parens.push(inner);
    return ' ';
  });
  let [head, ...quals] = bare.split(',').map((s) => s.trim());
  // "1 cup slices", "1 cup pieces": what follows a kitchen measure is about the food in it.
  const words = head.split(/\s+/);
  if (
    words.length > 1 &&
    !/^\d/.test(words[1]) &&
    VOLUMES.has(singularOf(words[0].toLowerCase()))
  ) {
    quals.unshift(words.slice(1).join(' '));
    head = words[0];
  }
  // "1 fruit, small", "1 drink, small (16 fl oz)": a size after the comma sizes the measure.
  quals = quals.filter((q) => {
    if (!isSizeOnly(q)) return true;
    head = `${q} ${head}`;
    return false;
  });
  let lead = headEs(head, many);
  // "1 cup sliced", "1 cup penne": a qualifier written without its comma.
  const last = head.lastIndexOf(' ');
  if (!lead && last > 0 && Object.hasOwn(QUALIFIERS, head.slice(last + 1).toLowerCase())) {
    quals.unshift(head.slice(last + 1));
    head = head.slice(0, last);
    lead = headEs(head, many);
  }
  if (!lead) return null;
  const extras: string[] = [];
  for (const q of quals.filter(Boolean)) {
    const es = qualifierEs(q, many);
    if (es === undefined) return null;
    if (es) extras.push(es);
  }
  const inParens: string[] = [];
  for (const p of parens) {
    if (p.trim().toLowerCase() === `${amount} ${head}`.toLowerCase()) continue;
    const es = qualifierEs(p, many);
    if (es === undefined) return null;
    if (es) inParens.push(es);
  }
  const text = [`${amount} ${lead}`, ...extras].join(', ');
  return inParens.length ? `${text} (${inParens.join(', ')})` : text;
};

/** A portion's description in the app's language: USDA's English, or its Spanish by rule. */
export const portionText = (description: string, locale: LocaleCode): string =>
  locale === 'es' ? (portionEs(description) ?? description) : description;
