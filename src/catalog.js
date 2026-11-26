/**
 * Static game catalog: Levels L1–L9, Pizza toppings, Bento fillings,
 * unlock thresholds, customers, and cascading smart defaults.
 */

export const LEVELS = [
  {
    id: 1,
    code: 'L1',
    name: 'Dough Beginner',
    tagline: 'Spot slices & finish 1 whole',
    audience: '2nd Grade',
    accent: '#2F8F5B',
    defaultInput: 'builder',
    allowBuilder: true,
    defaultVisuals: true,
    defaultRequireSimplified: false,
    warmthSeconds: 22,
  },
  {
    id: 2,
    code: 'L2',
    name: 'Slice Siblings',
    tagline: 'Add & subtract matching slices (≤ 1)',
    audience: '2nd–3rd Grade',
    accent: '#3B9E6C',
    defaultInput: 'builder',
    allowBuilder: true,
    defaultVisuals: true,
    defaultRequireSimplified: false,
    warmthSeconds: 25,
  },
  {
    id: 3,
    code: 'L3',
    name: 'Double Decker',
    tagline: 'Matching slices past 1 whole',
    audience: '3rd Grade',
    accent: '#D9822B',
    defaultInput: 'choices',
    allowBuilder: true,
    defaultVisuals: true,
    defaultRequireSimplified: false,
    warmthSeconds: 28,
  },
  {
    id: 4,
    code: 'L4',
    name: 'Easy Splits',
    tagline: 'One slice size divides the other',
    audience: '3rd–4th Grade',
    accent: '#E06D2F',
    defaultInput: 'choices',
    allowBuilder: true,
    defaultVisuals: true,
    defaultRequireSimplified: false,
    warmthSeconds: 32,
  },
  {
    id: 5,
    code: 'L5',
    name: 'Cross-Cut Chef',
    tagline: 'Unlike slices, small common cuts (≤ 12)',
    audience: '4th Grade',
    accent: '#D95336',
    defaultInput: 'choices',
    allowBuilder: true,
    defaultVisuals: true,
    defaultRequireSimplified: false,
    warmthSeconds: 38,
  },
  {
    id: 6,
    code: 'L6',
    name: 'Master Reducer',
    tagline: 'Bigger slices & simplest form',
    audience: '5th Grade',
    accent: '#C43E35',
    defaultInput: 'keypad',
    allowBuilder: false,
    defaultVisuals: true,
    defaultRequireSimplified: true,
    warmthSeconds: 45,
  },
  {
    id: 7,
    code: 'L7',
    name: 'Mixed-Up Orders',
    tagline: 'Mixed numbers with carrying & borrowing',
    audience: '5th–6th Grade',
    accent: '#A83254',
    defaultInput: 'keypad',
    allowBuilder: false,
    defaultVisuals: true,
    defaultRequireSimplified: true,
    warmthSeconds: 55,
  },
  {
    id: 8,
    code: 'L8',
    name: 'Head Chef',
    tagline: '3-fraction combos & recipe scaling',
    audience: 'Parent Warm-Up',
    accent: '#7D356B',
    defaultInput: 'keypad',
    allowBuilder: false,
    defaultVisuals: false,
    defaultRequireSimplified: true,
    warmthSeconds: 65,
  },
  {
    id: 9,
    code: 'L9',
    name: 'Kitchen Nightmare',
    tagline: 'Ugly primes, gnarly borrowing & chaos!',
    audience: 'Humble the Parents',
    accent: '#2D1F16',
    defaultInput: 'keypad',
    allowBuilder: false,
    defaultVisuals: false,
    defaultRequireSimplified: true,
    warmthSeconds: 90,
  },
];

export function getLevel(id) {
  return LEVELS.find((l) => l.id === Number(id)) || LEVELS[0];
}

export const INPUT_MODES = [
  { id: 'builder', label: 'Tap Slices', short: 'Tap Slices' },
  { id: 'choices', label: 'Multiple Choice', short: 'Choices' },
  { id: 'keypad', label: 'Fraction Keypad', short: 'Keypad' },
];

export const DISH_TYPES = [
  { id: 'pizza', label: 'Pizza', emoji: '🍕', containerWord: 'pan', pieceWord: 'slice', piecesWord: 'slices' },
  { id: 'bento', label: 'Bento Box', emoji: '🍱', containerWord: 'box', pieceWord: 'slot', piecesWord: 'slots' },
];

