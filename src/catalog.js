/**
 * Static game catalog: Levels L01–L09, Pizza toppings, Bento fillings,
 * unlock thresholds, order tickets, and cascading smart defaults.
 */

export const LEVELS = [
  {
    id: 1,
    code: 'L01',
    name: 'Dough Beginner',
    tagline: 'Equivalent cuts, finish 1 whole & bigger shares',
    audience: '2nd Grade',
    defaultInput: 'builder',
    allowBuilder: true,
    defaultVisuals: true,
    defaultRequireSimplified: false,
    warmthSeconds: 26,
  },
  {
    id: 2,
    code: 'L02',
    name: 'Slice Siblings',
    tagline: 'Add & subtract matching slices (≤ 1)',
    audience: '2nd–3rd Grade',
    defaultInput: 'builder',
    allowBuilder: true,
    defaultVisuals: true,
    defaultRequireSimplified: false,
    warmthSeconds: 26,
  },
  {
    id: 3,
    code: 'L03',
    name: 'Double Decker',
    tagline: 'Matching slices crossing 1 whole',
    audience: '3rd Grade',
    defaultInput: 'choices',
    allowBuilder: true,
    defaultVisuals: true,
    defaultRequireSimplified: false,
    warmthSeconds: 28,
  },
  {
    id: 4,
    code: 'L04',
    name: 'Easy Splits',
    tagline: 'One slice size divides the other',
    audience: '3rd–4th Grade',
    defaultInput: 'choices',
    allowBuilder: true,
    defaultVisuals: true,
    defaultRequireSimplified: false,
    warmthSeconds: 34,
  },
  {
    id: 5,
    code: 'L05',
    name: 'Cross-Cut Chef',
    tagline: 'Unlike slices, small common cuts (≤ 12)',
    audience: '4th Grade',
    defaultInput: 'choices',
    allowBuilder: true,
    defaultVisuals: true,
    defaultRequireSimplified: false,
    warmthSeconds: 40,
  },
  {
    id: 6,
    code: 'L06',
    name: 'Master Reducer',
    tagline: 'Larger denominators & simplest form',
    audience: '5th Grade',
    defaultInput: 'keypad',
    allowBuilder: false,
    defaultVisuals: true,
    defaultRequireSimplified: true,
    warmthSeconds: 48,
  },
  {
    id: 7,
    code: 'L07',
    name: 'Mixed-Up Orders',
    tagline: 'Mixed numbers with carrying & borrowing',
    audience: '5th–6th Grade',
    defaultInput: 'keypad',
    allowBuilder: false,
    defaultVisuals: true,
    defaultRequireSimplified: true,
    warmthSeconds: 56,
  },
  {
    id: 8,
    code: 'L08',
    name: 'Head Chef',
    tagline: '3-fraction combos & recipe scaling',
    audience: 'Adult Warm-Up',
    defaultInput: 'keypad',
    allowBuilder: false,
    defaultVisuals: false,
    defaultRequireSimplified: true,
    warmthSeconds: 68,
  },
  {
    id: 9,
    code: 'L09',
    name: 'Kitchen Nightmare',
    tagline: 'Ugly primes, gnarly borrowing & mixed division',
    audience: 'Extreme Challenge',
    defaultInput: 'keypad',
    allowBuilder: false,
    defaultVisuals: false,
    defaultRequireSimplified: true,
    warmthSeconds: 95,
  },
];

export function getLevel(id) {
  return LEVELS.find((l) => l.id === Number(id)) || LEVELS[0];
}

export const INPUT_MODES = [
  { id: 'builder', label: 'Tap Slices', short: 'Tap Slices' },
  { id: 'choices', label: 'Choices', short: 'Choices' },
  { id: 'keypad', label: 'Keypad', short: 'Keypad' },
];

export const DISH_TYPES = [
  { id: 'pizza', label: 'Pizza', containerWord: 'pan', pieceWord: 'slice', piecesWord: 'slices' },
  { id: 'bento', label: 'Bento', containerWord: 'box', pieceWord: 'slot', piecesWord: 'slots' },
];

