import {ITEMS, I} from './item-definitions.js';

export const TYPE = {
  mine: 1,
  chest: 2,
  belt: 3,
  inserter: 4,
  furnace: 5,
  assembler: 6,
  lab: 7,
  offshorePump: 8,
  pipe: 9,
  boiler: 10,
  generator: 11,
  electricPole: 12,
  undergroundBelt: 14,
  pipeToGround: 15,
  splitter: 16,
  pump: 17,
  rail: 18,
  trainStop: 19,
  railSignal: 20,
  rocketSilo: 21,
  accumulator: 22,
  roboport: 23,
  radar: 24,
  logisticContainer: 25,
  constantCombinator: 26,
  arithmeticCombinator: 27,
  deciderCombinator: 28,
  powerSwitch: 29,
  programmableSpeaker: 30,
  lamp: 31,
  solarPanel: 32,
  reactor: 33,
  heatPipe: 34,
};

export const NAME = {
  burnerDrill: 1,
  woodenChest: 2,
  transportBelt: 3,
  inserter: 4,
  stoneFurnace: 5,
  assemblingMachine1: 6,
  lab: 7,
  offshorePump: 8,
  pipe: 9,
  boiler: 10,
  steamEngine: 11,
  smallElectricPole: 12,
  electricFurnace: 13,
  undergroundBelt: 14,
  pipeToGround: 15,
  electricMiningDrill: 16,
  splitter: 17,
  burnerInserter: 18,
  fastInserter: 19,
  longHandedInserter: 20,
  pumpjack: 21,
  oilRefinery: 22,
  chemicalPlant: 23,
  pump: 24,
  mediumElectricPole: 25,
  bigElectricPole: 26,
  substation: 27,
  ironChest: 28,
  steelChest: 29,
  storageTank: 30,
  steelFurnace: 31,
  assemblingMachine2: 32,
  assemblingMachine3: 33,
  fastTransportBelt: 34,
  fastUndergroundBelt: 35,
  fastSplitter: 36,
  expressTransportBelt: 37,
  expressUndergroundBelt: 38,
  expressSplitter: 39,
  rail: 40,
  trainStop: 41,
  railSignal: 42,
  railChainSignal: 43,
  rocketSilo: 44,
  accumulator: 45,
  roboport: 46,
  radar: 47,
  storageChest: 48,
  passiveProviderChest: 49,
  requesterChest: 50,
  activeProviderChest: 51,
  bufferChest: 52,
  constantCombinator: 53,
  arithmeticCombinator: 54,
  deciderCombinator: 55,
  powerSwitch: 56,
  programmableSpeaker: 57,
  lamp: 58,
  solarPanel: 59,
  centrifuge: 60,
  nuclearReactor: 61,
  heatPipe: 62,
  heatExchanger: 63,
  steamTurbine: 64,
  bulkInserter: 65,
};

/** Never value for next update. 285 years from now. */
export const NEVER = Math.floor(Number.MAX_SAFE_INTEGER / 1000);

/** Maximal width/length of any entity. */
export const MAX_SIZE = 9;

/** Maximal length of inserter arm. */
export const MAX_LOGISTIC_CONNECTION = 2;

/** Maximal length of underground belts and pipes. */
export const MAX_UNDERGROUND_CONNECTION = 10;

/** Longest extra height of any entity. */
export const MAX_HEIGHT = 2;

/** Longest extra length of any shadow. */
export const MAX_SHADOW = 3;

/** Highest tree. */
export const MAX_TREE_SIZE = 8;

/** Maximal wire reach of any pole. */
export const MAX_WIRE_REACH = 7;

/** Maximal reach of electric supply areas. */
export const MAX_ELECTRIC_SUPPLY = 8;

/** Minimal electric satisfaction for an entiry to make progress. */
export const MIN_SATISFACTION = 0.005;

/** Heat value per kJ energy. */
export const HEAT_ENERGY = 0.0002; // Reactor heats 8°C/s.

export const STATE = {
  running: 0,
  missingItem: 1,
  outputFull: 2, // Inserter output does not want anything.
  itemReady: 3, // Inserter or mine ready to drop item (but output entity does not accept it). Assembler output yellow.
  outOfEnergy: 4, // Stopped mid task because there was no energy.
  noEnergy: 5, // Did not start a task because there was no energy.
  working: 6, // Running but no definite task duration or end.
  
  noOutput: 11, // Inserter or mine has no output (after item is ready to drop).
  mineEmpty: 13,
  noRecipe: 14,
  idle: 15, // No work todo for other reason
  rocket: 17,
  noResearch: 18,
};

export const DIRECTION = {
  north: 0,
  east: 1,
  south: 2,
  west: 3,
}

export const DIRECTIONS = [
  {dx: 0, dy: -1},
  {dx: 1, dy: 0},
  {dx: 0, dy: 1},
  {dx: -1, dy: 0},
];

