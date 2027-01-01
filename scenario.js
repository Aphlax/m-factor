import {I} from './item-definitions.js';
import {PROTO_TO_RECIPE} from './recipe-definitions.js';
import {STATE, DIRECTION, NAME, RESOURCE_NAMES} from './entity-properties.js';
import {S as SNAME} from './sprite-pool.js';
import {TECHNOLOGIES} from './technology-definitions.js';

const {north, east, south, west} = DIRECTION;
const {north: N, east: E, south: S, west: W} = DIRECTION;

export function scenario(gameMap, time) {
  return productionTest(gameMap, time);
  return inserterTest(gameMap, time);
}

function productionTest(gameMap, time) {
  const e = (name, x, y, direction, data) => gameMap.createEntity({name, x, y, direction, data}, time);
  const l = (x, y, d, l) => createLane(gameMap, x, y, d, l, time);
  const p = (x, y, d, l) => createPipe(gameMap, x, y, d, l, time);
  const el = (x, y, d, l, s) => createPoles(gameMap, x, y, d, l, s, time);
  
  for (let i = 0; i < 5; i++) {
    e(NAME.electricMiningDrill, -6 + 3 * i, 0, 2);
    e(NAME.electricMiningDrill, -40 + 3 * i, -23, 2);
  }
  l(7, 3, 3, 18);
  l(-11, 3, 2, 8);
  l(-11, 11, 3, 1);
  el(7, -1, 3, 4);
  
  l(-39, -20, 1, 18);
  l(-21, -20, 2, 1);
  e(NAME.undergroundBelt, -21, -19, 2, {});
  e(NAME.undergroundBelt, -21, -16, 2, {undergroundUp: true});
  l(-21, -15, 2, 26);
  l(-21, 11, 1, 1);
  el(-37, -19, 1, 4);
  
  for (let i = 0; i < 8; i++) {
    e(NAME.burnerDrill, -80, 34 + 2 * i, 1)
        .energyStored = 150;
    e(NAME.burnerDrill, -77, 34 + 2 * i, 3)
        .energyStored = 150;
  }
  l(-78, 49, 0, 66);
  l(-78, -17, 1, 63);
  const lane = l(-15, -17, 2, 27);
  lane.minusFlow = new Array(140).fill([0, I.coal]).flat();
  lane.minusFlow[0] = 7;
  lane.plusFlow = new Array(135).fill([0, I.coal]).flat();
  lane.plusFlow[0] = 7;
  
  e(NAME.splitter, -16, 10, 2);
  
  l(-16, 11, 3, 4);
  l(-20, 11, 2, 16);
  l(-15, 11, 1, 3);
  l(-12, 11, 2, 16);
  
  for (let i = 0; i < 8; i++) {
    e(NAME.stoneFurnace, -23, 12 + 2 * i, 0);
    e(NAME.inserter, -21, 12 + 2 * i, 3);
    e(NAME.inserter, -24, 12 + 2 * i, 3);
    e(NAME.stoneFurnace, -10, 12 + 2 * i, 0);
    e(NAME.inserter, -11, 12 + 2 * i, 1);
    e(NAME.inserter, -8, 12 + 2 * i, 1);
  }
  
  // iron.
  l(-7, 12, S, 29).minusFlow
      .push(10, I.ironPlate,
        ...Array(20).fill([0, I.ironPlate]).flat());
  e(NAME.splitter, -7, 41, S);
  l(-6, 42, E, 1);
  l(-5, 42, S, 2);
  e(NAME.inserter, -4, 42, 1);
  e(NAME.inserter, -4, 43, 1);
  e(NAME.undergroundBelt, -7, 42, S, {});
  e(NAME.undergroundBelt, -7, 47, S, {undergroundUp: true});
  let chest = e(NAME.woodenChest, -9, 28, 0);
  chest.inputInventory.insert(I.ironPlate, 40);
  chest.inputInventory.bar = 12;
  gameMap.world.character.addChest(chest);
  e(NAME.inserter, -8, 28, W);
  el(-8, 29);
  l(2, 39, E, 21);
  
  // steel.
  e(NAME.electricFurnace, -5, 23, 0);
  e(NAME.inserter, -6, 24, E);
  e(NAME.inserter, -5, 26, S);
  chest = e(NAME.woodenChest, -5, 27, 0);
  chest.inputInventory.insert(I.steelPlate, 10);
  chest.inputInventory.bar = 15;
  gameMap.world.character.addChest(chest);
  
  // copper.
  l(-25, 12, S, 18);
  chest = e(NAME.woodenChest, -23, 28, 0);
  chest.inputInventory.insert(I.copperPlate, 40);
  chest.inputInventory.bar = 12;
  gameMap.world.character.addChest(chest);
  e(NAME.inserter, -24, 28, E);
  el(-23, 29);
  l(-25, 30, E, 16).plusFlow
      .push(...Array(20).fill([0, I.copperPlate]).flat());
  l(-9, 30, S, 14);
  e(NAME.fastSplitter, -9, 44, S);
  l(-8, 45, E, 26);
  l(-8, 46, N, 1);
  l(-9, 45, S, 5);
  
  // stone.
  e(NAME.electricMiningDrill, 0, -60, S);
  e(NAME.electricMiningDrill, 3, -60, S);
  e(NAME.electricFurnace, 3, -57, N);
  chest = e(NAME.woodenChest, 1, -57, N);
  chest.inputInventory.insert(I.stone, 40);
  chest.inputInventory.bar = 15;
  gameMap.world.character.addChest(chest);
  chest = e(NAME.woodenChest, 1, -56, N);
  chest.inputInventory.insert(I.stoneBrick, 40);
  chest.inputInventory.bar = 15;
  gameMap.world.character.addChest(chest);
  e(NAME.inserter, 2, -56, W);
  el(2, -57, W, 3);
  el(-16, -54, S, 5);
  
  // gears.
  e(NAME.inserter, -2, 44, S);
  e(NAME.assemblingMachine1, -3, 41, 0)
      .setRecipe(PROTO_TO_RECIPE.get("iron-gear-wheel"), time);
  let assembler;
  for (let i = 0; i < 6; i++) {
    assembler = e(NAME.assemblingMachine1, 3 * i, 41, 0);
    assembler.setRecipe(PROTO_TO_RECIPE.get("automation-science-pack"), time);
    e(NAME.inserter, 1 + 3 * i, 44, N);
    e(NAME.inserter, 2 + 3 * i, 40, N);
  }
  assembler.nextUpdate = time;
  assembler.inputInventory.insert(I.ironGear, 5);
  assembler.inputInventory.insert(I.copperPlate, 5);
  
  e(NAME.inserter, 23, 39, 1);
  for (let i = 0; i < 6; i++) {
    e(NAME.lab, 24, 38 - 4 * i, 0);
    if (i) {
      e(NAME.inserter, 25, 41 - 4 * i, 0);
    }
  }
  
  e(NAME.inserter, -14, -14, 1);
  l(-13, -14, 1, 46);
  const lane2 = l(33, -14, 2, 39);
  lane2.plusFlow = new Array(4 * 85 - 55).fill([0, I.coal]).flat();
  lane2.plusFlow[0] = 10;
  e(NAME.inserter, 34, 21, 1);
  e(NAME.inserter, 34, 24, 1);
  el(34, 22);
  
  e(NAME.offshorePump, 38, 35, 3);
  p(37, 35, 3, 2);
  p(35, 35, 0, 10);
  e(NAME.boiler, 35, 23, 1)
      .fuelInventory.insert(I.coal, 5);
  e(NAME.boiler, 35, 20, 1);
  
  p(37, 24, 0, 1);
  p(37, 21, 0, 1);
  p(38, 24, 0, 6);
  
  e(NAME.steamEngine, 39, 18, 1);
  e(NAME.steamEngine, 44, 18, 1);
  e(NAME.steamEngine, 49, 18, 1);
  e(NAME.steamEngine, 54, 18, 1);
  el(27, 17, 1, 5);
  el(27, 21, 2, 5, 4);
  el(23, 21, 2, 5, 4);
  
  el(-24, 13, 2, 4, 4);
  el(-21, 13, 2, 4, 4);
  el(-11, 13, 2, 4, 4);
  el(-8, 13, 2, 4, 4);
  
  el(-16, 12, 0, 5);
  el(-1, 17, 1, 4);
  
  el(3, 40, 1, 3, 6);
  el(-3, 44, 1, 4, 6);
  el(-4, 41, 0, 3);
  
  e(NAME.electricFurnace, -9, 8, 0);
  e(NAME.inserter, -10, 9, 1);
  e(NAME.inserter, -7, 11, 2);
  el(-10, 8);
  
  gameMap.getTreeAt(-77.5, -11.5, true);
  gameMap.getTreeAt(33.5, 7.5, true);
  gameMap.getTreeAt(33.5, -11.5, true);
  for (let {x, y} of gameMap.getTreesIn(21, 15, 45, 32)) {
    gameMap.getTreeAt(x, y, true);
  }
  
  gameMap.generateChunk(-1, 0);
  const chunk = gameMap.chunks.get(-1).get(0);
  chunk.resources = new Array(32);
  chunk.resources[3] = new Array(32);
  chunk.resources[3][25] =
      {x: -29, y: 25, id: RESOURCE_NAMES.crudeOil,
      amount: 11, sprite: SNAME.crudeOil};
  chunk.resources[3][31] =
      {x: -29, y: 31, id: RESOURCE_NAMES.crudeOil,
      amount: 34, sprite: SNAME.crudeOil};
  e(NAME.pumpjack, -30, 30, 2);
  el(-28, 29);
  p(-30, 33, 1, 7);
  
  el(-23, 33);
  e(NAME.oilRefinery, -25, 34, 2)
      .setRecipe(PROTO_TO_RECIPE.get("basic-oil-processing"), time);
  p(-21, 39, 1, 11).amount = 1000;
  
  e(NAME.chemicalPlant, -19, 40, 2)
      .setRecipe(PROTO_TO_RECIPE.get("plastic-bar"), time);
  e(NAME.woodenChest, -15, 41, 0)
      .inputInventory.insert(I.coal, 200);
  e(NAME.inserter, -16, 41, 3);
  chest = e(NAME.woodenChest, -15, 42, 0);
  chest.inputInventory.insert(I.plasticBar, 1);
  gameMap.world.character.addChest(chest);
  e(NAME.inserter, -16, 42, 1);
  el(-23, 40, 1, 2);
  
  e(NAME.mediumElectricPole, -17, 36, 0);
  e(NAME.mediumElectricPole, -10, 42, 0);
  e(NAME.mediumElectricPole, -10, 49, 0);
  
  e(NAME.bigElectricPole, -10, 56, 0);
  e(NAME.bigElectricPole, 21, 56, 0);
  
  e(NAME.substation, -10, 67, 0);
  e(NAME.substation, 8, 67, 0);
  
  e(NAME.fastTransportBelt, 10, 70, 0);
  
  const rail = e.bind(null, NAME.rail);
  rail(0, 70, 6);
  
  rail(0, 70, 3);
  rail(2, 72, 3);
  rail(4, 74, 17);
  rail(9, 76, 16);
  for (let i = 0; i < 8; i++) {
    rail(14 + i * 2, 78, 0);
  }
  
  rail(0, 75, 2);
  
  // Rocket.
  e(NAME.rocketSilo, -5, 50, 0)
    .data.progress = 20;
  e(NAME.ironChest, -7, 54, 0).inputInventory
    .insert(I.lowDensityStructure, 300);
  e(NAME.ironChest, -12, 55, 0).inputInventory
    .insert(I.processingUnit, 300);
  e(NAME.ironChest, -7, 56, 0).inputInventory
    .insert(I.rocketFuel, 300);
  e(NAME.fastInserter, -6, 54, 1);
  e(NAME.fastInserter, -6, 55, 1);
  e(NAME.fastInserter, -6, 56, 1);
  e(NAME.fastInserter, -11, 55, 1);
  l(-10, 55, E, 4);
  el(-8, 56);
  el(-6, 52);
  
  assembler = e(NAME.assemblingMachine1, -13, 60, 1);
  assembler.setRecipe(PROTO_TO_RECIPE.get("satellite"));
  assembler.outputInventory.insertFilters();
  chest = e(NAME.ironChest, -15, 60, 0).inputInventory;
  chest.insert(I.accumulator, 250);
  chest.insert(I.lowDensityStructure, 100);
  chest.insert(I.processingUnit, 100);
  chest.insert(I.rocketFuel, 50);
  chest.insert(I.radar, 5);
  chest.insert(I.solarPanel, 100);
  e(NAME.ironChest, -15, 62, 0)
  e(NAME.fastInserter, -14, 60, 1);
  e(NAME.fastInserter, -15, 61, 2);
  e(NAME.fastInserter, -14, 62, 1);
  l(-9, 60, E, 5);
  e(NAME.fastInserter, -10, 60, E);
  e(NAME.fastInserter, -5, 59, N);
  el(-6, 59, W, 3, 4);
  e(NAME.fastInserter, -2, 59, S);
  l(-2, 60, S, 5);
  el(-1, 59);
  
  e(NAME.accumulator, 10, 67, N);
  e(NAME.roboport, 0, 59, N);
  
  
  e(NAME.centrifuge, 10, 60, N)
      .setRecipe(PROTO_TO_RECIPE.get("uranium-processing"));
  e(NAME.ironChest, 8, 62, N)
      .insert(I.uraniumOre, 10000)
  e(NAME.fastInserter, 9, 62, E);
  let ins = e(NAME.fastInserter, 10, 63, S);
  ins.data.itemFilters = [I.uranium235];
  ins.data.filterMode = true;
  ins = e(NAME.fastInserter, 12, 63, S)
  ins.data.itemFilters = [I.uranium238];
  ins.data.filterMode = true;
  l(10, 64, E, 1);
  l(12, 64, W, 1);
  l(11, 64, S, 2);
  
  e(NAME.nuclearReactor, 8, 50, N)
      .data.conduit.amount = 630;
  e(NAME.ironChest, 6, 54, 0).inputInventory
    .insert(I.uraniumFuelCell, 300);
  e(NAME.fastInserter, 7, 54, E);
  el(8, 56, E, 2);
  for (let i = 0; i < 16; i++) {
    e(NAME.heatPipe, 13 + i, 52, N);
  }
  for (let i = 0; i < 5; i++) {
    e(NAME.heatExchanger, 15 + i * 3, 53, S);
  }
  p(16, 55, E, 13);
  e(NAME.offshorePump, 30, 53, W);
  for (let i = 0; i < 6; i++) {
    e(NAME.storageTank, 25, 56 + i * 3, i % 2 ? E : N);
  }
  e(NAME.steamTurbine, 15, 61, E);
  e(NAME.steamTurbine, 20, 61, E);
  el(21, 64, W, 2);
  
  gameMap.world.addTechnology(TECHNOLOGIES.get("steam-power"));
  gameMap.world.addTechnology(TECHNOLOGIES.get("electronics"));
  gameMap.world.addTechnology(TECHNOLOGIES.get("automation-science-pack"));
  gameMap.world.addTechnology(TECHNOLOGIES.get("logistic-science-pack"));
  gameMap.world.researchQueue.push(TECHNOLOGIES.get("logistics"));
  gameMap.world.researchProgress.set("logistics", 19);
  
  gameMap.centerView(20, 55);
};