export const PIZZA_TOPPINGS = [
  { id: 'pepperoni', name: 'Pepperoni', unlockStars: 0 },
  { id: 'mushroom', name: 'Mushroom', unlockStars: 0 },
  { id: 'pineapple', name: 'Pineapple', unlockStars: 0 },
  { id: 'olive', name: 'Black Olive', unlockStars: 0 },
  { id: 'cheese', name: 'Extra Cheese', unlockStars: 0 },
  { id: 'jalapeno', name: 'Jalapeño', unlockStars: 0 },
  { id: 'basil', name: 'Fresh Basil', unlockStars: 0 },
  { id: 'sausage', name: 'Sausage', unlockStars: 0 },
  { id: 'meatball', name: 'Mega Meatball', unlockStars: 5 },
  { id: 'star', name: 'Gold Stars', unlockStars: 12 },
  { id: 'broccoli', name: 'Crispy Broccoli', unlockStars: 20 },
  { id: 'sprinkles', name: 'Party Sprinkles', unlockStars: 30 },
];

export const BENTO_FILLINGS = [
  { id: 'onigiri', name: 'Onigiri', unlockStars: 0 },
  { id: 'salmon', name: 'Salmon', unlockStars: 0 },
  { id: 'tamago', name: 'Tamago', unlockStars: 0 },
  { id: 'edamame', name: 'Edamame', unlockStars: 0 },
  { id: 'tempura', name: 'Tempura', unlockStars: 0 },
  { id: 'avocado', name: 'Avocado', unlockStars: 0 },
  { id: 'strawberry', name: 'Strawberry', unlockStars: 0 },
  { id: 'teriyaki', name: 'Teriyaki', unlockStars: 0 },
  { id: 'gyoza', name: 'Crispy Gyoza', unlockStars: 5 },
  { id: 'starcarrot', name: 'Star Carrots', unlockStars: 12 },
  { id: 'panda', name: 'Panda Rice', unlockStars: 20 },
  { id: 'mochi', name: 'Mochi', unlockStars: 30 },
];

export function getIngredientsForDish(dish) {
  return dish === 'bento' ? BENTO_FILLINGS : PIZZA_TOPPINGS;
}

export function getIngredient(dish, ingredientId) {
  const list = getIngredientsForDish(dish);
  return list.find((item) => item.id === ingredientId) || list[0];
}

export function getUnlockedIngredients(dish, familyStars) {
  return getIngredientsForDish(dish).filter((item) => item.unlockStars <= familyStars);
}

export const CUSTOMERS = [
  { id: 't1', seat: 'TABLE 01', name: 'Barnaby' },
  { id: 't2', seat: 'TABLE 02', name: 'Fiona' },
  { id: 't3', seat: 'COUNTER', name: 'Mochi' },
  { id: 't4', seat: 'TABLE 04', name: 'Pip' },
  { id: 't5', seat: 'BOOTH 05', name: 'Dexter' },
  { id: 't6', seat: 'TO-GO', name: 'Olive' },
  { id: 't7', seat: 'TABLE 07', name: 'Biscuit' },
  { id: 't8', seat: 'PATIO', name: 'Ollie' },
];

export const DEFAULT_PLAYERS = [
  {
    id: 'p1',
    name: 'Chef 1',
    active: true,
    level: 1,
    dish: 'pizza',
    ingredient: 'pepperoni',
    overrides: {},
  },
  {
    id: 'p2',
    name: 'Chef 2',
    active: true,
    level: 2,
    dish: 'bento',
    ingredient: 'onigiri',
    overrides: {},
  },
  {
    id: 'p3',
    name: 'Chef 3',
    active: false,
    level: 7,
    dish: 'bento',
    ingredient: 'salmon',
    overrides: {},
  },
  {
    id: 'p4',
    name: 'Chef 4',
    active: false,
    level: 8,
    dish: 'pizza',
    ingredient: 'jalapeno',
    overrides: {},
  },
];

/**
 * Resolve effective player preferences by cascading from Level defaults
 * and applying any explicit per-player overrides.
 */
export function resolvePlayerSettings(player) {
  const lvl = getLevel(player.level);
  const overrides = player.overrides || {};

  let inputMode = overrides.inputMode || lvl.defaultInput;
  if (inputMode === 'builder' && !lvl.allowBuilder) {
    inputMode = lvl.defaultInput;
  }

  const showVisuals =
    typeof overrides.showVisuals === 'boolean' ? overrides.showVisuals : lvl.defaultVisuals;

  const requireSimplified =
    typeof overrides.requireSimplified === 'boolean'
      ? overrides.requireSimplified
      : lvl.defaultRequireSimplified;

  return {
    levelObj: lvl,
    inputMode,
    showVisuals,
    requireSimplified,
    hasOverrides:
      Boolean(overrides.inputMode) ||
      typeof overrides.showVisuals === 'boolean' ||
      typeof overrides.requireSimplified === 'boolean',
  };
}
