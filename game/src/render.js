// Everything the player sees: the farm drawn on one canvas, a HUD strip along the top and the day's
// summary at dusk. No rule lives here; it reads the farm and paints it.

import { COLORS, CROPS, EGG_VALUE, FIELD, GRID, HUD, UPGRADES } from './config.js';
import { hourOfDay, isRipe, netWorth, openRows, seasonName, stageOf } from './farm.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_DUSK = 'dusk';

const TILE = GRID.tile;
const ink = COLORS.ink;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, { size = 20, weight = 600, color = ink, align = 'left', font = 'ui-sans-serif, system-ui, sans-serif' } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// --- the ground and the buildings -------------------------------------------------------------

function drawGround(ctx) {
  ctx.fillStyle = COLORS.grass;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // mown stripes, cheap and enough to read as a field
  for (let x = 0; x < FIELD.width; x += 96) {
    ctx.fillStyle = (x / 96) % 2 ? COLORS.grassDark : COLORS.grassLight;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(x, 0, 48, FIELD.height);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = COLORS.path;
  ctx.fillRect(0, 172, FIELD.width, 34);
}

function drawBarn(ctx) {
  const x = 40, y = 84, w = 300, h = 100;
  ctx.fillStyle = COLORS.shadow;
  ctx.fillRect(x + 8, y + 10, w, h);
  ctx.fillStyle = COLORS.barn;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = COLORS.barnDark;
  ctx.fillRect(x, y + h - 18, w, 18);
  ctx.fillStyle = COLORS.roof;
  ctx.beginPath();
  ctx.moveTo(x - 12, y);
  ctx.lineTo(x + w / 2, y - 46);
  ctx.lineTo(x + w + 12, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f3e2c8';
  ctx.fillRect(x + w / 2 - 26, y + 40, 52, h - 40);
  ctx.fillStyle = COLORS.barnDark;
  ctx.fillRect(x + w / 2 - 2, y + 40, 4, h - 40);
  text(ctx, 'SOUTH FIELD', x + 14, y + 16, { size: 15, weight: 800, color: '#f7e7cd' });
}

function drawCoop(ctx, hens) {
  const x = 40, y = 340, w = 120, h = 92;
  ctx.fillStyle = COLORS.shadow;
  ctx.fillRect(x + 6, y + 8, w, h);
  ctx.fillStyle = COLORS.coop;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = COLORS.roof;
  ctx.beginPath();
  ctx.moveTo(x - 8, y);
  ctx.lineTo(x + w / 2, y - 30);
  ctx.lineTo(x + w + 8, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3b2a1c';
  roundRect(ctx, x + w / 2 - 16, y + 44, 32, 48, 6);
  ctx.fill();
  for (let i = 0; i < Math.min(hens, 4); i += 1) {
    ctx.fillStyle = '#fdf6e3';
    ctx.beginPath();
    ctx.arc(x + 26 + i * 22, y + h + 12, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9503a';
    ctx.beginPath();
    ctx.arc(x + 26 + i * 22, y + h + 6, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, 'HEN HOUSE', x + 10, y + 16, { size: 13, weight: 800, color: '#4a3520' });
}

// --- the plot ---------------------------------------------------------------------------------

function drawBed(ctx, bed, farm, hovered) {
  const x = GRID.x + bed.col * TILE;
  const y = GRID.y + bed.row * TILE;
  const open = bed.row < openRows(farm);

  ctx.fillStyle = open ? (bed.state === 'empty' ? COLORS.grassDark : bed.wet ? COLORS.soilWet : COLORS.soilTilled) : '#5e8a42';
  roundRect(ctx, x + 2, y + 2, TILE - 4, TILE - 4, 8);
  ctx.fill();

  if (open && bed.state !== 'empty') {
    ctx.strokeStyle = COLORS.furrow;
    ctx.lineWidth = 2;
    for (let i = 1; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 8, y + (TILE / 3) * i);
      ctx.lineTo(x + TILE - 8, y + (TILE / 3) * i);
      ctx.stroke();
    }
  }
  if (!open) {
    ctx.strokeStyle = '#3f6030';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 14, y + TILE - 16);
    ctx.lineTo(x + TILE - 14, y + 16);
    ctx.stroke();
  }
  if (bed.crop) drawCrop(ctx, bed, farm, x, y);

  if (hovered) {
    ctx.strokeStyle = '#fff8e0';
    ctx.lineWidth = 3;
    roundRect(ctx, x + 2, y + 2, TILE - 4, TILE - 4, 8);
    ctx.stroke();
  }
}

/** A crop at its stage: a seed in the soil, a sprout, a leafy plant, then the fruit on it. */
function drawCrop(ctx, bed, farm, x, y) {
  const cx = x + TILE / 2;
  const base = y + TILE - 12;
  const stage = stageOf(farm, bed);
  const crop = bed.crop;
  const tall = [12, 22, 32, 38][stage] ?? 12;

  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.lineTo(cx, base - tall);
  ctx.stroke();

  const leaves = stage + 1;
  for (let i = 0; i < leaves; i += 1) {
    const side = i % 2 ? 1 : -1;
    const ly = base - 8 - i * 8;
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(cx + side * 9, ly, 10, 5.5, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 2) {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx, base - tall - 2, 4 + stage * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 3) {
    ctx.strokeStyle = '#fffbe8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, base - tall - 2, 11, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (bed.wet) {
    ctx.fillStyle = 'rgba(120, 200, 255, 0.5)';
    ctx.beginPath();
    ctx.arc(x + 12, y + 12, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

// --- the farmer -------------------------------------------------------------------------------

/** The farmer, standing on the hovered bed's row with the tool of the selected action raised. */
function drawFarmer(ctx, x, y, swing, tool) {
  const bob = Math.sin(swing * Math.PI) * 6;
  ctx.fillStyle = COLORS.shadow;
  ctx.beginPath();
  ctx.ellipse(x, y + 26, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // legs, body, head
  ctx.fillStyle = '#3f4f7a';
  ctx.fillRect(x - 9, y + 6, 7, 20);
  ctx.fillRect(x + 2, y + 6, 7, 20);
  ctx.fillStyle = '#d9603f';
  roundRect(ctx, x - 13, y - 12, 26, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#f0c39a';
  ctx.beginPath();
  ctx.arc(x, y - 22, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2c15f';
  ctx.beginPath();
  ctx.ellipse(x, y - 28, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 9, y - 34, 18, 8);

  // the arm and its tool, raised and dropped with the swing
  const angle = -0.9 + swing * 1.5;
  ctx.save();
  ctx.translate(x + 12, y - 6);
  ctx.rotate(angle);
  ctx.strokeStyle = '#f0c39a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(16, 0);
  ctx.stroke();
  ctx.fillStyle = '#a9743f';
  ctx.fillRect(16, -2, 22, 4);
  if (tool === 'can') {
    ctx.fillStyle = '#8fb7c9';
    roundRect(ctx, 34, -10, 16, 16, 4);
    ctx.fill();
    ctx.fillRect(46, -8, 8, 4);
  } else {
    ctx.fillStyle = '#c8ced6';
    roundRect(ctx, 34, -9, 14, 14, 3);
    ctx.fill();
  }
  ctx.restore();
}

// --- HUD --------------------------------------------------------------------------------------

function drawHud(ctx, farm, screen) {
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, FIELD.width, HUD.height);
  ctx.fillStyle = '#e6d9bd';
  ctx.fillRect(0, HUD.height - 3, FIELD.width, 3);

  text(ctx, `${farm.coins} c`, 24, 30, { size: 26, weight: 800, color: '#7a5a1e' });
  text(ctx, 'purse', 24, 56, { size: 13, weight: 600, color: '#9c8a67' });

  const hour = hourOfDay(farm);
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  const clock = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  text(ctx, `Day ${farm.day}`, 210, 30, { size: 22, weight: 800 });
  text(ctx, `${seasonName(farm)} · ${clock}`, 210, 56, { size: 14, weight: 600, color: '#7a6a52' });

  // the day bar: how much of today is left
  const bx = 210, by = 68, bw = 200;
  ctx.fillStyle = '#ded0b2';
  roundRect(ctx, bx, by, bw, 8, 4);
  ctx.fill();
  ctx.fillStyle = farm.clock > 0.75 ? '#d9603f' : '#6ea247';
  roundRect(ctx, bx, by, Math.max(6, bw * (1 - farm.clock)), 8, 4);
  ctx.fill();

  text(ctx, 'energy', 440, 26, { size: 13, weight: 700, color: '#7a6a52' });
  ctx.fillStyle = '#ded0b2';
  roundRect(ctx, 440, 40, 150, 14, 7);
  ctx.fill();
  ctx.fillStyle = farm.energy < 20 ? '#d9603f' : '#e0a53a';
  roundRect(ctx, 440, 40, Math.max(4, 150 * (farm.energy / 100)), 14, 7);
  ctx.fill();

  // the seed belt: what is in the hand, then what is in the bag
  const belt = 640;
  CROPS.forEach((crop, i) => {
    const x = belt + i * 92;
    const have = farm.seeds[crop.id] ?? 0;
    const locked = crop.id === 'starfruit' && !farm.unlocked.starfruit;
    const on = i === farm.selected;
    ctx.fillStyle = on ? '#f5e6bd' : '#efe6cf';
    roundRect(ctx, x, 12, 84, 52, 8);
    ctx.fill();
    if (on) {
      ctx.strokeStyle = '#a9822f';
      ctx.lineWidth = 3;
      roundRect(ctx, x, 12, 84, 52, 8);
      ctx.stroke();
    }
    ctx.fillStyle = locked ? '#c9bda4' : crop.fruit;
    ctx.beginPath();
    ctx.arc(x + 20, 34, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = locked ? '#c9bda4' : crop.leaf;
    ctx.beginPath();
    ctx.ellipse(x + 20, 26, 9, 4, -0.4, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${i + 1}`, x + 72, 26, { size: 12, weight: 700, color: '#9c8a67', align: 'center' });
    text(ctx, locked ? 'lock' : `x${have}`, x + 42, 52, { size: 14, weight: 700, color: on ? ink : '#6b5c44', align: 'center' });
  });

  // eggs and the basket's worth
  let basket = farm.eggs * EGG_VALUE;
  for (const crop of CROPS) basket += (farm.harvest[crop.id] ?? 0) * crop.value;
  text(ctx, `eggs ${farm.eggs}`, 24, HUD.height + 24, { size: 15, weight: 700, color: '#fdf7e8' });
  text(ctx, `basket ${basket} c`, 150, HUD.height + 24, { size: 15, weight: 700, color: '#fff6d0' });
  text(ctx, `worth ${netWorth(farm)} c`, FIELD.width - 24, HUD.height + 24, { size: 15, weight: 700, color: '#fff6d0', align: 'right' });

  if (screen === SCREEN_PLAY) {
    farm.log.slice(0, 2).forEach((line, i) => {
      text(ctx, line, FIELD.width - 24, HUD.height + 24 + 22 + i * 20, { size: 13, weight: 600, color: '#f4ecd8', align: 'right' });
    });
  }
}

// --- the market beside the plot ----------------------------------------------------------------

function drawMarket(ctx, farm, hoveredUpgrade) {
  const x = 900, y = 232, w = 340;
  ctx.fillStyle = 'rgba(253, 247, 232, 0.94)';
  roundRect(ctx, x, y, w, 430, 12);
  ctx.fill();
  text(ctx, 'MARKET', x + 20, y + 26, { size: 16, weight: 800, color: '#7a5a1e' });

  UPGRADES.forEach((up, i) => {
    const iy = y + 54 + i * 62;
    const owned = up.id === 'chicken' ? false : (up.id === 'land' ? farm.unlocked.rows >= GRID.rows
      : up.id === 'starfruit' ? farm.unlocked.starfruit : farm.unlocked[up.id] === true);
    const afford = farm.coins >= up.price && !owned;
    const on = hoveredUpgrade === i;
    ctx.fillStyle = owned ? '#e8e0cb' : afford ? (on ? '#f6e7bd' : '#f2ecd8') : '#eae3d2';
    roundRect(ctx, x + 14, iy, w - 28, 52, 8);
    ctx.fill();
    text(ctx, up.name, x + 26, iy + 18, { size: 14, weight: 700, color: owned ? '#9c8a67' : ink });
    text(ctx, up.note, x + 26, iy + 36, { size: 12, weight: 500, color: '#8a7a60' });
    text(ctx, owned ? 'owned' : `${up.price} c`, x + w - 30, iy + 26, {
      size: 15, weight: 800, align: 'right',
      color: owned ? '#9c8a67' : afford ? '#4a7a2a' : '#b04a3a',
    });
  });

  const by = y + 380;
  ctx.fillStyle = '#4a7a2a';
  roundRect(ctx, x + 14, by, w - 28, 38, 8);
  ctx.fill();
  text(ctx, 'Press S: sell basket + eggs', x + w / 2, by + 19, { size: 14, weight: 700, color: '#fdf7e8', align: 'center' });
}

// --- screens ----------------------------------------------------------------------------------

export function drawTitle(ctx, farm) {
  drawFrame(ctx, farm);
  ctx.fillStyle = 'rgba(20, 14, 8, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'SUNUP FARM', FIELD.width / 2, 250, { size: 82, weight: 900, color: '#ffe9b0', align: 'center' });
  text(ctx, 'a small farm that keeps its own clock', FIELD.width / 2, 320, { size: 22, weight: 600, color: '#f4ecd8', align: 'center' });
  text(ctx, 'till · plant · water · harvest · sell before dusk', FIELD.width / 2, 400, { size: 18, weight: 500, color: '#e8dcc0', align: 'center' });
  text(ctx, 'click a bed to work it · 1-5 pick a seed · S sell · Enter to start', FIELD.width / 2, 470, { size: 17, weight: 700, color: '#ffe9b0', align: 'center' });
  text(ctx, 'Press Enter', FIELD.width / 2, 560, { size: 24, weight: 800, color: '#fff8e0', align: 'center' });
}

export function drawDusk(ctx, farm) {
  drawFrame(ctx, farm);
  ctx.fillStyle = 'rgba(20, 14, 8, 0.66)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, `Day ${farm.day} done`, FIELD.width / 2, 220, { size: 54, weight: 900, color: '#ffe9b0', align: 'center' });
  text(ctx, `${seasonName(farm)} · purse ${farm.coins} c · worth ${netWorth(farm)} c`, FIELD.width / 2, 290, {
    size: 24, weight: 700, color: '#f4ecd8', align: 'center',
  });
  const lines = [
    `harvest sold so far  ${farm.sold} c`,
    `seed bought  ${farm.bought} c`,
    farm.unlocked.sprinkler ? 'the sprinkler waters the beds each morning' : 'water what you plant, or it will not grow',
  ];
  lines.forEach((line, i) => text(ctx, line, FIELD.width / 2, 370 + i * 36, { size: 19, weight: 500, color: '#e8dcc0', align: 'center' }));
  text(ctx, 'Enter: sleep, and start the next day', FIELD.width / 2, 540, { size: 21, weight: 800, color: '#fff8e0', align: 'center' });
}

/** The whole farm as it stands, HUD included: what every screen draws under its own panel. */
export function drawFrame(ctx, farm, { hoveredBed = null, hoveredUpgrade = null, farmer = null, swing = 0 } = {}) {
  drawGround(ctx);
  drawBarn(ctx);
  drawCoop(ctx, farm.hens);
  for (const bed of farm.beds) drawBed(ctx, bed, farm, hoveredBed === bed);
  drawMarket(ctx, farm, hoveredUpgrade);
  if (farmer) drawFarmer(ctx, farmer.x, farmer.y, swing, farm.unlocked.can ? 'can' : 'hoe');
  drawHud(ctx, farm, SCREEN_PLAY);
}

export function drawPlay(ctx, farm, opts) {
  drawFrame(ctx, farm, opts);
}

/** Where a bed sits on the canvas, for hit-testing a click. */
export function bedRect(bed) {
  return { x: GRID.x + bed.col * TILE, y: GRID.y + bed.row * TILE, w: TILE, h: TILE };
}

/** Which upgrade row a click lands on, or -1. */
export function upgradeAt(px, py) {
  const x = 900, y = 232;
  if (px < x || px > x + 340) return -1;
  const i = Math.floor((py - (y + 54)) / 62);
  return i >= 0 && i < UPGRADES.length ? i : -1;
}

export const SELL_RECT = { x: 914, y: 232 + 380, w: 312, h: 38 };
