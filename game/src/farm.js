// The farm's state and its rules, with no drawing in it: a plot of beds, the purse, the day, the
// hens and what the player has unlocked. Every change goes through a function here so the renderer
// and the screenshot scenes only ever read the state.

import {
  CHICKEN_EGG_SECONDS, CROPS, DAY, DAYS_PER_SEASON, EGG_VALUE, ENERGY_PER_DAY, GRID,
  SEASONS, START_COINS,
} from './config.js';

export const BED_EMPTY = 'empty';
export const BED_TILLED = 'tilled';

/** A fresh farm: every bed grass, the first two rows open, one hen, a purse and a morning. */
export function createFarm() {
  const beds = [];
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      beds.push({ row, col, state: BED_EMPTY, wet: false, crop: null, growth: 0, wateredToday: false });
    }
  }
  return {
    beds,
    coins: START_COINS,
    day: 1,
    season: 0,
    clock: 0,
    energy: ENERGY_PER_DAY,
    hens: 1,
    eggs: 0,
    eggTimer: 0,
    unlocked: { rows: 2, can: false, sprinkler: false, starfruit: false },
    seeds: { turnip: 3, carrot: 0, corn: 0, pumpkin: 0, starfruit: 0 },
    harvest: {},
    selected: 0,
    bought: 0,
    sold: 0,
    log: [],
  };
}

export const bedIndex = (row, col) => row * GRID.cols + col;
export const openRows = (farm) => farm.unlocked.rows;
export const seasonName = (farm) => SEASONS[farm.season % SEASONS.length];
export const hourOfDay = (farm) => DAY.startHour + (DAY.endHour - DAY.startHour) * farm.clock;
export const isNight = (farm) => farm.clock >= 1;

/** The crop the player has selected, or null when they hold an empty hand. */
export const selectedCrop = (farm) => CROPS[farm.selected] ?? null;

/** A short line for the log the HUD shows, newest first, kept to a handful. */
function say(farm, text) {
  farm.log.unshift(text);
  if (farm.log.length > 4) farm.log.pop();
}

/** Seconds a crop needs to ripen, faster in its own season. */
export function growSeconds(farm, crop) {
  const best = CROPS.indexOf(crop) === farm.season % CROPS.length;
  return crop.grow * (best ? 0.8 : 1);
}

/** The stage a crop shows: 0 seed, 1 sprout, 2 young, 3 ripe. */
export function stageOf(farm, bed) {
  if (!bed.crop) return -1;
  const need = growSeconds(farm, bed.crop);
  const ratio = bed.growth / need;
  if (ratio >= 1) return 3;
  if (ratio >= 0.6) return 2;
  if (ratio >= 0.25) return 1;
  return 0;
}

export const isRipe = (farm, bed) => bed.crop !== null && stageOf(farm, bed) === 3;

/**
 * What clicking a bed does, in the game's own order: harvest a ripe crop, else water a dry one,
 * else plant the selected seed, else till the grass. Returns what happened, for the renderer's
 * little pop and for the log.
 */
export function useBed(farm, bed) {
  if (bed.state === BED_EMPTY) {
    if (farm.energy < 3) return 'tired';
    bed.state = BED_TILLED;
    farm.energy -= 3;
    return 'tilled';
  }
  if (bed.crop && isRipe(farm, bed)) {
    const crop = bed.crop;
    farm.harvest[crop.id] = (farm.harvest[crop.id] ?? 0) + 1;
    bed.crop = null;
    bed.growth = 0;
    bed.wet = false;
    bed.wateredToday = false;
    farm.energy -= 1;
    say(farm, `${crop.name} harvested`);
    return 'harvested';
  }
  if (bed.crop && !bed.wet) {
    if (farm.energy < 1) return 'tired';
    bed.wet = true;
    bed.wateredToday = true;
    farm.energy -= 1;
    return 'watered';
  }
  if (!bed.crop) {
    const crop = selectedCrop(farm);
    if (!crop || (farm.seeds[crop.id] ?? 0) < 1) return 'noseed';
    if (farm.energy < 1) return 'tired';
    farm.seeds[crop.id] -= 1;
    bed.crop = crop;
    bed.growth = 0;
    bed.wet = false;
    bed.wateredToday = false;
    farm.energy -= 1;
    return 'planted';
  }
  return 'nothing';
}