export const COLOR = {
  greenHighlight: "#33EE00",
  greenHighlightBorder: "#44AA00",
  yellowHighlight: "#EEEE00",
  yellowHighlightBorder: "#FFAA00",
  redHighlight: "#AA2222",
  redHighlightBorder: "#FF2222",
  blueHighlight: "#0000AA",
  blueHighlightBorder: "#0000FF",
  wire: "#EEAA22",
  shadow: "#000000",
  powerSupplyArea: "#88AAFF40",
  mineDrillArea: "#AADDFF30",
  ghostShadow:"#C0C0FF",
  ghostMap:"#6040B0",
};

export const NATURAL = {
  character: -1,
  resource: -2,
  tree: -3,
};

export const RESOURCE_NAMES = {
  iron: 1,
  copper: 2,
  coal: 3,
  stone: 4,
  crudeOil: 5,
};

export const RESOURCE_LABELS = {
  [RESOURCE_NAMES.iron]: "Iron ore",
  [RESOURCE_NAMES.copper]: "Copper ore",
  [RESOURCE_NAMES.coal]: "Coal",
  [RESOURCE_NAMES.stone]: "Stone",
  [RESOURCE_NAMES.crudeOil]: "Crude oil",
};

export function resourceSprite(amount) {
  return amount <= 25 ? 0 :
      amount <= 100 ? 1 :
      amount <= 400 ? 2 :
      amount <= 2000 ? 3 :
      amount <= 8000 ? 4 :
      amount <= 40000 ? 5 :
      amount <= 200000 ? 6 : 7;
}

export const MINE_PATTERN = {
  [1]: [{x: 1, y: 1}], // Crude oil.
  [2]: [{x: 1, y: 0}, {x: 0, y: 0}, {x: 1, y: 1}, {x: 0, y: 1}],
  [4]: [{x: 2, y: -1}, {x: 1, y: 2}, {x: 0, y: -1}, {x: -1, y: -1}, {x: 1, y: 1}, {x: 1, y: 0}, {x: -1, y: 2}, {x: 2, y: 1}, {x: -1, y: 0}, {x: 1, y: -1}, {x: 0, y: 2}, {x: -1, y: 1}, {x: 2, y: 2}, {x: 0, y: 0}, {x: 0, y: 1}, {x: 2, y: 0}],
  [5]: [{x: 1, y: 2}, {x: 0, y: 3}, {x: 1, y: -1}, {x: -1, y: 2}, {x: 2, y: 3}, {x: 0, y: 1}, {x: 3, y: 2}, {x: 2, y: 2}, {x: -1, y: 0}, {x: 2, y: 0}, {x: 3, y: 3}, {x: 0, y: -1}, {x: 0, y: 2}, {x: 3, y: -1}, {x: 2, y: 1}, {x: 3, y: 0}, {x: 1, y: 1}, {x: 2, y: -1}, {x: 3, y: 1}, {x: 0, y: 0}, {x: 1, y: 0}, {x: -1, y: -1}, {x: -1, y: 1}, {x: -1, y: 3}, {x: 1, y: 3}],
};

export const MINE_PRODUCTS = {
  [RESOURCE_NAMES.iron]: I.ironOre,
  [RESOURCE_NAMES.copper]: I.copperOre,
  [RESOURCE_NAMES.coal]: I.coal,
  [RESOURCE_NAMES.stone]: I.stone,
};

export const INSERTER_PICKUP_BEND = {
  [DIRECTION.north]: 0,
  [DIRECTION.east]: -0.22 * 0.9,
  [DIRECTION.south]: 0,
  [DIRECTION.west]: 0.22 * 0.9,
};

export const LAB_FILTERS = [
  {item: I.automationScience, amount: 1},
  {item: I.logisticScience, amount: 1},
  {item: I.militaryScience, amount: 1},
  {item: I.chemicalScience, amount: 1},
  {item: I.productionScience, amount: 1},
  {item: I.utilityScience, amount: 1},
  {item: I.spaceScience, amount: 1},
];


export const ENERGY = {
  none: 0,
  burner: 1,
  windUp: 2,
  electric: 3,
  heat: 4,
};

export const FUEL_FILTERS =
    [...ITEMS.entries().filter(([i, {fuelValue}]) => fuelValue)
    .map(([item]) => ({item, amount: 1}))];

export const ROBOT_FILTERS = [
  {item: I.constructionRobot, amount: 1},
  {item: I.logisticRobot, amount: 1},
];

export const SMOKE_TYPE = {
  smoke: 1,
  steam: 2,
  smallSteam: 3,
}


function rectOverlap(x, y, width, height, entity) {
  return x + width > entity.x && x < entity.x + entity.width &&
      y + height > entity.y && y < entity.y + entity.height;
}
function rectOverlap2(entity, other) {
  return entity.x + entity.width > other.x &&
      entity.x < other.x + other.width &&
      entity.y + entity.height > other.y &&
      entity.y < other.y + other.height;
}
