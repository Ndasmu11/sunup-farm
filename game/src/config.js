// Every number and colour the farm runs on, in one place: the field's logical size, the plot grid,
// the crops with their cost and growth, the animals, the upgrades and the shape of a day.

export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

/** The plot: a grid of square beds, top-left corner and size in field pixels. */
export const GRID = { cols: 10, rows: 4, tile: 64, x: 196, y: 232 };

/** A day runs from morning to night in `seconds`; the clock is a fraction of the day. */
export const DAY = { seconds: 70, startHour: 6, endHour: 22 };
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 6;
export const START_COINS = 40;
export const ENERGY_PER_DAY = 100;

/** What each action costs of the day's energy. */
export const COST = { till: 3, plant: 1, water: 1, harvest: 1 };

/**
 * The crops, cheapest and quickest first. `grow` is seconds of watered growth to ripe, `value` what
 * its harvest sells for, `leaf` and `fruit` what it looks like at each stage.
 */
export const CROPS = [
  { id: 'turnip', name: 'Turnip', cost: 4, grow: 12, value: 12, leaf: '#7fae4b', fruit: '#efe6cb', seed: '#d9c9a3' },
  { id: 'carrot', name: 'Carrot', cost: 10, grow: 20, value: 32, leaf: '#5f9a3e', fruit: '#e8823a', seed: '#c98b4a' },
  { id: 'corn', name: 'Corn', cost: 22, grow: 30, value: 76, leaf: '#6b9e3a', fruit: '#f2c744', seed: '#e0c25a' },
  { id: 'pumpkin', name: 'Pumpkin', cost: 50, grow: 48, value: 178, leaf: '#4e8a35', fruit: '#e07a2a', seed: '#b8763a' },
  { id: 'starfruit', name: 'Starfruit', cost: 110, grow: 70, value: 420, leaf: '#3f7a2e', fruit: '#f5d94a', seed: '#e8d98a' },
];

export const EGG_VALUE = 14;
export const CHICKEN_PRICE = 60;
export const CHICKEN_EGG_SECONDS = 26;

/** The upgrades the market sells: land, tools, buildings and the seed nobody starts with. */
export const UPGRADES = [
  { id: 'land', name: 'Clear the far rows', note: 'frees rows 3 and 4 of the plot', price: 120 },
  { id: 'can', name: 'Wide watering can', note: 'waters a whole row at once', price: 180 },
  { id: 'sprinkler', name: 'Sprinkler', note: 'waters every bed each morning', price: 420 },
  { id: 'chicken', name: 'Another hen', note: 'one more egg every half minute', price: CHICKEN_PRICE },
  { id: 'starfruit', name: 'Starfruit seed', note: 'the slow, rich crop', price: 150 },
];

export const COLORS = {
  sky: '#bfe3f0',
  grass: '#7fb356',
  grassDark: '#6ea247',
  grassLight: '#93c268',
  soil: '#8a6242',
  soilTilled: '#6f4a2e',
  soilWet: '#54371f',
  furrow: '#5b3b23',
  fence: '#c9a476',
  fenceDark: '#a8834f',
  barn: '#b5503f',
  barnDark: '#8e3a2c',
  roof: '#6f4436',
  coop: '#c8a05a',
  path: '#cbb389',
  ink: '#241a12',
  paper: '#fdf7e8',
  shadow: 'rgba(30, 22, 12, 0.22)',
};

export const HUD = { height: 84, bar: 78 };
