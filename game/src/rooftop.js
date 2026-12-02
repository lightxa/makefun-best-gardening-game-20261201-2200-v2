// Rooftop Roots state: the roof, its plots, the gardener's purse and the
// 28-day season calendar. Pure data plus the day-advance rules; the weather,
// market and creatures modules each own one slice of the advance.

import {
  BARREL_MAX, COMPOST_MAX, CROP_IDS, CROPS, MARKET_WEEKDAYS, SEASON_DAYS,
  SEASON_NAME, WEATHER, WEEKDAYS, ZONES,
} from './config.js';
import { chance, createRng, pick } from './random.js';

export function createRooftop(seed) {
  const rng = createRng(seed);
  const plots = [];
  for (const zone of ZONES) {
    for (const rect of zone.plots) {
      plots.push({
        zone: zone.id, x: rect.x, y: rect.y, w: rect.w, h: rect.h,
        crop: null, growth: 0, moisture: 55, fertilised: false,
      });
    }
  }
  const state = {
    seed,
    rng,
    screen: 'title', // title | play | dayend | seasonend
    day: 1,
    coins: 40,
    seeds: { basil: 2, mint: 1, lettuce: 2, radish: 2, tomato: 1, chilli: 0, strawberry: 0, sunflower: 1 },
    basket: {},
    barrel: 70,
    compost: 1,
    scarecrow: false,
    bees: 2,
    weather: 'sunny',
    weatherTomorrow: 'sunny',
    plots,
    pigeons: [], // { plot, t } — t counts days spent pecking
    orders: [],
    marketStars: 0,
    ordersFilled: 0,
    harvests: 0,
    planted: 0,
    coinsEarned: 0,
    selectedTool: 'can',
    selectedSeed: 'basil',
    message: 'Pick a tool below, then click a plot.',
    dayLog: [],
    paused: false,
    time: 0,
  };
  rollWeather(state);
  state.weather = state.weatherTomorrow;
  rollWeather(state);
  if (isMarketDay(state)) state.orders = makeOrders(state);
  return state;
}

export function weekdayOf(state) {
  return (state.day - 1) % 7;
}

export function weekdayName(state) {
  return WEEKDAYS[weekdayOf(state)];
}

export function weekOf(state) {
  return Math.floor((state.day - 1) / 7) + 1;
}

export function isMarketDay(state) {
  return MARKET_WEEKDAYS.includes(weekdayOf(state));
}

export function seasonLabel(state) {
  return `${SEASON_NAME} · Week ${weekOf(state)} · Day ${state.day}/${SEASON_DAYS}`;
}

export function plotAt(state, x, y) {
  for (const plot of state.plots) {
    if (x >= plot.x && x <= plot.x + plot.w && y >= plot.y && y <= plot.y + plot.h) return plot;
  }
  return null;
}

export function stageOf(plot) {
  if (!plot.crop) return -1;
  if (plot.growth >= 1) return 3;
  return Math.min(2, Math.floor(plot.growth * 3));
}

export function isRipe(plot) {
  return !!plot.crop && plot.growth >= 1;
}

export function beeCount(state) {
  const suns = state.plots.filter((p) => p.crop === 'sunflower').length;
  return Math.min(10, 2 + suns * 2);
}

function rollWeather(state) {
  const roll = state.rng();
  state.weatherTomorrow = roll < 0.45 ? 'sunny' : roll < 0.7 ? 'rainy' : roll < 0.88 ? 'windy' : 'heatwave';
}

export function makeOrders(state) {
  // Three orders for a market day, drawn from crops the roof can grow.
  const pool = [...CROP_IDS];
  const orders = [];
  for (let i = 0; i < 3; i++) {
    const crop = pool.splice(Math.floor(state.rng() * pool.length), 1)[0];
    const qty = 2 + Math.floor(state.rng() * 3);
    orders.push({
      crop, qty,
      reward: Math.round(qty * CROPS[crop].sellPrice * 1.5),
      done: false,
    });
  }
  return orders;
}