export const PIZZA_TOPPINGS = [
  { id: 'pepperoni', name: 'Pepperoni', color: '#C9382A', accent: '#E85D4A', unlockStars: 0 },
  { id: 'mushroom', name: 'Mushroom', color: '#B89B7A', accent: '#E6D5BE', unlockStars: 0 },
  { id: 'pineapple', name: 'Pineapple', color: '#F2B830', accent: '#FFE07A', unlockStars: 0 },
  { id: 'olive', name: 'Black Olive', color: '#33302E', accent: '#625C57', unlockStars: 0 },
  { id: 'cheese', name: 'Extra Cheese', color: '#F5C445', accent: '#FFF0A6', unlockStars: 0 },
  { id: 'jalapeno', name: 'Jalapeño', color: '#2F8F4E', accent: '#75C98B', unlockStars: 0 },
  { id: 'basil', name: 'Fresh Basil', color: '#2E7D44', accent: '#5BB872', unlockStars: 0 },
  { id: 'sausage', name: 'Sausage', color: '#8A4F32', accent: '#B87754', unlockStars: 0 },
  // Unlockable silly toppings
  { id: 'meatball', name: 'Mega Meatball', color: '#7A3722', accent: '#A8563B', unlockStars: 5 },
  { id: 'star', name: 'Gold Stars', color: '#F0AE1D', accent: '#FFF1A8', unlockStars: 12 },
  { id: 'broccoli', name: 'Crispy Broccoli', color: '#3A8E3D', accent: '#7ACC6B', unlockStars: 20 },
  { id: 'sprinkles', name: 'Party Sprinkles', color: '#E04F8A', accent: '#48B5E0', unlockStars: 30 },
];

export const BENTO_FILLINGS = [
  { id: 'onigiri', name: 'Onigiri', color: '#FFFFFF', accent: '#2E2B29', unlockStars: 0 },
  { id: 'salmon', name: 'Grilled Salmon', color: '#E87354', accent: '#FBB099', unlockStars: 0 },
  { id: 'tamago', name: 'Sweet Tamago', color: '#F2C138', accent: '#FFE27A', unlockStars: 0 },
  { id: 'edamame', name: 'Edamame', color: '#5AA64C', accent: '#9AD67E', unlockStars: 0 },
  { id: 'tempura', name: 'Shrimp Tempura', color: '#E0973E', accent: '#D94D3D', unlockStars: 0 },
  { id: 'avocado', name: 'Avocado', color: '#78A842', accent: '#C6DF7E', unlockStars: 0 },
  { id: 'strawberry', name: 'Strawberry', color: '#D93B4E', accent: '#4D9E52', unlockStars: 0 },
  { id: 'teriyaki', name: 'Teriyaki Glaze', color: '#874826', accent: '#C27E4E', unlockStars: 0 },
  // Unlockable silly fillings
  { id: 'gyoza', name: 'Crispy Gyoza', color: '#DFA65B', accent: '#F7E0B5', unlockStars: 5 },
  { id: 'starcarrot', name: 'Star Carrots', color: '#EE7B28', accent: '#FFB066', unlockStars: 12 },
  { id: 'panda', name: 'Panda Rice', color: '#F7F7F7', accent: '#262423', unlockStars: 20 },
  { id: 'mochi', name: 'Rainbow Mochi', color: '#F29BB5', accent: '#A8E0B9', unlockStars: 30 },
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
  { id: 'bear', name: 'Barnaby Bear', emoji: '🐻', color: '#B07645', quote: 'Extra hungry today!' },
  { id: 'fox', name: 'Fiona Fox', emoji: '🦊', color: '#DE6E33', quote: 'Quick as a fox, please!' },
  { id: 'cat', name: 'Mochi Cat', emoji: '🐱', color: '#E8A54B', quote: 'Purr-fect fractions only!' },
  { id: 'panda', name: 'Pip Panda', emoji: '🐼', color: '#4A5560', quote: 'Save me the best bite!' },
  { id: 'dino', name: 'Dexter Dino', emoji: '🦖', color: '#4A9C5D', quote: 'Dino-sized appetite!' },
  { id: 'owl', name: 'Olive Owl', emoji: '🦉', color: '#8A6345', quote: 'Whooo knows fractions?' },
  { id: 'bunny', name: 'Biscuit Bunny', emoji: '🐰', color: '#D67A90', quote: 'Hop to it, Chef!' },
  { id: 'otter', name: 'Ollie Otter', emoji: '🦦', color: '#8C6247', quote: 'Otterly delicious!' },
];

export const DEFAULT_PLAYERS = [
  {
    id: 'p1',
    name: 'Kid 1',
    active: true,
    level: 1,
    dish: 'pizza',
    ingredient: 'pepperoni',
    overrides: {},
  },
  {
    id: 'p2',
    name: 'Kid 2',
    active: true,
    level: 2,
    dish: 'bento',
    ingredient: 'onigiri',
    overrides: {},
  },
  {
    id: 'p3',
    name: 'Mom',
    active: false,
    level: 7,
    dish: 'bento',
    ingredient: 'salmon',
    overrides: {},
  },
  {
    id: 'p4',
    name: 'Dad',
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
  // Slice builder only supports L1–L5 cleanly (denominators <= 12)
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