export const canBuySeed = (farm, crop) => farm.coins >= crop.cost
  && (crop.id !== 'starfruit' || farm.unlocked.starfruit);

export function buySeed(farm, crop) {
  if (!canBuySeed(farm, crop)) return false;
  farm.coins -= crop.cost;
  farm.seeds[crop.id] = (farm.seeds[crop.id] ?? 0) + 1;
  farm.selected = CROPS.indexOf(crop);
  return true;
}

/** Sell everything in the harvest basket, and any eggs, at the day's prices. */
export function sellAll(farm) {
  let total = 0;
  for (const crop of CROPS) {
    const n = farm.harvest[crop.id] ?? 0;
    if (!n) continue;
    total += n * crop.value;
    farm.harvest[crop.id] = 0;
  }
  total += farm.eggs * EGG_VALUE;
  farm.eggs = 0;
  farm.coins += total;
  farm.sold += total;
  if (total) say(farm, `sold for ${total} c`);
  return total;
}

/** Buy an upgrade by id, once. */
export function buyUpgrade(farm, up) {
  if (farm.coins < up.price) return false;
  const u = farm.unlocked;
  if (up.id === 'land' && u.rows >= GRID.rows) return false;
  if (up.id === 'can' && u.can) return false;
  if (up.id === 'sprinkler' && u.sprinkler) return false;
  if (up.id === 'chicken') {
    if (farm.coins < up.price) return false;
    farm.coins -= up.price;
    farm.hens += 1;
    say(farm, 'a hen joined');
    return true;
  }
  if (up.id === 'starfruit' && u.starfruit) return false;
  farm.coins -= up.price;
  if (up.id === 'land') u.rows = GRID.rows;
  else if (up.id === 'can') u.can = true;
  else if (up.id === 'sprinkler') u.sprinkler = true;
  else if (up.id === 'starfruit') u.starfruit = true;
  say(farm, up.name);
  return true;
}

export const upgradeOwned = (farm, up) => (up.id === 'land' ? farm.unlocked.rows >= GRID.rows
  : up.id === 'chicken' ? false
  : up.id === 'starfruit' ? farm.unlocked.starfruit
  : farm.unlocked[up.id] === true);

/**
 * Advance the day by `dt` seconds: crops grow while watered, hens lay, and at dusk the day closes
 * (the harvest keeps, the energy and the watering reset, every bed's soil dries).
 */
export function tick(farm, dt) {
  farm.clock = Math.min(1, farm.clock + dt / DAY.seconds);

  for (const bed of farm.beds) {
    if (!bed.crop || !bed.wet) continue;
    bed.growth += dt;
  }

  farm.eggTimer += dt;
  if (farm.eggTimer >= CHICKEN_EGG_SECONDS) {
    farm.eggTimer -= CHICKEN_EGG_SECONDS;
    farm.eggs += farm.hens;
  }

  if (farm.clock >= 1) nextDay(farm);
}

export function nextDay(farm) {
  farm.day += 1;
  if (farm.day % DAYS_PER_SEASON === 0) farm.season = (farm.season + 1) % SEASONS.length;
  farm.clock = 0;
  farm.energy = ENERGY_PER_DAY;
  for (const bed of farm.beds) {
    if (!bed.wateredToday) bed.wet = false;
    bed.wateredToday = false;
    if (farm.unlocked.sprinkler) bed.wet = true;
  }
  say(farm, `day ${farm.day}, ${seasonName(farm)}`);
}

/** The farm's net worth, what the HUD's goal line counts. */
export function netWorth(farm) {
  let worth = farm.coins + farm.eggs * EGG_VALUE + farm.hens * 30;
  for (const crop of CROPS) worth += (farm.harvest[crop.id] ?? 0) * crop.value;
  for (const bed of farm.beds) if (isRipe(farm, bed)) worth += bed.crop.value;
  return worth;
}
