// Weather: the day's sky, what it does to the roof, and the rain streaks
// and drifting seeds the renderer animates. The forecast is rolled in
// rooftop.js; this module owns the look and the feel of each condition.

import { WEATHER } from './config.js';
import { chance } from './random.js';

export function weatherName(state) {
  return WEATHER[state.weather].name;
}

export function weatherBlurb(state) {
  switch (state.weather) {
    case 'rainy': return 'Rain waters every plot and refills the barrel.';
    case 'heatwave': return 'Heatwave! Soil dries fast, growth halves.';
    case 'windy': return 'Windy: pigeons stay away, soil dries a little.';
    default: return 'Sunny: steady growth, steady drying.';
  }
}

/** Sky colours shift with the weather so the whole roof reads the day at a glance. */
export function skyColours(state) {
  switch (state.weather) {
    case 'rainy': return { top: '#274b5e', mid: '#4a6d7d', low: '#8fa3a8' };
    case 'heatwave': return { top: '#7a4a2e', mid: '#c07a3e', low: '#f2b25c' };
    case 'windy': return { top: '#2a5a6b', mid: '#5d8a96', low: '#e8c07a' };
    default: return { top: '#1d4e5f', mid: '#3f7d8c', low: '#e8a35c' };
  }
}

/** Rain streaks for the renderer: deterministic from the state's seed and time. */
export function rainDrops(state, count) {
  const drops = [];
  const rngState = state.seed * 7919 + state.day * 131;
  let a = rngState >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    const x = next() * 1280;
    const y = ((next() * 720 + state.time * 420) % 720);
    drops.push({ x, y, len: 14 + next() * 10 });
  }
  return drops;
}

/** Wind can scatter a loose seed: a small, visible risk on windy days. */
export function windScatters(state) {
  if (state.weather !== 'windy') return null;
  const sprouts = state.plots.filter((p) => p.crop && p.growth < 0.25);
  if (sprouts.length === 0) return null;
  if (!chance(state.rng, 0.25)) return null;
  const plot = sprouts[Math.floor(state.rng() * sprouts.length)];
  plot.crop = null;
  plot.growth = 0;
  return 'The wind scattered a young seedling.';
}