function inserterTest(gameMap, time) {
  gameMap.generateChunk(0, 0);
  gameMap.generateChunk(0, -1);
  gameMap.generateChunk(-1, 0);
  gameMap.generateChunk(-1, -1);
  
  const e = (name, x, y, direction) => gameMap.createEntity({name, x, y, direction});
  
  const s = {};
  e(NAME.burnerDrill, 6, 0, 3)
      .energyStored = 150;
  s.chest = e(NAME.woodenChest, -18, -9, 0);
  e(NAME.burnerDrill, -17, -10, 3)
      .energyStored = 150;
  
  e(NAME.burnerDrill, 6, -8, 3)
      .energyStored = 150;
  e(NAME.burnerDrill, 6, -6, 3)
      .energyStored = 150;
  e(NAME.burnerDrill, 0, -9, 2)
      .energyStored = 150;
  e(NAME.burnerDrill, -7, 0, 1)
      .energyStored = 150;
  e(NAME.burnerDrill, 3, 5, 0)
      .energyStored = 150;
  
  const belts = [
    [0, 1, 0, 6],
    [0, 5, 0, 4],
    [0, -5, 1, 10],
    [10, -5, 2, 4],
    [9, -1, 3, 2],
    [10, 0, 2, 6],
    [10, 6, 3, 5],
    [3, 6, 3],
    [4, 6, 3],
    
    [10, -1, 2],
    
    [6, 1, 1, 2],
    [8, 1, 0, 2],
    [7, 3, 1, 1],
    [8, 3, 0, 2],
    [6, 3, 1],
    
    [9, 4, 1],
    
    [2, -3, 0],
    [2, -1, 1],
    [2, 1, 2],
    [2, 3, 3],
    
    [4, -1, 1, 2],
    [6, 0, 0, 2],
    [7, -2, 3, 2],
    [5, -3, 2, 2],
    
    [4, 1, 2],
    [4, 2, 1],
    [5, 2, 0],
    [5, 1, 3],
    
    [5, 4, 1],
    [6, 4, 0],
    [7, 4, 3],
    
    [8, -3, 0],
    [8, -4, 2],
    
    [7, -1, 0],
    
    [1, 5, 1],
    [2, 6, 0, 3],
    [3, 5, 3],
    
    [7, 11, 3, 8],
    
    [-16, -8, 2, 20],
    [-11, 6, 2, 7],
    [-11, 13, 1, 3]
  ].map(([x, y, d, l]) => [x - 5, y - 2, d, l ?? 1]);
  belts.forEach(b => createLane(gameMap, ...b, time));
  
  const remove = [
    [-3, -7],
    
    //[5, 1],
    
    [2, 2],
    
    [-3, 4],
    [-3, 2],
    
    [0, 0],
    
    [1, 4],
    
    [4, 2],
    [3, 1],
  ].map(([x, y]) => 
      gameMap.deleteEntity(gameMap.getEntityAt(x, y)));
  
  createLane(gameMap, 1, 4, 0, 2, time);
  createLane(gameMap, 0, 0, 0, 1, time);
  createLane(gameMap, 0, 1, 0, 1, time);
  gameMap.deleteEntity(gameMap.getEntityAt(0, 0));
  createLane(gameMap, 3, 1, 2, 1, time);
  createLane(gameMap, 3, 2, 1, 1, time);
  createLane(gameMap, 4, 2, 0, 2, time);
  createLane(gameMap, 4, 0, 3, 1, time);
  
  createLane(gameMap, -4, -6, 1, 3, time);
  createLane(gameMap, -1, -6, 0, 1, time);
  createLane(gameMap, -3, -7, 2, 1, time);
  
  createLane(gameMap, 0, -6, 2, 1, time);
  
  const i = e(NAME.inserter, 4, -11, 3);
  i.data.inserterItem = 2;
  e(NAME.inserter, 4, -5, 3);
  e(NAME.inserter, 4, -1, 1);
  e(NAME.inserter, 4, 3, 2);
  e(NAME.inserter, 0, -2, 2);
  e(NAME.inserter, -2, -1, 3);
  e(NAME.inserter, -3, -2, 0);
  e(NAME.inserter, -3, -4, 0);
  e(NAME.inserter, 2, 0, 3);
  e(NAME.woodenChest, 1, 0, 0);
  e(NAME.transportBelt, 1, -5, 3);
  e(NAME.inserter, 2, -5, 3);
      
  e(NAME.inserter, 1, 5, 2);
  s.furnace = e(NAME.stoneFurnace, 0, 6, 0);
  e(NAME.stoneFurnace, -2, 6, 0);
  const f = e(NAME.stoneFurnace, -4, 6, 0);
  f.outputInventory.insert(I.ironPlate, 100);
  e(NAME.inserter, 1, 8, 2);
  e(NAME.inserter, -3, 8, 2);
  e(NAME.inserter, -2, 5, 2);
  e(NAME.inserter, 0, 4, 3);
  
  s.assembler = e(NAME.assemblingMachine1, -6, 11, 0);
  e(NAME.inserter, -5, 10, 2);
  s.inserter = e(NAME.inserter, -4, 10, 2);
  s.assembler.setRecipe(PROTO_TO_RECIPE.get("iron-gear-wheel"), time);
  e(NAME.inserter, -7, 12, 3);
  createLane(gameMap, -8, 12, 2, 2, time);
 
  e(NAME.burnerDrill, -23, -7, 1)
      .energyStored = 150;
  e(NAME.burnerDrill, -23, -9, 1)
      .energyStored = 150;
  e(NAME.burnerDrill, -23, -4, 1)
      .energyStored = 150;
  e(NAME.burnerDrill, -22, -12, 2)
      .energyStored = 150;
  e(NAME.stoneFurnace, -19, 4, 0)
      .energyStored = 1500;
  e(NAME.stoneFurnace, -19, 7, 0)
      .energyStored = 1500;
  e(NAME.stoneFurnace, -19, 9, 0)
      .energyStored = 1500;
  e(NAME.inserter, -20, 4, 1);
  e(NAME.inserter, -20, 8, 1);
  e(NAME.inserter, -17, 4, 1);
  e(NAME.inserter, -17, 7, 1);
  e(NAME.inserter, -20, 9, 1);
  e(NAME.inserter, -17, 9, 1);
  
  e(NAME.assemblingMachine1, -12, 11, 0)
      .setRecipe(PROTO_TO_RECIPE.get("automation-science-pack"), time);
  e(NAME.inserter, -9, 13, 3);
  e(NAME.inserter, -13, 11, 1);
  e(NAME.inserter, -11, 14, 2);
  createLane(gameMap, -11, 15, 2, 2, time);
  e(NAME.inserter, -11, 17, 2);
  s.lab = e(NAME.lab, -12, 18, 0);
  
  e(NAME.assemblingMachine1, -8, 16, 0);
  
  createLane(gameMap, -12, -5, 0, 1, time);
  createLane(gameMap, -12, -6, 1, 1, time);
  createLane(gameMap, -11, -6, 2, 1, time);
  const lane = createLane(gameMap, -11, -5, 3, 1, time);
  e(NAME.burnerDrill, -12, -8, 2)
      .energyStored = 150;
  lane.minusFlow = new Array(4 * 6).fill([0, I.ironOre]).flat();
  return s;
}

