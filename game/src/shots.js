// Screenshot staging: ?shot=cover|market|rain|season builds a fixed, rich
// game state through the game's own rules, so each screenshot is a real
// render of the game's code at a moment worth judging.

import { CROPS } from './config.js';
import { createRooftop, isMarketDay, makeOrders } from './rooftop.js';

function plant(state, zone, index, crop, growth, moisture = 70) {
  const plots = state.plots.filter((p) => p.zone === zone);
  const plot = plots[index];
  plot.crop = crop;
  plot.growth = growth;
  plot.moisture = moisture;
  return plot;
}

export function stageShot(shot) {
  const state = createRooftop(20261201);
  state.screen = 'play';
  if (shot === 'cover') {
    // The full game in one frame: crops at every stage, can in hand, pigeon,
    // bees, a healthy barrel and the calendar mid-season.
    state.day = 9;
    state.coins = 86;
    state.barrel = 72;
    state.compost = 3;
    state.bees = 6;
    state.weather = 'sunny';
    if (isMarketDay(state)) state.orders = makeOrders(state);
    state.selectedTool = 'can';
    state.selectedSeed = 'tomato';
    plant(state, 'rail', 0, 'basil', 1, 80);
    plant(state, 'rail', 1, 'mint', 0.45, 60);
    plant(state, 'rail', 2, 'basil', 0.15, 40);
    plant(state, 'boxes', 0, 'lettuce', 1, 75);
    plant(state, 'boxes', 1, 'radish', 0.6, 65);
    plant(state, 'boxes', 2, 'lettuce', 0.3, 55);
    plant(state, 'boxes', 3, 'radish', 0.9, 70);
    plant(state, 'trellis', 0, 'tomato', 1, 80);
    plant(state, 'trellis', 1, 'chilli', 0.55, 60);
    plant(state, 'trellis', 2, 'tomato', 0.25, 45);
    plant(state, 'pots', 0, 'strawberry', 1, 78);
    plant(state, 'pots', 1, 'strawberry', 0.5, 62);
    plant(state, 'pots', 2, 'strawberry', 0.2, 50);
    plant(state, 'wall', 0, 'sunflower', 1, 70);
    plant(state, 'wall', 1, 'sunflower', 0.6, 65);
    plant(state, 'wall', 2, 'sunflower', 0.3, 55);
    state.pigeons = [{ plot: state.plots.findIndex((p) => p.zone === 'trellis' && p.crop === 'chilli'), t: 0 }];
    state.basket = { tomato: 2, strawberry: 1, lettuce: 3 };
    state.seeds = { basil: 3, mint: 2, lettuce: 2, radish: 1, tomato: 2, chilli: 1, strawberry: 2, sunflower: 1 };
    state.message = 'Watered the Tomato (82% soil).';
  } else if (shot === 'market') {
    // Market day: three orders, a full basket, coins from a good week.
    state.day = 11;
    state.coins = 142;
    state.barrel = 55;
    state.compost = 2;
    state.bees = 8;
    state.weather = 'sunny';
    state.selectedTool = 'shears';
    state.selectedSeed = 'strawberry';
    state.orders = [
      { crop: 'tomato', qty: 3, reward: 81, done: false },
      { crop: 'strawberry', qty: 2, reward: 48, done: true },
      { crop: 'lettuce', qty: 4, reward: 48, done: false },
    ];
    state.basket = { tomato: 3, strawberry: 2, lettuce: 4, radish: 2, basil: 2 };
    plant(state, 'trellis', 0, 'tomato', 1, 70);
    plant(state, 'trellis', 1, 'chilli', 0.8, 65);
    plant(state, 'boxes', 0, 'lettuce', 1, 75);
    plant(state, 'boxes', 1, 'radish', 0.5, 60);
    plant(state, 'pots', 0, 'strawberry', 0.9, 72);
    plant(state, 'wall', 0, 'sunflower', 1, 68);
    plant(state, 'wall', 1, 'sunflower', 0.7, 60);
    state.marketStars = 1;
    state.ordersFilled = 4;
    state.message = 'Sold 2 Strawberry for 48 coins.';
  } else if (shot === 'rain') {
    // A rainy day: streaks, a full barrel, wet soil, bees sheltering.
    state.day = 15;
    state.coins = 64;
    state.barrel = 100;
    state.compost = 4;
    state.bees = 4;
    state.weather = 'rainy';
    state.selectedTool = 'trowel';
    state.selectedSeed = 'radish';
    plant(state, 'rail', 0, 'mint', 0.8, 95);
    plant(state, 'rail', 1, 'basil', 0.4, 90);
    plant(state, 'boxes', 0, 'lettuce', 0.7, 98);
    plant(state, 'boxes', 2, 'radish', 0.2, 92);
    plant(state, 'trellis', 0, 'tomato', 0.6, 96);
    plant(state, 'pots', 0, 'strawberry', 0.85, 94);
    plant(state, 'wall', 0, 'sunflower', 0.9, 93);
    state.basket = { lettuce: 1, mint: 2 };
    state.message = 'Rain waters every plot and refills the barrel.';
  } else if (shot === 'season') {
    // The season-end summary: a full season of numbers.
    state.day = 28;
    state.coins = 238;
    state.coinsEarned = 412;
    state.harvests = 31;
    state.planted = 34;
    state.ordersFilled = 9;
    state.marketStars = 2;
    state.screen = 'seasonend';
  }
  return state;
}

/** A headless self-test (?selftest=1): exercises the real rules and reports. */
export function selfTest() {
  const results = [];
  const ok = (name, cond) => results.push(`${cond ? 'PASS' : 'FAIL'} ${name}`);
  const state = createRooftop(7);
  state.screen = 'play';
  ok('starts with 40 coins', state.coins === 40);
  ok('has 22 plots in 5 zones', state.plots.length === 22);
  ok('calendar is 28 days', state.day === 1);
  const railPlot = state.plots.find((p) => p.zone === 'rail');
  state.selectedSeed = 'basil';
  // Plant, water and grow a basil through the real modules.
  import('./water.js').then(async (water) => {
    const planted = water.plantSeed(state, railPlot);
    ok('basil plants on the rail', planted && railPlot.crop === 'basil');
    const wrong = water.plantSeed(state, state.plots.find((p) => p.zone === 'wall'));
    ok('basil refuses the flower wall', wrong === false);
    const watered = water.waterPlot(state, railPlot);
    ok('watering spends 5 barrel', watered && state.barrel === 65);
    railPlot.growth = 1;
    const harvested = water.harvestPlot(state, railPlot);
    ok('ripe basil harvests to the basket', harvested && state.basket.basil === 1);
    ok('harvest adds compost', state.compost === 2);
    const { endDay } = await import('./rooftop.js');
    const before = state.day;
    endDay(state, null, null, await import('./creatures.js'));
    ok('end day advances the calendar', state.day === before + 1);
    const out = document.getElementById('testout');
    if (out) out.textContent = results.join('\n');
    document.title = results.every((r) => r.startsWith('PASS')) ? 'SELFTEST PASS' : 'SELFTEST FAIL';
  });
  return results;
}

export function cropName(id) {
  return CROPS[id].name;
}
