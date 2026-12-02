// Rooftop Roots: every tuning number, colour and catalogue entry in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** Fixed simulation step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

export const SEASON_DAYS = 28;
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const MARKET_WEEKDAYS = [1, 3, 5]; // Tue, Thu, Sat are market days
export const SEASON_NAME = 'Late Summer on the Roof';

// Dusk palette: teal sky, amber sun, warm wood deck, terracotta pots.
export const PALETTE = {
  skyTop: '#1d4e5f',
  skyMid: '#3f7d8c',
  skyLow: '#e8a35c',
  sunCore: '#ffd98a',
  sunGlow: '#ff9d4d',
  skylineFar: '#2c4a5e',
  skylineNear: '#1f3648',
  windowLit: '#ffd98a',
  deck: '#8a5a33',
  deckDark: '#6e4525',
  deckLine: '#5d3a1e',
  panel: 'rgba(20, 34, 44, 0.88)',
  panelEdge: '#d9a05b',
  ink: '#fdf6e3',
  inkDim: '#c9d6cf',
  coin: '#ffd24d',
  water: '#5ec8e8',
  soilDry: '#7a5230',
  soilWet: '#4a2f1a',
};

export const TOOLS = [
  { id: 'trowel', key: '1', name: 'Trowel', verb: 'Plant', cost: 'seed' },
  { id: 'can', key: '2', name: 'Watering can', verb: 'Water', cost: '5 barrel' },
  { id: 'shears', key: '3', name: 'Shears', verb: 'Harvest', cost: 'free' },
  { id: 'net', key: '4', name: 'Net', verb: 'Shoo pigeon', cost: 'free' },
  { id: 'compost', key: '5', name: 'Compost scoop', verb: 'Fertilise', cost: '1 compost' },
];

// The eight crops. growDays is days from seed to ripe at full moisture.
// price is the seed cost and the base sale value; flowering crops gain from bees.
export const CROPS = {
  basil: {
    name: 'Basil', seedPrice: 3, sellPrice: 6, growDays: 2, waterNeed: 35,
    zones: ['rail'], flowering: false,
    leaf: '#3fae5a', fruit: '#2e8b47', sprout: '#7ed491',
  },
  mint: {
    name: 'Mint', seedPrice: 3, sellPrice: 5, growDays: 2, waterNeed: 40,
    zones: ['rail'], flowering: false,
    leaf: '#2f9e6e', fruit: '#1f7a52', sprout: '#6fd3a5',
  },
  lettuce: {
    name: 'Lettuce', seedPrice: 4, sellPrice: 8, growDays: 3, waterNeed: 45,
    zones: ['boxes'], flowering: false,
    leaf: '#8fce4d', fruit: '#5da32e', sprout: '#b5e584',
  },
  radish: {
    name: 'Radish', seedPrice: 4, sellPrice: 7, growDays: 2, waterNeed: 40,
    zones: ['boxes'], flowering: false,
    leaf: '#4d9e4d', fruit: '#d94f70', sprout: '#8fd694',
  },
  tomato: {
    name: 'Tomato', seedPrice: 6, sellPrice: 18, growDays: 5, waterNeed: 55,
    zones: ['trellis'], flowering: true,
    leaf: '#3d8b3d', fruit: '#e84a33', sprout: '#7cc47c',
  },
  chilli: {
    name: 'Chilli', seedPrice: 6, sellPrice: 15, growDays: 4, waterNeed: 50,
    zones: ['trellis'], flowering: true,
    leaf: '#357a35', fruit: '#c22e2e', sprout: '#6fb56f',
  },
  strawberry: {
    name: 'Strawberry', seedPrice: 7, sellPrice: 16, growDays: 4, waterNeed: 50,
    zones: ['pots'], flowering: true,
    leaf: '#3f9e4d', fruit: '#ef4d6d', sprout: '#86d194',
  },
  sunflower: {
    name: 'Sunflower', seedPrice: 5, sellPrice: 10, growDays: 3, waterNeed: 45,
    zones: ['wall'], flowering: true, attractsBees: true,
    leaf: '#4d8b3d', fruit: '#f2b705', sprout: '#8fce5a',
  },
};

export const CROP_IDS = Object.keys(CROPS);

// The five planter zones. Each plot is a clickable rectangle in logical coords.
export const ZONES = [
  {
    id: 'rail', name: 'Herb Rail', blurb: 'Basil & mint love the rail',
    plots: [
      { x: 196, y: 196, w: 86, h: 54 }, { x: 300, y: 196, w: 86, h: 54 },
      { x: 404, y: 196, w: 86, h: 54 }, { x: 508, y: 196, w: 86, h: 54 },
    ],
  },
  {
    id: 'boxes', name: 'Salad Boxes', blurb: 'Lettuce & radish, quick pay',
    plots: [
      { x: 196, y: 292, w: 86, h: 58 }, { x: 300, y: 292, w: 86, h: 58 },
      { x: 404, y: 292, w: 86, h: 58 }, { x: 508, y: 292, w: 86, h: 58 },
      { x: 612, y: 292, w: 86, h: 58 }, { x: 716, y: 292, w: 86, h: 58 },
    ],
  },
  {
    id: 'trellis', name: 'Tomato Trellis', blurb: 'Slow fruit, big market pay',
    plots: [
      { x: 196, y: 396, w: 92, h: 66 }, { x: 308, y: 396, w: 92, h: 66 },
      { x: 420, y: 396, w: 92, h: 66 }, { x: 532, y: 396, w: 92, h: 66 },
    ],
  },
  {
    id: 'pots', name: 'Berry Pots', blurb: 'Strawberries for market day',
    plots: [
      { x: 196, y: 506, w: 88, h: 62 }, { x: 304, y: 506, w: 88, h: 62 },
      { x: 412, y: 506, w: 88, h: 62 }, { x: 520, y: 506, w: 88, h: 62 },
    ],
  },
  {
    id: 'wall', name: 'Flower Wall', blurb: 'Sunflowers call the bees',
    plots: [
      { x: 1012, y: 196, w: 84, h: 56 }, { x: 1012, y: 272, w: 84, h: 56 },
      { x: 1012, y: 348, w: 84, h: 56 }, { x: 1012, y: 424, w: 84, h: 56 },
    ],
  },
];

export const BARREL_MAX = 100;
export const WATER_PER_PLOT = 5;
export const CITY_WATER_COST = 10;
export const CITY_WATER_AMOUNT = 30;
export const COMPOST_MAX = 5;
export const SCARECROW_COST = 25;
export const MARKET_STAR_BONUS = 20;

export const WEATHER = {
  sunny: { name: 'Sunny', growth: 1.0, dry: 25, barrel: 0 },
  rainy: { name: 'Rainy', growth: 1.2, dry: -30, barrel: 20 },
  windy: { name: 'Windy', growth: 0.9, dry: 30, barrel: 0 },
  heatwave: { name: 'Heatwave', growth: 0.5, dry: 45, barrel: 0 },
};
export const WEATHER_IDS = Object.keys(WEATHER);

// Layout rectangles the HUD and the input handler share.
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 56 },
  leftPanel: { x: 8, y: 64, w: 148, h: 560 },
  rightPanel: { x: 1124, y: 64, w: 148, h: 560 },
  bottomBar: { x: 0, y: 648, w: 1280, h: 72 },
  barrel: { x: 648, y: 500, w: 120, h: 110 },
  compostBin: { x: 790, y: 520, w: 96, h: 90 },
  beehive: { x: 1012, y: 122, w: 84, h: 52 },
  scarecrow: { x: 660, y: 200, w: 60, h: 120 },
};
