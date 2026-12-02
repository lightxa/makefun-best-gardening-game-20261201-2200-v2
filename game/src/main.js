// Rooftop Roots: boot, fixed-step loop and the action dispatch. A click
// resolves to a region (tool, seed, plot, button) and the matching rule
// module does the work; the loop only renders and advances time.

import { FIELD, STEP } from './config.js';
import * as audio from './audio.js';
import * as creatures from './creatures.js';
import { createInput } from './input.js';
import * as market from './market.js';
import { regionAt, render } from './render.js';
import { buyCityWater, buyScarecrow, buySeed, createRooftop, endDay, sellOrder } from './rooftop.js';
import { selfTest, stageShot } from './shots.js';
import * as water from './water.js';
import * as weather from './weather.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const input = createInput(canvas);

let state;
if (params.get('shot')) {
  state = stageShot(params.get('shot'));
} else {
  state = createRooftop(Date.now() % 2147483647);
}
if (params.get('selftest')) selfTest();

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale * (window.devicePixelRatio || 1));
  canvas.height = Math.round(FIELD.height * scale * (window.devicePixelRatio || 1));
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function applyTool(plot) {
  const tool = state.selectedTool;
  if (tool === 'trowel') {
    if (water.plantSeed(state, plot)) audio.playPlant();
    else audio.playError();
  } else if (tool === 'can') {
    if (water.waterPlot(state, plot)) audio.playWater();
    else audio.playError();
  } else if (tool === 'shears') {
    if (water.harvestPlot(state, plot)) audio.playHarvest();
    else audio.playError();
  } else if (tool === 'net') {
    if (creatures.shooPigeon(state, plot)) audio.playSquawk();
    else audio.playError();
  } else if (tool === 'compost') {
    if (water.fertilisePlot(state, plot)) audio.playPlant();
    else audio.playError();
  }
}

function doEndDay() {
  if (state.screen !== 'play') return;
  const windNote = weather.windScatters(state);
  const log = endDay(state, weather, market, creatures);
  if (windNote) log.unshift(windNote);
  state.dayLog = log;
  audio.playDayEnd();
  if (state.screen !== 'seasonend') state.screen = 'dayend';
}

function dispatch(action, region) {
  audio.ensureAudio();
  if (action === 'start') {
    state.screen = 'play';
    state.message = 'Pick a tool below, then click a plot.';
    return;
  }
  if (action === 'restart') {
    state = createRooftop(Date.now() % 2147483647);
    state.screen = 'play';
    return;
  }
  if (action === 'continue') {
    state.screen = 'play';
    return;
  }
  if (action === 'mute') {
    const muted = audio.toggleMute();
    state.message = muted ? 'Sound off.' : 'Sound on.';
    return;
  }
  if (action === 'endDay') {
    doEndDay();
    return;
  }
  if (action === 'buyWater') {
    if (buyCityWater(state)) audio.playCoin();
    else audio.playError();
    return;
  }
  if (action === 'buyScarecrow') {
    if (buyScarecrow(state)) audio.playCoin();
    else audio.playError();
    return;
  }
  if (action === 'sellBasket') {
    if (market.sellBasket(state) > 0) audio.playCoin();
    else audio.playError();
    return;
  }
  if (action.startsWith('tool:')) {
    state.selectedTool = action.slice(5);
    state.message = `Tool: ${state.selectedTool}. Click a plot to use it.`;
    return;
  }
  if (action.startsWith('seed:')) {
    state.selectedSeed = action.slice(5);
    state.message = `Seed picked: ${state.selectedSeed}. Plant it with the trowel.`;
    return;
  }
  if (action.startsWith('buySeed:')) {
    if (buySeed(state, action.slice(8))) audio.playCoin();
    else audio.playError();
    return;
  }
  if (action.startsWith('sellOrder:')) {
    const order = state.orders[Number(action.slice(10))];
    if (order && sellOrder(state, order)) audio.playCoin();
    else audio.playError();
    return;
  }
  if (action === 'plot' && region.plot) applyTool(region.plot);
}

function step() {
  state.time += STEP;
  for (const key of input.takeKeys()) {
    if (key === 'pause') {
      state.paused = !state.paused;
    } else if (key === 'endDay') {
      doEndDay();
    } else if (key === 'confirm' && state.screen === 'title') {
      dispatch('start');
    } else if (key.startsWith('tool:')) {
      dispatch(key);
    }
  }
  if (!state.paused) {
    for (const click of input.takeClicks()) {
      const region = regionAt(state, click.x, click.y);
      if (region) dispatch(region.action, region);
    }
  } else {
    input.takeClicks();
  }
  render(ctx, state, input);
}

let last = performance.now();
let acc = 0;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (acc >= STEP) {
    step();
    acc -= STEP;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
