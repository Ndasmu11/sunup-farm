// Boot and the one loop: input is read every frame, the farm advances in fixed 1/60 s steps, and the
// renderer paints what is there. The game moves between three screens: title, play and dusk.
//
// ?seed=N fixes the layout the scenes start from. ?shot=title|play|dusk (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { CROPS, FIELD, GRID } from './config.js';
import { ACTION, createInput } from './input.js';
import {
  buySeed, buyUpgrade, createFarm, isRipe, sellAll, tick, useBed,
} from './farm.js';
import {
  bedRect, drawDusk, drawFrame, drawPlay, drawTitle, SCREEN_DUSK, SCREEN_PLAY, SCREEN_TITLE,
  SELL_RECT, upgradeAt,
} from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

canvas.width = FIELD.width;
canvas.height = FIELD.height;

let farm = createFarm();
let screen = SCREEN_TITLE;
let hoveredBed = null;
let hoveredUpgrade = -1;
let swing = 0;
let swingTimer = 0;

function announce(text) {
  if (status) status.textContent = text;
}

function bedAt(px, py) {
  for (const bed of farm.beds) {
    const r = bedRect(bed);
    if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return bed;
  }
  return null;
}

function act(action, value) {
  if (action === ACTION.START) {
    if (screen === SCREEN_TITLE) { screen = SCREEN_PLAY; announce('day one on the farm'); }
    else if (screen === SCREEN_DUSK) { farm.day -= 1; screen = SCREEN_PLAY; }
    return;
  }
  if (screen !== SCREEN_PLAY) return;
  if (action === ACTION.SEED) farm.selected = value;
  else if (action === ACTION.SELL) announce(`sold ${sellAll(farm)} c`);
  else if (action === ACTION.SLEEP) screen = SCREEN_DUSK;
}

function click(px, py) {
  if (screen === SCREEN_TITLE || screen === SCREEN_DUSK) { act(ACTION.START); return; }
  if (px >= SELL_RECT.x && px <= SELL_RECT.x + SELL_RECT.w && py >= SELL_RECT.y && py <= SELL_RECT.y + SELL_RECT.h) {
    announce(`sold ${sellAll(farm)} c`);
    return;
  }
  const up = upgradeAt(px, py);
  if (up >= 0) {
    const list = [['land', 120], ['can', 180], ['sprinkler', 420], ['chicken', 60], ['starfruit', 150]];
    const [id, price] = list[up];
    announce(buyUpgrade(farm, { id, price, name: id }) ? `bought ${id}` : `cannot buy ${id} (${price} c)`);
    return;
  }
  const bed = bedAt(px, py);
  if (!bed) { announce('nothing there'); return; }
  const what = useBed(farm, bed);
  if (what === 'tilled' || what === 'planted' || what === 'watered' || what === 'harvested') {
    swing = 1;
    swingTimer = 0.28;
  }
  announce(what);
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, farm);
    return;
  }
  if (screen === SCREEN_DUSK) {
    drawDusk(ctx, farm);
    return;
  }
  const opts = { hoveredBed, hoveredUpgrade, swing };
  if (hoveredBed) {
    const r = bedRect(hoveredBed);
    opts.farmer = { x: r.x + r.w / 2, y: r.y + 10 };
  }
  drawPlay(ctx, farm, opts);
}

let last = 0;
let acc = 0;

function frame(now) {
  if (!last) last = now;
  const dt = Math.min(MAX_FRAME, (now - last) / 1000);
  last = now;

  if (screen === SCREEN_PLAY) {
    acc += dt;
    while (acc >= 1 / 60) {
      tick(farm, 1 / 60);
      acc -= 1 / 60;
      if (farm.clock >= 1) { screen = SCREEN_DUSK; farm.clock = 0; break; }
    }
    if (swingTimer > 0) {
      swingTimer -= dt;
      swing = Math.max(0, 1 - swingTimer / 0.28);
      if (swingTimer <= 0) swing = 0;
    }
  }
  draw();
  requestAnimationFrame(frame);
}

createInput(canvas, act, click, (px, py) => {
  hoveredBed = bedAt(px, py);
  hoveredUpgrade = upgradeAt(px, py);
});

function runShot(name) {
  const staged = stageShot(name, seed);
  farm = staged.farm;
  screen = staged.screen === 'title' ? SCREEN_TITLE : staged.screen === 'dusk' ? SCREEN_DUSK : SCREEN_PLAY;
  hoveredBed = staged.hover ?? null;
  if (screen === SCREEN_PLAY && hoveredBed) {
    const r = bedRect(hoveredBed);
    swing = 0.55;
    drawPlay(ctx, farm, { hoveredBed, hoveredUpgrade: -1, swing, farmer: { x: r.x + r.w / 2, y: r.y + 10 } });
  } else {
    draw();
  }
  draw();
  window.__shotReady = true;
}

if (shot) runShot(shot);
else requestAnimationFrame(frame);

export { GRID, CROPS, isRipe, buySeed };
