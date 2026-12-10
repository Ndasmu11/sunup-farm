// The screenshot scenes behind ?shot=title|play|dusk&seed=N. Each one plays the real rules forward
// from a fresh farm with a simple farmer's hand (till, plant, water, harvest, sell, buy), so the
// frame is what a real day looks like and the same seed always gives the same frame.
import { CROPS } from './config.js';
import { buySeed, buyUpgrade, createFarm, isRipe, openRows, sellAll, tick, useBed } from './farm.js';

const pick = (rng) => Math.floor(rng() * 1e9) / 1e9;

/** A tiny seeded generator so a scene never depends on the machine's clock. */
function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/**
 * Work the farm like a careful player for `seconds`: keep seed in the bag, plant every free bed,
 * water what is dry, harvest what is ripe, sell the basket each morning, and only buy seed with
 * money the last harvest brought in. Returns the farm.
 */
function play(farm, seconds, rand) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i += 1) {
    tick(farm, 1 / 60);
    if (i % 12 !== 0) continue;

    for (const bed of farm.beds) {
      if (bed.row >= openRows(farm)) continue;
      if (isRipe(farm, bed)) { useBed(farm, bed); continue; }
      if (bed.crop && !bed.wet) { useBed(farm, bed); continue; }
      if (bed.state === 'empty') { useBed(farm, bed); continue; }
      if (!bed.crop) {
        let crop = CROPS[farm.selected] ?? CROPS[0];
        if ((farm.seeds[crop.id] ?? 0) < 1) {
          // restock the cheapest seed the purse covers, never spending below a floor
          crop = [...CROPS].reverse().find((c) => c.cost <= farm.coins - 10)
            ?? CROPS.find((c) => c.cost <= farm.coins) ?? CROPS[0];
          if ((farm.seeds[crop.id] ?? 0) < 1 && !buySeed(farm, crop)) continue;
        }
        useBed(farm, bed);
      }
    }

    if (farm.eggs >= 2 || Object.values(farm.harvest).some((n) => n > 0)) sellAll(farm);
    // pour the early profit into land and a hen, the two that pay back fastest
    if (farm.coins > 150 && !farm.unlocked.can) buyUpgrade(farm, { id: 'can', price: 180, name: 'Wide watering can' });
    else if (farm.coins > 130) buyUpgrade(farm, { id: 'land', price: 120, name: 'Clear the far rows' });
    else if (farm.coins > 220) buyUpgrade(farm, { id: 'chicken', price: 60, name: 'Another hen' });
  }
  return farm;
}

/**
 * Set the scene named and return the screen to draw plus the farm it draws, already worked.
 * After the day is played, the farm is left to ripen a few beds with no hand to pick them, so the
 * frame shows crops at every stage including ripe ones, as a farm at a glance really looks.
 */
export function stageShot(name, seed) {
  const rand = seeded(seed);
  let farm = createFarm();
  const rest = (seconds) => {
    const steps = Math.round(seconds * 60);
    for (let i = 0; i < steps; i += 1) tick(farm, 1 / 60);
  };
  if (name === 'title') {
    farm = play(farm, 40, rand);
    rest(8);
    return { screen: 'title', farm, hover: null };
  }
  if (name === 'dusk') {
    farm = play(farm, 62, rand);
    rest(6);
    return { screen: 'dusk', farm, hover: null };
  }
  farm = play(farm, 26, rand);
  rest(9);
  // leave a bed under the farmer's hand for the shot: a ripe one to pick, else the first open bed
  const hover = farm.beds.find((b) => b.row < openRows(farm) && isRipe(farm, b))
    ?? farm.beds.find((b) => b.row < openRows(farm) && !b.crop && b.state !== 'empty')
    ?? farm.beds[0];
  return { screen: 'play', farm, hover };
}
