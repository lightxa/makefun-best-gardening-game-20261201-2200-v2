// Market days: three orders every Tue, Thu and Sat, paid from the harvest
// basket, with a Market Star bonus for filling all three before dusk.

import { CROPS, MARKET_STAR_BONUS } from './config.js';
import { isMarketDay } from './rooftop.js';

export function ordersOpen(state) {
  return isMarketDay(state) && state.orders.length > 0;
}

export function orderProgress(state, order) {
  const have = state.basket[order.crop] || 0;
  return { have, need: order.qty, ready: have >= order.qty && !order.done };
}

export function marketSummary(state) {
  if (!isMarketDay(state)) return 'Next market: ' + nextMarketName(state);
  const done = state.orders.filter((o) => o.done).length;
  return `Market day! ${done}/3 orders filled` + (done === 3 ? ` · Star +${MARKET_STAR_BONUS}` : '');
}

function nextMarketName(state) {
  const names = ['Tue', 'Thu', 'Sat'];
  const today = (state.day - 1) % 7;
  for (const m of [1, 3, 5]) {
    if (m > today) return names[[1, 3, 5].indexOf(m)];
  }
  return 'Tue';
}

/** Coins the basket would fetch at stall prices, without an order. */
export function basketValue(state) {
  let total = 0;
  for (const [crop, n] of Object.entries(state.basket)) total += n * CROPS[crop].sellPrice;
  return total;
}

export function sellBasket(state) {
  const value = basketValue(state);
  if (value <= 0) {
    state.message = 'The basket is empty. Harvest something ripe first.';
    return 0;
  }
  state.basket = {};
  state.coins += value;
  state.coinsEarned += value;
  state.message = `Sold the basket at stall prices for ${value} coins.`;
  return value;
}
