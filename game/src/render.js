// Rooftop Roots renderer: the whole dusk rooftop on one canvas — skyline,
// deck, five planter zones, plants at four growth stages, pigeons, bees,
// rain — and the HUD that shows the seed shelf, harvest basket, market
// orders and the 28-day calendar in every frame.

import {
  BARREL_MAX, COMPOST_MAX, CROP_IDS, CROPS, FIELD, LAYOUT, MARKET_STAR_BONUS,
  PALETTE, SEASON_DAYS, TOOLS, WEEKDAYS, ZONES,
} from './config.js';
import { beePositions } from './creatures.js';
import { basketValue, marketSummary, orderProgress } from './market.js';
import { isMarketDay, isRipe, seasonLabel, stageOf, weekdayName } from './rooftop.js';
import { rainDrops, skyColours, weatherBlurb, weatherName } from './weather.js';

// ---- shared geometry: drawing and hit-testing use the same rects ----
export function toolRect(i) {
  return { x: 16 + i * 160, y: 660, w: 150, h: 48 };
}
export function seedRowRect(i) {
  return { x: 14, y: 96 + i * 36, w: 136, h: 32 };
}
export function buySeedRect(i) {
  return { x: 122, y: 98 + i * 36, w: 24, h: 28 };
}
export function orderRect(i) {
  return { x: 1130, y: 380 + i * 72, w: 136, h: 64 };
}
export function orderSellRect(i) {
  return { x: 1196, y: 412 + i * 72, w: 62, h: 26 };
}
export const END_DAY_RECT = { x: 1030, y: 660, w: 150, h: 48 };
export const MUTE_RECT = { x: 1150, y: 12, w: 44, h: 32 };
export const SELL_BASKET_RECT = { x: 1130, y: 312, w: 136, h: 26 };
export const BUY_WATER_RECT = { x: 14, y: 444, w: 136, h: 26 };
export const SCARECROW_RECT = { x: 14, y: 524, w: 136, h: 26 };
export const CONTINUE_RECT = { x: 540, y: 520, w: 200, h: 48 };
export const RESTART_RECT = { x: 540, y: 540, w: 200, h: 48 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '400') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

/** Shorten a message with an ellipsis so it never runs under the End Day button. */
function fitText(ctx, s, size, maxWidth) {
  ctx.font = `400 ${size}px system-ui, sans-serif`;
  if (ctx.measureText(s).width <= maxWidth) return s;
  let cut = s;
  while (cut.length > 1 && ctx.measureText(cut + '…').width > maxWidth) cut = cut.slice(0, -1);
  return cut + '…';
}

// ---- background: dusk sky, sun, skyline, deck ----
function drawBackground(ctx, state) {
  const sky = skyColours(state);
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, sky.top);
  g.addColorStop(0.55, sky.mid);
  g.addColorStop(1, sky.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);

  // Low amber sun over the skyline.
  const sunX = 950, sunY = 108;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 90);
  glow.addColorStop(0, 'rgba(255, 217, 138, 0.9)');
  glow.addColorStop(1, 'rgba(255, 157, 77, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 90, sunY - 90, 180, 180);
  ctx.fillStyle = PALETTE.sunCore;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();

  drawSkyline(ctx, 0.45, PALETTE.skylineFar, 96, 176);
  drawSkyline(ctx, 0.8, PALETTE.skylineNear, 118, 186);

  // Rooftop deck.
  ctx.fillStyle = PALETTE.deck;
  ctx.fillRect(164, 186, 952, 454);
  ctx.fillStyle = PALETTE.deckDark;
  for (let y = 210; y < 640; y += 34) ctx.fillRect(164, y, 952, 3);
  ctx.strokeStyle = PALETTE.deckLine;
  ctx.lineWidth = 2;
  ctx.strokeRect(164, 186, 952, 454);
  // Parapet edge at the top of the deck.
  ctx.fillStyle = '#a06a3c';
  ctx.fillRect(164, 178, 952, 10);
}

