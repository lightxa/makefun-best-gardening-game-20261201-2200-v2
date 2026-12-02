// Water and compost: the rain barrel budget, watering a plot, and the
// compost bin that turns harvest waste into fertiliser.

import { BARREL_MAX, COMPOST_MAX, CROPS, WATER_PER_PLOT } from './config.js';
import { isRipe } from './rooftop.js';

export function waterPlot(state, plot) {
  if (!plot.crop) {
    state.message = 'Nothing planted here to water.';
    return false;
  }
  if (state.barrel < WATER_PER_PLOT) {
    state.message = 'The barrel is empty. Wait for rain or buy city water.';
    return false;
  }
  state.barrel -= WATER_PER_PLOT;
  plot.moisture = Math.min(100, plot.moisture + 40);
  state.message = `Watered the ${CROPS[plot.crop].name} (${plot.moisture}% soil).`;
  return true;
}

export function plantSeed(state, plot) {
  const cropId = state.selectedSeed;
  if (plot.crop) {
    state.message = 'This plot is already planted.';
    return false;
  }
  const crop = CROPS[cropId];
  if (!crop.zones.includes(plot.zone)) {
    state.message = `${crop.name} does not grow in this zone.`;
    return false;
  }
  if ((state.seeds[cropId] || 0) < 1) {
    state.message = `No ${crop.name} seeds left. Buy one from the seed shelf.`;
    return false;
  }
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.fertilised = false;
  state.planted += 1;
  state.message = `Planted ${crop.name}. Keep it watered!`;
  return true;
}

export function harvestPlot(state, plot) {
  if (!isRipe(plot)) {
    state.message = plot.crop ? 'Not ripe yet. Watch it grow.' : 'Nothing to harvest here.';
    return false;
  }
  const cropId = plot.crop;
  state.basket[cropId] = (state.basket[cropId] || 0) + 1;
  state.harvests += 1;
  state.compost = Math.min(COMPOST_MAX, state.compost + 1);
  plot.crop = null;
  plot.growth = 0;
  plot.fertilised = false;
  state.message = `Harvested ${CROPS[cropId].name}! +1 compost from the trimmings.`;
  return true;
}

export function fertilisePlot(state, plot) {
  if (!plot.crop) {
    state.message = 'Nothing planted here to feed.';
    return false;
  }
  if (plot.fertilised) {
    state.message = 'This plot is already fed.';
    return false;
  }
  if (state.compost < 1) {
    state.message = 'The compost bin is empty. Harvest something first.';
    return false;
  }
  state.compost -= 1;
  plot.fertilised = true;
  state.message = `Fed the ${CROPS[plot.crop].name} compost. It will grow 50% faster.`;
  return true;
}

export function barrelLabel(state) {
  return `Rain barrel ${state.barrel}/${BARREL_MAX}`;
}
