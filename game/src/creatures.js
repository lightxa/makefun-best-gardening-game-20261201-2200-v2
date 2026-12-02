// Creatures: pigeons that peck at the crops, and bees that pollinate the
// flowering ones. Pigeons are shooed with the net; bees arrive with the
// sunflowers and never need managing, only planting for.

import { chance } from './random.js';

export function advancePigeons(state, log) {
  // Each pigeon already on the roof pecks its plot, then may fly off.
  for (const pigeon of [...state.pigeons]) {
    const plot = state.plots[pigeon.plot];
    pigeon.t += 1;
    if (plot && plot.crop) {
      if (plot.growth < 0.25) {
        plot.crop = null;
        plot.growth = 0;
        log.push('A pigeon ate a young seedling!');
      } else {
        plot.growth = Math.max(0, plot.growth - 0.15);
        log.push('A pigeon pecked a crop back.');
      }
    }
    if (chance(state.rng, 0.5)) {
      state.pigeons.splice(state.pigeons.indexOf(pigeon), 1);
    }
  }
  // New arrivals: less likely in wind, rarer still behind a scarecrow.
  let p = 0.35;
  if (state.weather === 'windy') p = 0.12;
  if (state.weather === 'rainy') p = 0.15;
  if (state.scarecrow) p *= 0.3;
  if (chance(state.rng, p)) {
    const planted = state.plots.map((plot, i) => (plot.crop ? i : -1)).filter((i) => i >= 0);
    if (planted.length > 0) {
      const plot = planted[Math.floor(state.rng() * planted.length)];
      state.pigeons.push({ plot, t: 0 });
      log.push('A pigeon landed on the roof.');
    }
  }
}

export function shooPigeon(state, plot) {
  const index = state.pigeons.findIndex((p) => state.plots[p.plot] === plot);
  if (index === -1) {
    state.message = 'No pigeon on this plot. Aim at a grey bird.';
    return false;
  }
  state.pigeons.splice(index, 1);
  state.message = 'Shooed! The pigeon flapped off over the skyline.';
  return true;
}

/** Bee positions for the renderer: they orbit the flowering plots. */
export function beePositions(state, time) {
  const flowers = state.plots.filter((p) => p.crop && ['tomato', 'chilli', 'strawberry', 'sunflower'].includes(p.crop));
  const spots = flowers.length > 0 ? flowers : state.plots.slice(0, 3);
  const positions = [];
  for (let i = 0; i < state.bees; i++) {
    const spot = spots[i % spots.length];
    const a = time * 1.4 + (i * 2.1);
    positions.push({
      x: spot.x + spot.w / 2 + Math.cos(a) * 34,
      y: spot.y + spot.h / 2 - 18 + Math.sin(a * 1.7) * 16,
      wing: Math.sin(time * 22 + i) > 0,
    });
  }
  return positions;
}