function drawSkyline(ctx, seed, color, baseY, topY) {
  ctx.fillStyle = color;
  let x = 164;
  let a = seed * 1000;
  const rnd = () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
  while (x < 1116) {
    const w = 34 + rnd() * 56;
    const h = 30 + rnd() * (baseY - topY);
    ctx.fillRect(x, baseY - h, w, h);
    if (rnd() < 0.4) ctx.fillRect(x + w * 0.3, baseY - h - 12, w * 0.25, 12);
    // Lit windows.
    ctx.fillStyle = PALETTE.windowLit;
    for (let wy = baseY - h + 10; wy < baseY - 8; wy += 16) {
      for (let wx = x + 6; wx < x + w - 8; wx += 14) {
        if (rnd() < 0.35) ctx.fillRect(wx, wy, 6, 8);
      }
    }
    ctx.fillStyle = color;
    x += w + 4;
  }
}

// ---- plants: one recognisable silhouette per crop per stage ----
export function drawPlant(ctx, cropId, stage, cx, cy, size) {
  const crop = CROPS[cropId];
  const s = size / 36;
  ctx.save();
  ctx.translate(cx, cy);
  if (stage === 0) {
    // Sprout: two small leaves.
    ctx.fillStyle = crop.sprout;
    ctx.beginPath();
    ctx.ellipse(-5 * s, -2 * s, 7 * s, 3.5 * s, -0.5, 0, Math.PI * 2);
    ctx.ellipse(5 * s, -2 * s, 7 * s, 3.5 * s, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 1) {
    // Seedling: stem and leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -16 * s);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const [lx, ly, r] of [[-8, -8, -0.6], [8, -12, 0.6], [0, -18, 0]]) {
      ctx.beginPath();
      ctx.ellipse(lx * s, ly * s, 7 * s, 3.5 * s, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Bush, then fruiting.
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(-8 * s, -6 * s, 10 * s, 0, Math.PI * 2);
    ctx.arc(8 * s, -8 * s, 11 * s, 0, Math.PI * 2);
    ctx.arc(0, -14 * s, 12 * s, 0, Math.PI * 2);
    ctx.fill();
    if (cropId === 'sunflower' && stage >= 2) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(0, -20 * s, 11 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a4a12';
      ctx.beginPath();
      ctx.arc(0, -20 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (stage === 3) {
      ctx.fillStyle = crop.fruit;
      const fruits = cropId === 'lettuce' ? [[0, -10, 13]] : cropId === 'radish' ? [[-6, 2, 6], [7, 0, 6]] : [[-9, -8, 6], [8, -12, 6], [0, -2, 6]];
      for (const [fx, fy, fr] of fruits) {
        ctx.beginPath();
        ctx.arc(fx * s, fy * s, fr * s, 0, Math.PI * 2);
        ctx.fill();
      }
      if (cropId === 'chilli') {
        ctx.fillStyle = crop.fruit;
        for (const [fx, fy] of [[-10, -4], [9, -6]]) {
          ctx.beginPath();
          ctx.ellipse(fx * s, fy * s, 3 * s, 8 * s, 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (crop.flowering && cropId !== 'sunflower') {
        ctx.fillStyle = '#fff';
        for (const [fx, fy] of [[-12, -16], [12, -18]]) {
          ctx.beginPath();
          ctx.arc(fx * s, fy * s, 3 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (crop.flowering) {
      ctx.fillStyle = '#ffd6e8';
      ctx.beginPath();
      ctx.arc(-10 * s, -14 * s, 3 * s, 0, Math.PI * 2);
      ctx.arc(10 * s, -16 * s, 3 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---- zones, plots, roof furniture ----
function drawZones(ctx, state) {
  for (const zone of ZONES) {
    const label = zone.plots[0];
    text(ctx, zone.name.toUpperCase(), label.x, label.y - 8, 11, PALETTE.ink, 'left', '700');
    for (const plot of state.plots.filter((p) => p.zone === zone.id)) {
      drawPlot(ctx, state, plot);
    }
  }
  // Trellis poles behind the tomato plots.
  ctx.strokeStyle = '#5d3a1e';
  ctx.lineWidth = 3;
  for (const x of [196, 292, 388, 484, 580, 624]) {
    ctx.beginPath();
    ctx.moveTo(x, 396);
    ctx.lineTo(x, 462);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(196, 400);
  ctx.lineTo(624, 400);
  ctx.stroke();
}

function drawPlot(ctx, state, plot) {
  const wet = plot.moisture > 45;
  ctx.fillStyle = wet ? PALETTE.soilWet : PALETTE.soilDry;
  roundRect(ctx, plot.x, plot.y, plot.w, plot.h, 8);
  ctx.fill();
  ctx.strokeStyle = isRipe(plot) ? '#ffd24d' : 'rgba(20, 34, 44, 0.55)';
  ctx.lineWidth = isRipe(plot) ? 3 : 1.5;
  ctx.stroke();
  if (plot.fertilised) {
    ctx.fillStyle = '#e8c07a';
    ctx.beginPath();
    ctx.arc(plot.x + plot.w - 10, plot.y + 10, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plot.crop) {
    drawPlant(ctx, plot.crop, stageOf(plot), plot.x + plot.w / 2, plot.y + plot.h - 6, Math.min(plot.w, plot.h) * 0.9);
    if (isRipe(plot)) {
      text(ctx, 'RIPE', plot.x + plot.w / 2, plot.y + 14, 10, '#ffd24d', 'center', '700');
    }
  } else {
    ctx.fillStyle = 'rgba(253, 246, 227, 0.4)';
    ctx.beginPath();
    ctx.arc(plot.x + plot.w / 2, plot.y + plot.h / 2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(plot.x + plot.w / 2 - 14, plot.y + plot.h / 2, 2, 0, Math.PI * 2);
    ctx.arc(plot.x + plot.w / 2 + 14, plot.y + plot.h / 2, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Moisture bar under the plot.
  ctx.fillStyle = 'rgba(20, 34, 44, 0.5)';
  ctx.fillRect(plot.x, plot.y + plot.h + 3, plot.w, 4);
  ctx.fillStyle = plot.moisture < 20 ? '#e84a33' : PALETTE.water;
  ctx.fillRect(plot.x, plot.y + plot.h + 3, plot.w * (plot.moisture / 100), 4);
}

function drawRoofFurniture(ctx, state) {
  // Rain barrel.
  const b = LAYOUT.barrel;
  ctx.fillStyle = '#3f6d8e';
  roundRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.water;
  const fillH = (b.h - 16) * (state.barrel / BARREL_MAX);
  ctx.fillRect(b.x + 8, b.y + b.h - 8 - fillH, b.w - 16, fillH);
  ctx.strokeStyle = '#274b5e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(b.x, b.y + 30);
  ctx.lineTo(b.x + b.w, b.y + 30);
  ctx.moveTo(b.x, b.y + b.h - 30);
  ctx.lineTo(b.x + b.w, b.y + b.h - 30);
  ctx.stroke();
  text(ctx, `BARREL ${state.barrel}%`, b.x + b.w / 2, b.y - 6, 11, PALETTE.ink, 'center', '700');

  // Compost bin.
  const c = LAYOUT.compostBin;
  ctx.fillStyle = '#5d4a2e';
  roundRect(ctx, c.x, c.y, c.w, c.h, 8);
  ctx.fill();
  ctx.fillStyle = '#7a5a35';
  ctx.fillRect(c.x + 6, c.y + 6, c.w - 12, 14);
  text(ctx, `COMPOST ${state.compost}/${COMPOST_MAX}`, c.x + c.w / 2, c.y - 6, 11, PALETTE.ink, 'center', '700');

  // Beehive on the wall.
  const h = LAYOUT.beehive;
  ctx.fillStyle = '#d9a05b';
  roundRect(ctx, h.x, h.y, h.w, h.h, 8);
  ctx.fill();
  ctx.fillStyle = '#b57e35';
  for (let i = 1; i < 4; i++) ctx.fillRect(h.x + 6, h.y + i * 12, h.w - 12, 2);
  text(ctx, `BEES ${state.bees}`, h.x + h.w / 2, h.y - 6, 11, PALETTE.ink, 'center', '700');

  // Scarecrow, once bought.
  if (state.scarecrow) {
    const s = LAYOUT.scarecrow;
    ctx.strokeStyle = '#5d3a1e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(s.x + 30, s.y + 20);
    ctx.lineTo(s.x + 30, s.y + 120);
    ctx.moveTo(s.x + 6, s.y + 44);
    ctx.lineTo(s.x + 54, s.y + 44);
    ctx.stroke();
    ctx.fillStyle = '#e8a35c';
    ctx.beginPath();
    ctx.arc(s.x + 30, s.y + 12, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c22e2e';
    ctx.fillRect(s.x + 8, s.y + 34, 44, 22);
  }
}

function drawCreatures(ctx, state) {
  // Pigeons standing on their plots.
  for (const pigeon of state.pigeons) {
    const plot = state.plots[pigeon.plot];
    if (!plot) continue;
    const x = plot.x + plot.w / 2;
    const y = plot.y + 8;
    ctx.fillStyle = '#8a97a3';
    ctx.beginPath();
    ctx.ellipse(x, y + 8, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 10, y - 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a35c';
    ctx.beginPath();
    ctx.moveTo(x + 15, y - 3);
    ctx.lineTo(x + 21, y);
    ctx.lineTo(x + 15, y + 2);
    ctx.fill();
    text(ctx, '!', x, y - 10, 14, '#ffd24d', 'center', '700');
  }
  // Bees orbiting the flowers.
  for (const bee of beePositions(state, state.time)) {
    ctx.fillStyle = '#f2b705';
    ctx.beginPath();
    ctx.ellipse(bee.x, bee.y, 5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a2a12';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bee.x - 1, bee.y - 3);
    ctx.lineTo(bee.x - 1, bee.y + 3);
    ctx.stroke();
    if (bee.wing) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.beginPath();
      ctx.ellipse(bee.x - 2, bee.y - 5, 4, 2, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Rain streaks.
  if (state.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(180, 220, 240, 0.55)';
    ctx.lineWidth = 1.5;
    for (const drop of rainDrops(state, 90)) {
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - 4, drop.y + drop.len);
      ctx.stroke();
    }
  }
}

// ---- HUD: calendar, seed shelf, basket, market, tools ----
function drawTopBar(ctx, state) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, 1280, 56);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 56, 1280, 2);
  text(ctx, 'ROOFTOP ROOTS', 16, 36, 22, PALETTE.ink, 'left', '800');
  text(ctx, '5 planters · 8 crops · bees & market', 16, 50, 10, PALETTE.inkDim);

  // 28-day season calendar.
  const x0 = 360;
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const x = x0 + (d - 1) * 14;
    const past = d < state.day;
    const today = d === state.day;
    const market = [1, 3, 5].includes((d - 1) % 7);
    ctx.fillStyle = today ? '#ffd24d' : past ? '#3f7d5a' : 'rgba(253, 246, 227, 0.18)';
    ctx.fillRect(x, 14, 12, 28);
    if (market) {
      ctx.fillStyle = '#ff9d4d';
      ctx.beginPath();
      ctx.arc(x + 6, 20, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (today) {
      ctx.strokeStyle = '#1d4e5f';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, 14, 12, 28);
    }
  }
  text(ctx, seasonLabel(state), 360, 52, 10, PALETTE.inkDim);

  text(ctx, `${weekdayName(state)} · ${weatherName(state)}`, 780, 24, 14, PALETTE.ink, 'left', '700');
  text(ctx, weatherBlurb(state), 780, 42, 10, PALETTE.inkDim);
  text(ctx, `🪙 ${state.coins}`, 1010, 36, 20, PALETTE.coin, 'left', '800');
  ctx.fillStyle = 'rgba(253, 246, 227, 0.15)';
  roundRect(ctx, MUTE_RECT.x, MUTE_RECT.y, MUTE_RECT.w, MUTE_RECT.h, 6);
  ctx.fill();
  text(ctx, '♪', MUTE_RECT.x + 22, MUTE_RECT.y + 22, 16, PALETTE.ink, 'center');
}

function drawLeftPanel(ctx, state) {
  const p = LAYOUT.leftPanel;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, p.x, p.y, p.w, p.h, 10);
  ctx.fill();
  text(ctx, 'SEED SHELF', 16, 86, 12, PALETTE.ink, 'left', '700');
  text(ctx, 'click: pick · +: buy', 16, 100, 9, PALETTE.inkDim);
  CROP_IDS.forEach((id, i) => {
    const r = seedRowRect(i);
    const crop = CROPS[id];
    const selected = state.selectedSeed === id;
    ctx.fillStyle = selected ? 'rgba(255, 210, 77, 0.25)' : 'rgba(253, 246, 227, 0.06)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(r.x + 12, r.y + 16, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, r.x + 24, r.y + 20, 11, PALETTE.ink, 'left', selected ? '700' : '400');
    text(ctx, `×${state.seeds[id] || 0}`, r.x + 104, r.y + 20, 11, PALETTE.inkDim, 'right');
    const b = buySeedRect(i);
    ctx.fillStyle = 'rgba(255, 210, 77, 0.35)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 4);
    ctx.fill();
    text(ctx, `+${crop.seedPrice}`, b.x + 12, b.y + 19, 10, PALETTE.coin, 'center', '700');
  });
  text(ctx, `BARREL ${state.barrel}%`, 16, 408, 11, PALETTE.ink, 'left', '700');
  ctx.fillStyle = 'rgba(253, 246, 227, 0.15)';
  ctx.fillRect(16, 416, 132, 10);
  ctx.fillStyle = PALETTE.water;
  ctx.fillRect(16, 416, 132 * (state.barrel / BARREL_MAX), 10);
  ctx.fillStyle = 'rgba(255, 210, 77, 0.35)';
  roundRect(ctx, BUY_WATER_RECT.x, BUY_WATER_RECT.y, BUY_WATER_RECT.w, BUY_WATER_RECT.h, 6);
  ctx.fill();
  text(ctx, 'City water 10c +30', 82, 462, 11, PALETTE.coin, 'center', '700');
  text(ctx, `COMPOST ${state.compost}/${COMPOST_MAX}`, 16, 492, 11, PALETTE.ink, 'left', '700');
  for (let i = 0; i < COMPOST_MAX; i++) {
    ctx.fillStyle = i < state.compost ? '#8fce4d' : 'rgba(253, 246, 227, 0.15)';
    ctx.beginPath();
    ctx.arc(22 + i * 24, 508, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = state.scarecrow ? 'rgba(143, 206, 77, 0.3)' : 'rgba(255, 210, 77, 0.35)';
  roundRect(ctx, SCARECROW_RECT.x, SCARECROW_RECT.y, SCARECROW_RECT.w, SCARECROW_RECT.h, 6);
  ctx.fill();
  text(ctx, state.scarecrow ? 'Scarecrow up ✓' : 'Scarecrow 25c', 82, 542, 11, PALETTE.ink, 'center', '700');
  text(ctx, 'Keys 1-5 tools', 16, 572, 10, PALETTE.inkDim);
  text(ctx, 'Space: end day', 16, 588, 10, PALETTE.inkDim);
}

function drawRightPanel(ctx, state) {
  const p = LAYOUT.rightPanel;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, p.x, p.y, p.w, p.h, 10);
  ctx.fill();
  text(ctx, 'HARVEST BASKET', 1132, 86, 12, PALETTE.ink, 'left', '700');
  const held = CROP_IDS.filter((id) => (state.basket[id] || 0) > 0);
  if (held.length === 0) {
    text(ctx, 'Empty. Harvest ripe', 1132, 112, 11, PALETTE.inkDim);
    text(ctx, 'crops with shears.', 1132, 128, 11, PALETTE.inkDim);
  } else {
    held.forEach((id, i) => {
      const y = 112 + i * 26;
      ctx.fillStyle = CROPS[id].fruit;
      ctx.beginPath();
      ctx.arc(1142, y - 4, 6, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, `${CROPS[id].name} ×${state.basket[id]}`, 1154, y, 12, PALETTE.ink);
    });
  }
  ctx.fillStyle = 'rgba(255, 210, 77, 0.35)';
  roundRect(ctx, SELL_BASKET_RECT.x, SELL_BASKET_RECT.y, SELL_BASKET_RECT.w, SELL_BASKET_RECT.h, 6);
  ctx.fill();
  text(ctx, `Sell basket (${basketValue(state)}c)`, 1198, 330, 11, PALETTE.coin, 'center', '700');

  text(ctx, isMarketDay(state) ? 'MARKET TODAY' : 'MARKET', 1132, 366, 12, PALETTE.ink, 'left', '700');
  text(ctx, marketSummary(state), 1132, 380, 9, PALETTE.inkDim);
  if (state.orders.length > 0) {
    state.orders.forEach((order, i) => {
      const r = orderRect(i);
      ctx.fillStyle = order.done ? 'rgba(143, 206, 77, 0.2)' : 'rgba(253, 246, 227, 0.06)';
      roundRect(ctx, r.x, r.y, r.w, r.h, 6);
      ctx.fill();
      const prog = orderProgress(state, order);
      text(ctx, CROPS[order.crop].name, r.x + 8, r.y + 18, 12, PALETTE.ink, 'left', '700');
      text(ctx, `${prog.have}/${prog.need} · ${order.reward}c`, r.x + 8, r.y + 36, 11, PALETTE.inkDim);
      if (order.done) {
        text(ctx, 'SOLD ✓', r.x + 8, r.y + 54, 11, '#8fce4d', 'left', '700');
      } else {
        const s = orderSellRect(i);
        ctx.fillStyle = prog.ready ? 'rgba(143, 206, 77, 0.5)' : 'rgba(253, 246, 227, 0.12)';
        roundRect(ctx, s.x, s.y, s.w, s.h, 5);
        ctx.fill();
        text(ctx, 'Sell', s.x + 31, s.y + 18, 11, prog.ready ? '#eaffea' : PALETTE.inkDim, 'center', '700');
      }
    });
  } else {
    text(ctx, 'No orders today.', 1132, 400, 11, PALETTE.inkDim);
    text(ctx, 'Orders come Tue,', 1132, 416, 11, PALETTE.inkDim);
    text(ctx, 'Thu and Sat.', 1132, 432, 11, PALETTE.inkDim);
  }
  text(ctx, `★ Market stars: ${state.marketStars}`, 1132, 600, 11, PALETTE.coin, 'left', '700');
}

function drawBottomBar(ctx, state, input) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 648, 1280, 72);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 648, 1280, 2);
  TOOLS.forEach((tool, i) => {
    const r = toolRect(i);
    const selected = state.selectedTool === tool.id;
    ctx.fillStyle = selected ? '#ffd24d' : 'rgba(253, 246, 227, 0.12)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    text(ctx, `${tool.key} ${tool.name}`, r.x + 75, r.y + 20, 13, selected ? '#1d4e5f' : PALETTE.ink, 'center', '700');
    text(ctx, `${tool.verb} · ${tool.cost}`, r.x + 75, r.y + 38, 10, selected ? '#1d4e5f' : PALETTE.inkDim, 'center');
  });
  text(ctx, fitText(ctx, state.message, 12, 200), 820, 676, 12, PALETTE.ink, 'left');
  text(ctx, `Seed: ${CROPS[state.selectedSeed].name} ×${state.seeds[state.selectedSeed] || 0}`, 820, 696, 11, PALETTE.inkDim);
  ctx.fillStyle = '#8fce4d';
  roundRect(ctx, END_DAY_RECT.x, END_DAY_RECT.y, END_DAY_RECT.w, END_DAY_RECT.h, 8);
  ctx.fill();
  text(ctx, 'End Day ⏾', END_DAY_RECT.x + 75, END_DAY_RECT.y + 31, 15, '#12351f', 'center', '800');

  // The tool in hand follows the mouse: a watering can when the can is picked.
  if (input.mouse.inside && state.screen === 'play') {
    drawToolCursor(ctx, state.selectedTool, input.mouse.x, input.mouse.y);
  }
}

function drawToolCursor(ctx, tool, x, y) {
  ctx.save();
  ctx.translate(x + 14, y - 6);
  ctx.strokeStyle = '#1d4e5f';
  ctx.lineWidth = 2;
  if (tool === 'can') {
    ctx.fillStyle = '#5ec8e8';
    roundRect(ctx, -12, -8, 24, 16, 4);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(-22, -10);
    ctx.stroke();
    ctx.fillStyle = PALETTE.water;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-24 - i * 2, -8 + i * 6, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tool === 'trowel') {
    ctx.fillStyle = '#c9d6cf';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(10, 2);
    ctx.lineTo(-10, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(-3, 2, 6, 10);
  } else if (tool === 'shears') {
    ctx.strokeStyle = '#c9d6cf';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, 10);
    ctx.lineTo(8, -8);
    ctx.moveTo(10, 10);
    ctx.lineTo(-8, -8);
    ctx.stroke();
  } else if (tool === 'net') {
    ctx.strokeStyle = '#c9d6cf';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -4, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 7);
    ctx.lineTo(0, 14);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#7a5a35';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8fce4d';
    ctx.beginPath();
    ctx.arc(-3, -3, 3, 0, Math.PI * 2);
    ctx.arc(4, -2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---- screens ----
function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(20, 34, 44, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 290, 110, 700, 480, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'ROOFTOP ROOTS', 640, 180, 44, PALETTE.ink, 'center', '800');
  text(ctx, '5 planters · 8 crops · rain barrels · bees · 3 market days', 640, 214, 16, PALETTE.coin, 'center', '700');
  const lines = [
    'You inherited a rooftop above the city. Turn it into the best garden on the block.',
    '',
    'PLANT with the trowel — each crop only grows in its own zone.',
    'WATER from the rain barrel — rain refills it free, sun dries the soil.',
    'FEED with compost from harvest trimmings. Sunflowers call the bees,',
    'and bees make tomatoes, chillies and strawberries grow faster.',
    'SHOO pigeons with the net before they peck your seedlings.',
    'SELL on market days (Tue, Thu, Sat): fill all 3 orders for a Market Star.',
    '',
    '28 days. One rooftop. Click to start planting.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 250 + i * 26, 15, line === '' ? PALETTE.ink : PALETTE.ink, 'center'));
  text(ctx, '▶ CLICK TO START', 640, 540, 20, '#ffd24d', 'center', '800');
}

function drawDayEnd(ctx, state) {
  ctx.fillStyle = 'rgba(20, 34, 44, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 340, 120, 600, 380, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, `Day ${state.day - 1} done`, 640, 170, 28, PALETTE.ink, 'center', '800');
  const lines = state.dayLog.length > 0 ? state.dayLog.slice(-8) : ['A quiet day on the roof.'];
  lines.forEach((line, i) => text(ctx, line, 640, 210 + i * 26, 14, PALETTE.inkDim, 'center'));
  text(ctx, `Coins ${state.coins} · Basket ${basketValue(state)}c · Barrel ${state.barrel}%`, 640, 470, 14, PALETTE.coin, 'center', '700');
  ctx.fillStyle = '#8fce4d';
  roundRect(ctx, CONTINUE_RECT.x, CONTINUE_RECT.y, CONTINUE_RECT.w, CONTINUE_RECT.h, 8);
  ctx.fill();
  text(ctx, 'Continue ▶', 640, 551, 16, '#12351f', 'center', '800');
}

function drawSeasonEnd(ctx, state) {
  ctx.fillStyle = 'rgba(20, 34, 44, 0.78)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 340, 100, 600, 420, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'SEASON OVER', 640, 160, 36, PALETTE.ink, 'center', '800');
  text(ctx, 'The rooftop gave everything it had.', 640, 192, 15, PALETTE.inkDim, 'center');
  const score = state.coins + state.ordersFilled * 15 + state.harvests * 2 + state.marketStars * 20;
  const rows = [
    ['Coins in hand', `${state.coins}`],
    ['Coins earned all season', `${state.coinsEarned}`],
    ['Crops harvested', `${state.harvests}`],
    ['Seeds planted', `${state.planted}`],
    ['Market orders filled', `${state.ordersFilled}`],
    ['Market stars', `${state.marketStars}`],
    ['FINAL SCORE', `${score}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 240 + i * 34;
    const last = i === rows.length - 1;
    text(ctx, label, 400, y, last ? 17 : 15, last ? PALETTE.coin : PALETTE.ink, 'left', last ? '800' : '400');
    text(ctx, value, 880, y, last ? 17 : 15, last ? PALETTE.coin : PALETTE.ink, 'right', last ? '800' : '400');
  });
  ctx.fillStyle = '#8fce4d';
  roundRect(ctx, RESTART_RECT.x, RESTART_RECT.y, RESTART_RECT.w, RESTART_RECT.h, 8);
  ctx.fill();
  text(ctx, 'Play again ↻', 640, 571, 16, '#12351f', 'center', '800');
}

// ---- main render + hit regions ----
export function render(ctx, state, input) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawBackground(ctx, state);
  drawZones(ctx, state);
  drawRoofFurniture(ctx, state);
  drawCreatures(ctx, state);
  drawTopBar(ctx, state);
  drawLeftPanel(ctx, state);
  drawRightPanel(ctx, state);
  drawBottomBar(ctx, state, input);
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'dayend') drawDayEnd(ctx, state);
  else if (state.screen === 'seasonend') drawSeasonEnd(ctx, state);
  if (state.paused && state.screen === 'play') {
    text(ctx, 'PAUSED — press P to resume', 640, 360, 24, PALETTE.ink, 'center', '800');
  }
}

export function regions(state) {
  const list = [];
  if (state.screen === 'title') {
    list.push({ x: 0, y: 0, w: 1280, h: 720, action: 'start' });
    return list;
  }
  if (state.screen === 'seasonend') {
    list.push({ ...RESTART_RECT, action: 'restart' });
    return list;
  }
  if (state.screen === 'dayend') {
    list.push({ ...CONTINUE_RECT, action: 'continue' });
    return list;
  }
  list.push({ ...MUTE_RECT, action: 'mute' });
  TOOLS.forEach((tool, i) => list.push({ ...toolRect(i), action: `tool:${tool.id}` }));
  CROP_IDS.forEach((id, i) => {
    list.push({ ...buySeedRect(i), action: `buySeed:${id}` });
    list.push({ ...seedRowRect(i), action: `seed:${id}` });
  });
  list.push({ ...BUY_WATER_RECT, action: 'buyWater' });
  list.push({ ...SCARECROW_RECT, action: 'buyScarecrow' });
  list.push({ ...SELL_BASKET_RECT, action: 'sellBasket' });
  list.push({ ...LAYOUT.barrel, action: 'buyWater' });
  state.orders.forEach((order, i) => {
    if (!order.done) list.push({ ...orderSellRect(i), action: `sellOrder:${i}` });
  });
  list.push({ ...END_DAY_RECT, action: 'endDay' });
  for (const plot of state.plots) list.push({ x: plot.x, y: plot.y, w: plot.w, h: plot.h, action: 'plot', plot });
  return list;
}

export function regionAt(state, x, y) {
  for (const region of regions(state)) {
    if (x >= region.x && x <= region.x + region.w && y >= region.y && y <= region.y + region.h) return region;
  }
  return null;
}