/** Advance one day: grow, dry, weather, pigeons, bees, market. Returns the log lines. */
export function endDay(state, weather, market, creatures) {
  const log = [];
  const w = WEATHER[state.weather];

  // Growth and moisture per plot.
  for (const plot of state.plots) {
    plot.moisture = Math.max(0, Math.min(100, plot.moisture - w.dry));
    if (plot.crop) {
      const crop = CROPS[plot.crop];
      const wet = plot.moisture < 20 ? 0 : 0.5 + plot.moisture / 200;
      const beeBoost = crop.flowering ? 1 + 0.05 * state.bees : 1;
      const fert = plot.fertilised ? 1.5 : 1;
      const gain = (1 / crop.growDays) * w.growth * wet * beeBoost * fert;
      plot.growth = Math.min(1, plot.growth + gain);
      if (plot.growth >= 1) log.push(`${crop.name} is ripe.`);
      plot.fertilised = false;
    }
  }
  if (state.weather === 'rainy') {
    state.barrel = Math.min(BARREL_MAX, state.barrel + w.barrel);
    log.push('Rain refilled the barrel.');
  }

  // Pigeons peck, then may leave or new ones arrive.
  creatures.advancePigeons(state, log);

  // Bees follow the sunflowers.
  state.bees = beeCount(state);

  // Market orders expire at the end of a market day.
  if (isMarketDay(state)) {
    const done = state.orders.filter((o) => o.done).length;
    if (done === 3) {
      state.coins += 20;
      state.coinsEarned += 20;
      state.marketStars += 1;
      log.push('Market Star! All 3 orders filled: +20 coins.');
    } else if (done > 0) {
      log.push(`${done} of 3 market orders filled.`);
    }
    state.orders = [];
  }

  // Next day.
  state.day += 1;
  if (state.day > SEASON_DAYS) {
    state.screen = 'seasonend';
    return log;
  }
  state.weather = state.weatherTomorrow;
  rollWeather(state);
  if (isMarketDay(state)) {
    state.orders = makeOrders(state);
    log.push(`Market day! ${weekdayName(state)} orders are in.`);
  }
  log.push(`Day ${state.day}: ${WEATHER[state.weather].name} tomorrow is ${WEATHER[state.weatherTomorrow].name}.`);
  return log;
}

/** Sell a filled market order from the basket. Returns true when sold. */
export function sellOrder(state, order) {
  const have = state.basket[order.crop] || 0;
  if (have < order.qty || order.done) return false;
  state.basket[order.crop] = have - order.qty;
  state.coins += order.reward;
  state.coinsEarned += order.reward;
  state.ordersFilled += 1;
  order.done = true;
  state.message = `Sold ${order.qty} ${CROPS[order.crop].name} for ${order.reward} coins.`;
  return true;
}

export function buySeed(state, cropId) {
  const price = CROPS[cropId].seedPrice;
  if (state.coins < price) {
    state.message = `Not enough coins for ${CROPS[cropId].name} seed (${price}).`;
    return false;
  }
  state.coins -= price;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  state.message = `Bought 1 ${CROPS[cropId].name} seed for ${price} coins.`;
  return true;
}

export function buyCityWater(state) {
  if (state.coins < 10) {
    state.message = 'Not enough coins for city water (10).';
    return false;
  }
  if (state.barrel >= BARREL_MAX) {
    state.message = 'The barrel is already full.';
    return false;
  }
  state.coins -= 10;
  state.barrel = Math.min(BARREL_MAX, state.barrel + 30);
  state.message = 'City water topped the barrel up (+30).';
  return true;
}

export function buyScarecrow(state) {
  if (state.scarecrow) {
    state.message = 'The scarecrow already stands guard.';
    return false;
  }
  if (state.coins < 25) {
    state.message = 'A scarecrow costs 25 coins.';
    return false;
  }
  state.coins -= 25;
  state.scarecrow = true;
  state.message = 'Scarecrow up! Pigeons will think twice.';
  return true;
}