function createLane(gameMap, x, y, direction, length, time) {
  for (let i = 0; i < length; i++) {
    const dx = -((direction - 2) % 2) * i;
    const dy = ((direction - 1) % 2) * i;
    const b = gameMap.createEntity({
        name: NAME.transportBelt,
        x: x + dx, y: y + dy,
        direction});
    if (i == length - 1) {
      return b?.data?.lane;
    }
  }
}

function createPipe(gameMap, x, y, direction, length, time) {
  for (let i = 0; i < length; i++) {
    const dx = -((direction - 2) % 2) * i;
    const dy = ((direction - 1) % 2) * i;
    const b = gameMap.createEntity({
        name: NAME.pipe,
        x: x + dx, y: y + dy,
        direction: 0});
    if (i == length - 1) {
      return b?.data?.channel;
    }
  }
}

function createPoles(gameMap, x, y, direction, length, spacing, time) {
  for (let i = 0; i < (length ?? 1); i++) {
    const dx = -(((direction ?? 0) - 2) % 2) * i * (spacing ?? 7);
    const dy = (((direction ?? 0) - 1) % 2) * i * (spacing ?? 7);
    const b = gameMap.createEntity({
        name: NAME.smallElectricPole,
        x: x + dx, y: y + dy,
        direction: 0});
    if (i == length - 1) {
      return b.data?.grid;
    }
  }
}
