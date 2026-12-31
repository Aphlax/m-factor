import {I} from './item-definitions.js';
import {NAME, NATURAL} from './entity-properties.js';
import {S} from './sprite-pool.js';

/** Order categories  */
const NONE = 1,
    MATERIAL = 2,
    COMPONENT = 3,
    SCIENCE = 4,
    LOGISTICS = 6,
    STORAGE = 7,
    PROCESSING = 8,
    PRODUCTION = 9,
    LIQUIDS = 10,
    ELECTRIC = 11,
    TRAINS = 12,
    LOGIC = 13,
    MILITARY = 14;

export const RECIPES = [
  {
    prototypeName: "iron-plate",
    inputs: [
      {item: I.ironOre, amount: 1},
    ],
    outputs: [
      {item: I.ironPlate, amount: 1},
    ],
    entities: [NAME.stoneFurnace, NAME.steelFurnace, NAME.electricFurnace],
    duration: 3200,
    order: [MATERIAL, 1],
  },
  {
    prototypeName: "copper-plate",
    inputs: [
      {item: I.copperOre, amount: 1},
    ],
    outputs: [
      {item: I.copperPlate, amount: 1},
    ],
    entities: [NAME.stoneFurnace, NAME.steelFurnace, NAME.electricFurnace],
    duration: 3200,
    order: [MATERIAL, 2],
  },
  {
    prototypeName: "stone-brick",
    inputs: [
      {item: I.stone, amount: 2},
    ],
    outputs: [
      {item: I.stoneBrick, amount: 1},
    ],
    entities: [NAME.stoneFurnace, NAME.steelFurnace, NAME.electricFurnace],
    duration: 3200,
    order: [MATERIAL, 6],
  },
  {
    prototypeName: "steel-plate",
    inputs: [
      {item: I.ironPlate, amount: 5},
    ],
    outputs: [
      {item: I.steelPlate, amount: 1},
    ],
    entities: [NAME.stoneFurnace, NAME.steelFurnace, NAME.electricFurnace],
    duration: 16000,
    order: [MATERIAL, 5],
  },
  {
    prototypeName: "iron-gear-wheel",
    inputs: [
      {item: I.ironPlate, amount: 2},
    ],
    outputs: [
      {item: I.ironGear, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [COMPONENT, 1],
  },
  {
    prototypeName: "electronic-circuit",
    inputs: [
      {item: I.copperCable, amount: 3},
      {item: I.ironPlate, amount: 1},
    ],
    outputs: [
      {item: I.electronicCircuit, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [COMPONENT, 3],
  },
  {
    prototypeName: "copper-cable",
    inputs: [
      {item: I.copperPlate, amount: 1},
    ],
    outputs: [
      {item: I.copperCable, amount: 2},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [COMPONENT, 2],
  },
  {
    prototypeName: "automation-science-pack",
    inputs: [
      {item: I.ironGear, amount: 1},
      {item: I.copperPlate, amount: 1},
    ],
    outputs: [
      {item: I.automationScience, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 5000,
    order: [SCIENCE, 1],
  },
  {
    prototypeName: "engine-unit",
    inputs: [
      {item: I.ironGear, amount: 1},
      {item: I.pipe, amount: 2},
      {item: I.steelPlate, amount: 1},
    ],
    outputs: [
      {item: I.engineUnit, amount: 1},
    ],
    entities: [NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 10000,
    order: [COMPONENT, 5],
  },
  {
    prototypeName: "basic-oil-processing",
    inputs: [
      {item: I.crudeOil, amount: 100},
    ],
    outputs: [
      {item: I.petroleumGas, amount: 45},
    ],
    entities: [NAME.oilRefinery],
    duration: 5000,
    sprite: S.basicOilProcessingRecipe,
    order: [LIQUIDS, 1],
  },
  {
    prototypeName: "plastic-bar",
    inputs: [
      {item: I.coal, amount: 1},
      {item: I.petroleumGas, amount: 20},
    ],
    outputs: [
      {item: I.plasticBar, amount: 2},
    ],
    entities: [NAME.chemicalPlant],
    duration: 1000,
    order: [MATERIAL, 5],
  },
  {
    prototypeName: "advanced-circuit",
    inputs: [
      {item: I.copperCable, amount: 4},
      {item: I.electronicCircuit, amount: 2},
      {item: I.plasticBar, amount: 2},
    ],
    outputs: [
      {item: I.advancedCircuit, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 6000,
    order: [COMPONENT, 4],
  },
  {
    prototypeName: "advanced-oil-processing",
    inputs: [
      {item: I.crudeOil, amount: 100},
      {item: I.water, amount: 50},
    ],
    outputs: [
      {item: I.heavyOil, amount: 25},
      {item: I.lightOil, amount: 45},
      {item: I.petroleumGas, amount: 55},
    ],
    entities: [NAME.oilRefinery],
    duration: 5000,
    sprite: S.advancedOilProcessingRecipe,
    order: [LIQUIDS, 2],
  },
  {
    prototypeName: "heavy-oil-cracking",
    inputs: [
      {item: I.heavyOil, amount: 40},
      {item: I.water, amount: 30},
    ],
    outputs: [
      {item: I.lightOil, amount: 30},
    ],
    entities: [NAME.chemicalPlant],
    duration: 2000,
    sprite: S.heavyOilCrackingRecipe,
    order: [LIQUIDS, 3],
  },
  {
    prototypeName: "light-oil-cracking",
    inputs: [
      {item: I.lightOil, amount: 30},
      {item: I.water, amount: 30},
    ],
    outputs: [
      {item: I.petroleumGas, amount: 20},
    ],
    entities: [NAME.chemicalPlant],
    duration: 2000,
    sprite: S.lightOilCrackingRecipe,
    order: [LIQUIDS, 4],
  },
  {
    prototypeName: "coal-liquefaction",
    inputs: [
      {item: I.coal, amount: 10},
      {item: I.heavyOil, amount: 25},
      {item: I.steam, amount: 50},
    ],
    outputs: [
      {item: I.heavyOil, amount: 90},
      {item: I.lightOil, amount: 20},
      {item: I.petroleumGas, amount: 10},
    ],
    entities: [NAME.oilRefinery],
    duration: 5000,
    sprite: S.coalLiquefactionRecipe,
    order: [LIQUIDS, 5],
  },
  {
    prototypeName: "sulfur",
    inputs: [
      {item: I.water, amount: 30},
      {item: I.petroleumGas, amount: 30},
    ],
    outputs: [
      {item: I.sulfur, amount: 2},
    ],
    entities: [NAME.chemicalPlant],
    duration: 1000,
    order: [LIQUIDS, 6],
  },
  {
    prototypeName: "solid-fuel-from-heavy-oil",
    inputs: [
      {item: I.heavyOil, amount: 20},
    ],
    outputs: [
      {item: I.solidFuel, amount: 1},
    ],
    entities: [NAME.chemicalPlant],
    duration: 1000,
    sprite: S.solidFuelFromHeavyOilRecipe,
    order: [LIQUIDS, 7],
  },
  {
    prototypeName: "solid-fuel-from-light-oil",
    inputs: [
      {item: I.lightOil, amount: 10},
    ],
    outputs: [
      {item: I.solidFuel, amount: 1},
    ],
    entities: [NAME.chemicalPlant],
    duration: 1000,
    sprite: S.solidFuelFromLightOilRecipe,
    order: [LIQUIDS, 8],
  },
  {
    prototypeName: "solid-fuel-from-petroleum-gas",
    inputs: [
      {item: I.petroleumGas, amount: 20},
    ],
    outputs: [
      {item: I.solidFuel, amount: 1},
    ],
    entities: [NAME.chemicalPlant],
    duration: 1000,
    sprite: S.solidFuelFromPetroleumGasRecipe,
    order: [LIQUIDS, 9],
  },
  {
    prototypeName: "battery",
    inputs: [
      {item: I.ironPlate, amount: 1},
      {item: I.copperPlate, amount: 1},
      {item: I.sulfuricAcid, amount: 20},
    ],
    outputs: [
      {item: I.battery, amount: 1},
    ],
    entities: [NAME.chemicalPlant],
    duration: 4000,
    order: [COMPONENT, 9],
  },
  {
    prototypeName: "explosives",
    inputs: [
      {item: I.coal, amount: 1},
      {item: I.sulfur, amount: 1},
      {item: I.water, amount: 10},
    ],
    outputs: [
      {item: I.explosives, amount: 2},
    ],
    entities: [NAME.chemicalPlant],
    duration: 4000,
    order: [LIQUIDS, 10],
  },
  {
    prototypeName: "sulfuric-acid",
    inputs: [
      {item: I.ironPlate, amount: 1},
      {item: I.sulfur, amount: 5},
      {item: I.water, amount: 100},
    ],
    outputs: [
      {item: I.sulfuricAcid, amount: 50},
    ],
    entities: [NAME.chemicalPlant],
    duration: 1000,
    order: [LIQUIDS, 11],
  },
  {
    prototypeName: "lubricant",
    inputs: [
      {item: I.heavyOil, amount: 10},
    ],
    outputs: [
      {item: I.lubricant, amount: 10},
    ],
    entities: [NAME.chemicalPlant],
    duration: 1000,
    order: [LIQUIDS, 12],
  },
  {
    prototypeName: "iron-stick",
    inputs: [
      {item: I.ironPlate, amount: 1},
    ],
    outputs: [
      {item: I.ironStick, amount: 2},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [COMPONENT, 12],
  },
  {
    prototypeName: "processing-unit",
    inputs: [
      {item: I.advancedCircuit, amount: 2},
      {item: I.electronicCircuit, amount: 20},
      {item: I.sulfur, amount: 5},
    ],
    outputs: [
      {item: I.processingUnit, amount: 1},
    ],
    entities: [NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 10000,
    order: [COMPONENT, 5],
  },
  {
    prototypeName: "electric-engine-unit",
    inputs: [
      {item: I.electronicCircuit, amount: 2},
      {item: I.engineUnit, amount: 1},
      {item: I.lubricant, amount: 15},
    ],
    outputs: [
      {item: I.electricEngineUnit, amount: 1},
    ],
    entities: [NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 10000,
    order: [COMPONENT, 7],
  },
  {
    prototypeName: "flying-robot-frame",
    inputs: [
      {item: I.battery, amount: 2},
      {item: I.electricEngineUnit, amount: 1},
      {item: I.electronicCircuit, amount: 3},
      {item: I.steelPlate, amount: 1},
    ],
    outputs: [
      {item: I.flyingRobotFrame, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 20000,
    order: [COMPONENT, 12],
  },
  {
    prototypeName: "low-density-structure",
    inputs: [
      {item: I.copperPlate, amount: 20},
      {item: I.plasticBar, amount: 5},
      {item: I.steelPlate, amount: 2},
    ],
    outputs: [
      {item: I.lowDensityStructure, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 15000,
    order: [COMPONENT, 11],
  },
  {
    prototypeName: "rocket-fuel",
    inputs: [
      {item: I.lightOil, amount: 10},
      {item: I.solidFuel, amount: 10},
    ],
    outputs: [
      {item: I.rocketFuel, amount: 1},
    ],
    entities: [NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 15000,
    order: [COMPONENT, 13],
  },
  {
    prototypeName: "logistic-science-pack",
    inputs: [
      {item: I.inserter, amount: 1},
      {item: I.transportBelt, amount: 1},
    ],
    outputs: [
      {item: I.logisticScience, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 6000,
    order: [SCIENCE, 2],
  },
  {
    prototypeName: "military-science-pack",
    inputs: [
      {item: I.grenade, amount: 1},
      {item: I.piercingRoundsMagazine, amount: 1},
      {item: I.wall, amount: 2},
    ],
    outputs: [
      {item: I.militaryScience, amount: 2},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 10000,
    order: [SCIENCE, 3],
  },
  {
    prototypeName: "chemical-science-pack",
    inputs: [
      {item: I.advancedCircuit, amount: 3},
      {item: I.engineUnit, amount: 2},
      {item: I.sulfur, amount: 1},
    ],
    outputs: [
      {item: I.chemicalScience, amount: 2},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 24000,
    order: [SCIENCE, 4],
  },
  {
    prototypeName: "production-science-pack",
    inputs: [
      {item: I.electricFurnace, amount: 1},
      {item: I.productivityModule, amount: 1},
      {item: I.rail, amount: 30},
    ],
    outputs: [
      {item: I.productionScience, amount: 3},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 21000,
    order: [SCIENCE, 5],
  },
  {
    prototypeName: "utility-science-pack",
    inputs: [
      {item: I.flyingRobotFrame, amount: 1},
      {item: I.lowDensityStructure, amount: 3},
      {item: I.processingUnit, amount: 2},
    ],
    outputs: [
      {item: I.utilityScience, amount: 3},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 21000,
    order: [SCIENCE, 6],
  },
  {
    prototypeName: "satellite",
    inputs: [
      {item: I.accumulator, amount: 100},
      {item: I.lowDensityStructure, amount: 100},
      {item: I.processingUnit, amount: 100},
      {item: I.radar, amount: 5},
      {item: I.rocketFuel, amount: 50},
      {item: I.solarPanel, amount: 100},
    ],
    outputs: [
      {item: I.satellite, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 5000,
    order: [SCIENCE, 7],
  },
  {
    prototypeName: "construction-robot",
    inputs: [
      {item: I.electronicCircuit, amount: 2},
      {item: I.flyingRobotFrame, amount: 1},
    ],
    outputs: [
      {item: I.constructionRobot, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [STORAGE, 10],
  },
  {
    prototypeName: "logistic-robot",
    inputs: [
      {item: I.advancedCircuit, amount: 2},
      {item: I.flyingRobotFrame, amount: 1},
    ],
    outputs: [
      {item: I.logisticRobot, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [STORAGE, 11],
  },
  {
    prototypeName: "uranium-processing",
    inputs: [
      {item: I.uraniumOre, amount: 10},
    ],
    outputs: [
      {item: I.uranium235, amount: 0.007},
      {item: I.uranium238, amount: 0.993},
    ],
    entities: [NAME.centrifuge],
    duration: 12000,
    sprite: S.uraniumProcessing,
    hasChance: 1,
    order: [COMPONENT, 21],
  },
  {
    prototypeName: "nuclear-fuel-reprocessing",
    inputs: [
      {item: I.depletedUraniumFuelCell, amount: 5},
    ],
    outputs: [
      {item: I.uranium238, amount: 3},
    ],
    entities: [NAME.centrifuge],
    duration: 60000,
    sprite: S.nuclearFuelReprocessing,
    order: [COMPONENT, 22],
  },
  {
    prototypeName: "kovarex-enrichment-process",
    inputs: [
      {item: I.uranium235, amount: 40},
      {item: I.uranium238, amount: 5},
    ],
    outputs: [
      {item: I.uranium235, amount: 41},
      {item: I.uranium238, amount: 2},
    ],
    entities: [NAME.centrifuge],
    duration: 60000,
    sprite: S.kovarexEnrichmentProcess,
    order: [COMPONENT, 23],
  },
  {
    prototypeName: "uranium-fuel-cell",
    inputs: [
      {item: I.ironPlate, amount: 10},
      {item: I.uranium235, amount: 1},
      {item: I.uranium238, amount: 19},
    ],
    outputs: [
      {item: I.uraniumFuelCell, amount: 10},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 10000,
    order: [COMPONENT, 24],
  },
  {
    prototypeName: "nuclear-fuel",
    inputs: [
      {item: I.rocketFuel, amount: 1},
      {item: I.uranium235, amount: 1},
    ],
    outputs: [
      {item: I.nuclearFuel, amount: 1},
    ],
    entities: [NATURAL.centrifuge],
    duration: 90000,
    order: [COMPONENT, 25],
  },
  
  
  
  
  {
    prototypeName: "transport-belt",
    inputs: [
      {item: I.ironGear, amount: 1},
      {item: I.ironPlate, amount: 1},
    ],
    outputs: [
      {item: I.transportBelt, amount: 2},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [LOGISTICS, 1],
  },
  {
    prototypeName: "inserter",
    inputs: [
      {item: I.electronicCircuit, amount: 1},
      {item: I.ironGear, amount: 1},
      {item: I.ironPlate, amount: 1},
    ],
    outputs: [
      {item: I.inserter, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [LOGISTICS, 10],
  },
  {
    prototypeName: "wooden-chest",
    inputs: [
      {item: I.wood, amount: 2},
    ],
    outputs: [
      {item: I.woodenChest, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [STORAGE, 1],
  },
  {
    prototypeName: "burner-mining-drill",
    inputs: [
      {item: I.ironGear, amount: 3},
      {item: I.ironPlate, amount: 3},
      {item: I.stoneFurnace, amount: 1},
    ],
    outputs: [
      {item: I.burnerDrill, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 2000,
    order: [PROCESSING, 1],
  },
  {
    prototypeName: "stone-furnace",
    inputs: [
      {item: I.stone, amount: 5},
    ],
    outputs: [
      {item: I.stoneFurnace, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [PROCESSING, 3],
  },
  {
    prototypeName: "assembling-machine-1",
    inputs: [
      {item: I.electronicCircuit, amount: 3},
      {item: I.ironGear, amount: 5},
      {item: I.ironPlate, amount: 9},
    ],
    outputs: [
      {item: I.assemblingMachine1, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [PRODUCTION, 1],
  },
  {
    prototypeName: "lab",
    inputs: [
      {item: I.electronicCircuit, amount: 10},
      {item: I.ironGear, amount: 10},
      {item: I.transportBelt, amount: 4},
    ],
    outputs: [
      {item: I.lab, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 2000,
    order: [PRODUCTION, 20],
  },
  {
    prototypeName: "offshore-pump",
    inputs: [
      {item: I.electronicCircuit, amount: 2},
      {item: I.ironGear, amount: 1},
      {item: I.pipe, amount: 1},
    ],
    outputs: [
      {item: I.offshorePump, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [LIQUIDS, 10],
  },
  {
    prototypeName: "pipe",
    inputs: [
      {item: I.ironPlate, amount: 1},
    ],
    outputs: [
      {item: I.pipe, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [LIQUIDS, 11],
  },
  {
    prototypeName: "boiler",
    inputs: [
      {item: I.pipe, amount: 4},
      {item: I.stoneFurnace, amount: 1},
    ],
    outputs: [
      {item: I.boiler, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [LIQUIDS, 15],
  },
  {
    prototypeName: "steam-engine",
    inputs: [
      {item: I.ironGear, amount: 8},
      {item: I.ironPlate, amount: 10},
      {item: I.pipe, amount: 5},
    ],
    outputs: [
      {item: I.steamEngine, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [LIQUIDS, 16],
  },
  {
    prototypeName: "small-electric-pole",
    inputs: [
      {item: I.copperCable, amount: 2},
      {item: I.wood, amount: 1},
    ],
    outputs: [
      {item: I.smallElectricPole, amount: 2},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [ELECTRIC, 1],
  },
  {
    prototypeName: "underground-belt",
    inputs: [
      {item: I.transportBelt, amount: 5},
      {item: I.ironPlate, amount: 10},
    ],
    outputs: [
      {item: I.undergroundBelt, amount: 2},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 1000,
    order: [LOGISTICS, 2],
  },
  {
    prototypeName: "pipe-to-ground",
    inputs: [
      {item: I.pipe, amount: 10},
      {item: I.ironPlate, amount: 5},
    ],
    outputs: [
      {item: I.pipeToGround, amount: 2},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [LIQUIDS, 12],
  },
  {
    prototypeName: "splitter",
    inputs: [
      {item: I.electronicCircuit, amount: 5},
      {item: I.ironPlate, amount: 5},
      {item: I.transportBelt, amount: 4},
    ],
    outputs: [
      {item: I.splitter, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 1000,
    order: [LOGISTICS, 3],
  },
  {
    prototypeName: "burner-inserter",
    inputs: [
      {item: I.ironGear, amount: 1},
      {item: I.ironPlate, amount: 1},
    ],
    outputs: [
      {item: I.burnerInserter, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [LOGISTICS, 10],
  },
  {
    prototypeName: "fast-inserter",
    inputs: [
      {item: I.electronicCircuit, amount: 2},
      {item: I.inserter, amount: 1},
      {item: I.ironPlate, amount: 2},
    ],
    outputs: [
      {item: I.fastInserter, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [LOGISTICS, 11],
  },
  {
    prototypeName: "long-handed-inserter",
    inputs: [
      {item: I.inserter, amount: 1},
      {item: I.ironGear, amount: 1},
      {item: I.ironPlate, amount: 1},
    ],
    outputs: [
      {item: I.longHandedInserter, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [LOGISTICS, 12],
  },
  {
    prototypeName: "pumpjack",
    inputs: [
      {item: I.electronicCircuit, amount: 5},
      {item: I.ironGear, amount: 10},
      {item: I.pipe, amount: 10},
      {item: I.steelPlate, amount: 5},
    ],
    outputs: [
      {item: I.pumpjack, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 5000,
    order: [PROCESSING, 7],
  },
  {
    prototypeName: "oil-refinery",
    inputs: [
      {item: I.electronicCircuit, amount: 10},
      {item: I.ironGear, amount: 10},
      {item: I.pipe, amount: 10},
      {item: I.steelPlate, amount: 15},
    ],
    outputs: [
      {item: I.oilRefinery, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 8000,
    order: [PRODUCTION, 5],
  },
  {
    prototypeName: "chemical-plant",
    inputs: [
      {item: I.electronicCircuit, amount: 5},
      {item: I.ironGear, amount: 5},
      {item: I.pipe, amount: 5},
      {item: I.steelPlate, amount: 5},
    ],
    outputs: [
      {item: I.chemicalPlant, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 5000,
    order: [PRODUCTION, 4],
  },
  {
    prototypeName: "pump",
    inputs: [
      {item: I.engineUnit, amount: 1},
      {item: I.pipe, amount: 1},
      {item: I.steelPlate, amount: 1},
    ],
    outputs: [
      {item: I.pump, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 2000,
    order: [LIQUIDS, 13],
  },
  {
    prototypeName: "electric-furnace",
    inputs: [
      {item: I.advancedCircuit, amount: 5},
      {item: I.steelPlate, amount: 10},
      {item: I.stoneBrick, amount: 10},
    ],
    outputs: [
      {item: I.electricFurnace, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 5000,
    order: [PROCESSING, 5],
  },
  {
    prototypeName: "fast-transport-belt",
    inputs: [
      {item: I.ironGear, amount: 5},
      {item: I.transportBelt, amount: 1},
    ],
    outputs: [
      {item: I.fastTransportBelt, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [LOGISTICS, 4],
  },
  {
    prototypeName: "fast-underground-belt",
    inputs: [
      {item: I.ironGear, amount: 40},
      {item: I.undergroundBelt, amount: 2},
    ],
    outputs: [
      {item: I.fastUndergroundBelt, amount: 2},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 2000,
    order: [LOGISTICS, 5],
  },
  {
    prototypeName: "fast-splitter",
    inputs: [
      {item: I.electronicCircuit, amount: 10},
      {item: I.ironGear, amount: 10},
      {item: I.splitter, amount: 1},
    ],
    outputs: [
      {item: I.fastSplitter, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 2000,
    order: [LOGISTICS, 6],
  },
  {
    prototypeName: "express-transport-belt",
    inputs: [
      {item: I.transportBelt, amount: 1},
      {item: I.ironGear, amount: 10},
      {item: I.lubricant, amount: 20},
    ],
    outputs: [
      {item: I.expressTransportBelt, amount: 1},
    ],
    entities: [NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [LOGISTICS, 7],
  },
  {
    prototypeName: "express-underground-belt",
    inputs: [
      {item: I.fastUndergroundBelt, amount: 2},
      {item: I.ironGear, amount: 80},
      {item: I.lubricant, amount: 40},
    ],
    outputs: [
      {item: I.expressUndergroundBelt, amount: 2},
    ],
    entities: [NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 2000,
    order: [LOGISTICS, 8],
  },
  {
    prototypeName: "express-splitter",
    inputs: [
      {item: I.advancedCircuit, amount: 10},
      {item: I.fastSplitter, amount: 1},
      {item: I.ironGear, amount: 10},
      {item: I.lubricant, amount: 80},
    ],
    outputs: [
      {item: I.expressSplitter, amount: 1},
    ],
    entities: [NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 2000,
    order: [LOGISTICS, 9],
  },
  {
    prototypeName: "medium-electric-pole",
    inputs: [
      {item: I.copperCable, amount: 2},
      {item: I.ironStick, amount: 4},
      {item: I.steelPlate, amount: 2},
    ],
    outputs: [
      {item: I.mediumElectricPole, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [ELECTRIC, 2],
  },
  {
    prototypeName: "big-electric-pole",
    inputs: [
      {item: I.copperCable, amount: 4},
      {item: I.ironStick, amount: 8},
      {item: I.steelPlate, amount: 5},
    ],
    outputs: [
      {item: I.bigElectricPole, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [ELECTRIC, 3],
  },
  {
    prototypeName: "substation",
    inputs: [
      {item: I.advancedCircuit, amount: 5},
      {item: I.copperCable, amount: 6},
      {item: I.steelPlate, amount: 10},
    ],
    outputs: [
      {item: I.substation, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [ELECTRIC, 4],
  },
  {
    prototypeName: "iron-chest",
    inputs: [
      {item: I.ironPlate, amount: 8},
    ],
    outputs: [
      {item: I.ironChest, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [STORAGE, 2],
  },
  {
    prototypeName: "steel-chest",
    inputs: [
      {item: I.steelPlate, amount: 8},
    ],
    outputs: [
      {item: I.steelChest, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [STORAGE, 3],
  },
  {
    prototypeName: "storage-tank",
    inputs: [
      {item: I.ironPlate, amount: 20},
      {item: I.steelPlate, amount: 5},
    ],
    outputs: [
      {item: I.storageTank, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 3000,
    order: [LIQUIDS, 14],
  },
  {
    prototypeName: "steel-furnace",
    inputs: [
      {item: I.steelPlate, amount: 6},
      {item: I.stoneBrick, amount: 10},
    ],
    outputs: [
      {item: I.steelFurnace, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 3000,
    order: [PROCESSING, 4],
  },
  {
    prototypeName: "wall",
    inputs: [
      {item: I.stoneBrick, amount: 5},
    ],
    outputs: [
      {item: I.wall, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [MILITARY, 1],
  },
  {
    prototypeName: "beacon",
    inputs: [
      {item: I.advancedCircuit, amount: 20},
      {item: I.copperCable, amount: 10},
      {item: I.electronicCircuit, amount: 20},
      {item: I.steelPlate, amount: 10},
    ],
    outputs: [
      {item: I.beacon, amount: 2},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 15000,
    order: [PRODUCTION, 10],
  },
  {
    prototypeName: "rail",
    inputs: [
      {item: I.ironStick, amount: 1},
      {item: I.steelPlate, amount: 1},
      {item: I.stone, amount: 1},
    ],
    outputs: [
      {item: I.rail, amount: 2},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [TRAINS, 1],
  },
  {
    prototypeName: "assembling-machine-2",
    inputs: [
      {item: I.assemblingMachine1, amount: 1},
      {item: I.electronicCircuit, amount: 3},
      {item: I.ironGear, amount: 5},
      {item: I.steelPlate, amount: 2},
    ],
    outputs: [
      {item: I.assemblingMachine2, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [PRODUCTION, 2],
  },
  {
    prototypeName: "assembling-machine-3",
    inputs: [
      {item: I.assemblingMachine2, amount: 2},
      {item: I.speedModule, amount: 4},
    ],
    outputs: [
      {item: I.assemblingMachine3, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [PRODUCTION, 3],
  },
  {
    prototypeName: "speed-module",
    inputs: [
      {item: I.advancedCircuit, amount: 5},
      {item: I.electronicCircuit, amount: 5},
    ],
    outputs: [
      {item: I.speedModule, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 15000,
    order: [PRODUCTION, 11],
  },
  {
    prototypeName: "speed-module-2",
    inputs: [
      {item: I.advancedCircuit, amount: 5},
      {item: I.speedModule, amount: 4},
      {item: I.processingUnit, amount: 5},
    ],
    outputs: [
      {item: I.speedModule2, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 30000,
    order: [PRODUCTION, 12],
  },
  {
    prototypeName: "speed-module-3",
    inputs: [
      {item: I.advancedCircuit, amount: 5},
      {item: I.speedModule2, amount: 4},
      {item: I.processingUnit, amount: 5},
    ],
    outputs: [
      {item: I.speedModule3, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 60000,
    order: [PRODUCTION, 13],
  },
  {
    prototypeName: "efficiency-module",
    inputs: [
      {item: I.advancedCircuit, amount: 5},
      {item: I.electronicCircuit, amount: 5},
    ],
    outputs: [
      {item: I.efficiencyModule, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 15000,
    order: [PRODUCTION, 14],
  },
  {
    prototypeName: "efficiency-module-2",
    inputs: [
      {item: I.advancedCircuit, amount: 5},
      {item: I.efficiencyModule, amount: 4},
      {item: I.processingUnit, amount: 5},
    ],
    outputs: [
      {item: I.efficiencyModule2, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 30000,
    order: [PRODUCTION, 15],
  },
  {
    prototypeName: "efficiency-module-3",
    inputs: [
      {item: I.advancedCircuit, amount: 5},
      {item: I.efficiencyModule2, amount: 4},
      {item: I.processingUnit, amount: 5},
    ],
    outputs: [
      {item: I.efficiencyModule3, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 60000,
    order: [PRODUCTION, 16],
  },
  {
    prototypeName: "productivity-module",
    inputs: [
      {item: I.advancedCircuit, amount: 5},
      {item: I.electronicCircuit, amount: 5},
    ],
    outputs: [
      {item: I.productivityModule, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 15000,
    order: [PRODUCTION, 17],
  },
  {
    prototypeName: "productivity-module-2",
    inputs: [
      {item: I.advancedCircuit, amount: 5},
      {item: I.productivityModule, amount: 4},
      {item: I.processingUnit, amount: 5},
    ],
    outputs: [
      {item: I.productivityModule2, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 30000,
    order: [PRODUCTION, 18],
  },
  {
    prototypeName: "productivity-module-3",
    inputs: [
      {item: I.advancedCircuit, amount: 5},
      {item: I.productivityModule2, amount: 4},
      {item: I.processingUnit, amount: 5},
    ],
    outputs: [
      {item: I.productivityModule3, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 60000,
    order: [PRODUCTION, 19],
  },
  {
    prototypeName: "firearm-magazine",
    inputs: [
      {item: I.ironPlate, amount: 4},
    ],
    outputs: [
      {item: I.firearmMagazine, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 1000,
    order: [MILITARY, 2],
  },
  {
    prototypeName: "piercing-rounds-magazine",
    inputs: [
      {item: I.copperPlate, amount: 2},
      {item: I.firearmMagazine, amount: 2},
      {item: I.steelPlate, amount: 1},
    ],
    outputs: [
      {item: I.piercingRoundsMagazine, amount: 2},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 6000,
    order: [MILITARY, 3],
  },
  {
    prototypeName: "grenade",
    inputs: [
      {item: I.coal, amount: 10},
      {item: I.ironPlate, amount: 5},
    ],
    outputs: [
      {item: I.grenade, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 8000,
    order: [MILITARY, 4],
  },
  {
    prototypeName: "locomotive",
    inputs: [
      {item: I.electronicCircuit, amount: 10},
      {item: I.engineUnit, amount: 20},
      {item: I.steelPlate, amount: 30},
    ],
    outputs: [
      {item: I.locomotive, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 4000,
    order: [TRAINS, 5],
  },
  {
    prototypeName: "cargo-wagon",
    inputs: [
      {item: I.ironGear, amount: 10},
      {item: I.ironPlate, amount: 20},
      {item: I.steelPlate, amount: 20},
    ],
    outputs: [
      {item: I.cargoWagon, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 1000,
    order: [TRAINS, 6],
  },
  {
    prototypeName: "fluid-wagon",
    inputs: [
      {item: I.ironGear, amount: 10},
      {item: I.pipe, amount: 8},
      {item: I.steelPlate, amount: 16},
      {item: I.storageTank, amount: 1},
    ],
    outputs: [
      {item: I.fluidWagon, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 1500,
    order: [TRAINS, 7],
  },
  {
    prototypeName: "train-stop",
    inputs: [
      {item: I.electronicCircuit, amount: 5},
      {item: I.ironPlate, amount: 6},
      {item: I.ironStick, amount: 6},
      {item: I.steelPlate, amount: 3},
    ],
    outputs: [
      {item: I.trainStop, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [TRAINS, 2],
  },
  {
    prototypeName: "rail-signal",
    inputs: [
      {item: I.electronicCircuit, amount: 1},
      {item: I.ironPlate, amount: 5},
    ],
    outputs: [
      {item: I.railSignal, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [TRAINS, 3],
  },
  {
    prototypeName: "rail-chain-signal",
    inputs: [
      {item: I.electronicCircuit, amount: 1},
      {item: I.ironPlate, amount: 5},
    ],
    outputs: [
      {item: I.railChainSignal, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [TRAINS, 4],
  },
  {
    prototypeName: "radar",
    inputs: [
      {item: I.electronicCircuit, amount: 5},
      {item: I.ironGear, amount: 5},
      {item: I.ironPlate, amount: 10},
    ],
    outputs: [
      {item: I.radar, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [LOGIC, 2],
  },
  {
    prototypeName: "accumulator",
    inputs: [
      {item: I.battery, amount: 5},
      {item: I.ironPlate, amount: 2},
    ],
    outputs: [
      {item: I.accumulator, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 10000,
    order: [ELECTRIC, 5],
  },
  {
    prototypeName: "solar-panel",
    inputs: [
      {item: I.copperPlate, amount: 5},
      {item: I.electronicCircuit, amount: 15},
      {item: I.steelPlate, amount: 5},
    ],
    outputs: [
      {item: I.solarPanel, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 10000,
    order: [ELECTRIC, 6],
  },
  {
    prototypeName: "rocket-silo",
    inputs: [
      {item: I.concrete, amount: 1000},
      {item: I.electricEngineUnit, amount: 200},
      {item: I.pipe, amount: 100},
      {item: I.processingUnit, amount: 200},
      {item: I.steelPlate, amount: 1000},
    ],
    outputs: [
      {item: I.rocketSilo, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 30000,
    order: [PRODUCTION, 9],
  },
  {
    prototypeName: "concrete",
    inputs: [
      {item: I.ironOre, amount: 1},
      {item: I.stoneBrick, amount: 5},
      {item: I.water, amount: 100},
    ],
    outputs: [
      {item: I.concrete, amount: 10},
    ],
    entities: [NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 10000,
    order: [COMPONENT, 15],
  },
  {
    prototypeName: "hazard-concrete",
    inputs: [
      {item: I.concrete, amount: 10},
    ],
    outputs: [
      {item: I.hazardConcrete, amount: 10},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 250,
    order: [COMPONENT, 17],
  },
  {
    prototypeName: "refined-concrete",
    inputs: [
      {item: I.concrete, amount: 20},
      {item: I.ironStick, amount: 8},
      {item: I.steelPlate, amount: 1},
      {item: I.water, amount: 100},
    ],
    outputs: [
      {item: I.refinedConcrete, amount: 10},
    ],
    entities: [NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 15000,
    order: [COMPONENT, 16],
  },
  {
    prototypeName: "refined-hazard-concrete",
    inputs: [
      {item: I.refinedConcrete, amount: 10},
    ],
    outputs: [
      {item: I.refinedHazardConcrete, amount: 10},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 250,
    order: [COMPONENT, 17],
  },
  {
    prototypeName: "roboport",
    inputs: [
      {item: I.advancedCircuit, amount: 45},
      {item: I.ironGear, amount: 45},
      {item: I.steelPlate, amount: 45},
    ],
    outputs: [
      {item: I.roboport, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 5000,
    order: [STORAGE, 9],
  },
  {
    prototypeName: "storage-chest",
    inputs: [
      {item: I.advancedCircuit, amount: 1},
      {item: I.electronicCircuit, amount: 3},
      {item: I.steelChest, amount: 1},
    ],
    outputs: [
      {item: I.storageChest, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [STORAGE, 4],
  },
  {
    prototypeName: "passive-provider-chest",
    inputs: [
      {item: I.advancedCircuit, amount: 1},
      {item: I.electronicCircuit, amount: 3},
      {item: I.steelChest, amount: 1},
    ],
    outputs: [
      {item: I.passiveProviderChest, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [STORAGE, 5],
  },
  {
    prototypeName: "requester-chest",
    inputs: [
      {item: I.advancedCircuit, amount: 1},
      {item: I.electronicCircuit, amount: 3},
      {item: I.steelChest, amount: 1},
    ],
    outputs: [
      {item: I.requesterChest, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [STORAGE, 6],
  },
  {
    prototypeName: "active-provider-chest",
    inputs: [
      {item: I.advancedCircuit, amount: 1},
      {item: I.electronicCircuit, amount: 3},
      {item: I.steelChest, amount: 1},
    ],
    outputs: [
      {item: I.activeProviderChest, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [STORAGE, 7],
  },
  {
    prototypeName: "buffer-chest",
    inputs: [
      {item: I.advancedCircuit, amount: 1},
      {item: I.electronicCircuit, amount: 3},
      {item: I.steelChest, amount: 1},
    ],
    outputs: [
      {item: I.bufferChest, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [STORAGE, 8],
  },
  {
    prototypeName: "constant-combinator",
    inputs: [
      {item: I.copperCable, amount: 5},
      {item: I.electronicCircuit, amount: 2},
    ],
    outputs: [
      {item: I.constantCombinator, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [LOGIC, 3],
  },
  {
    prototypeName: "arithmetic-combinator",
    inputs: [
      {item: I.copperCable, amount: 5},
      {item: I.electronicCircuit, amount: 5},
    ],
    outputs: [
      {item: I.arithmeticCombinator, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [LOGIC, 4],
  },
  {
    prototypeName: "decider-combinator",
    inputs: [
      {item: I.copperCable, amount: 5},
      {item: I.electronicCircuit, amount: 5},
    ],
    outputs: [
      {item: I.deciderCombinator, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [LOGIC, 5],
  },
  {
    prototypeName: "power-switch",
    inputs: [
      {item: I.copperCable, amount: 5},
      {item: I.electronicCircuit, amount: 2},
      {item: I.ironPlate, amount: 5},
    ],
    outputs: [
      {item: I.powerSwitch, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 2000,
    order: [LOGIC, 6],
  },
  {
    prototypeName: "programmable-speaker",
    inputs: [
      {item: I.copperCable, amount: 5},
      {item: I.electronicCircuit, amount: 4},
      {item: I.ironPlate, amount: 3},
      {item: I.ironStick, amount: 4},
    ],
    outputs: [
      {item: I.programmableSpeaker, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 2000,
    order: [LOGIC, 7],
  },
  {
    prototypeName: "small-lamp",
    inputs: [
      {item: I.copperCable, amount: 3},
      {item: I.electronicCircuit, amount: 1},
      {item: I.ironPlate, amount: 1},
    ],
    outputs: [
      {item: I.lamp, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [LOGIC, 1],
  },
  {
    prototypeName: "centrifuge",
    inputs: [
      {item: I.advancedCircuit, amount: 100},
      {item: I.concrete, amount: 100},
      {item: I.ironGear, amount: 100},
      {item: I.steelPlate, amount: 50},
    ],
    outputs: [
      {item: I.centrifuge, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 4000,
    order: [PRODUCTION, 8],
  },
  {
    prototypeName: "nuclear-reactor",
    inputs: [
      {item: I.advancedCircuit, amount: 500},
      {item: I.concrete, amount: 500},
      {item: I.copperPlate, amount: 500},
      {item: I.steelPlate, amount: 500},
    ],
    outputs: [
      {item: I.nuclearReactor, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 8000,
    order: [ELECTRIC, 7],
  },
  {
    prototypeName: "heat-pipe",
    inputs: [
      {item: I.copperPlate, amount: 20},
      {item: I.steelPlate, amount: 10},
    ],
    outputs: [
      {item: I.heatPipe, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 1000,
    order: [ELECTRIC, 8],
  },
  {
    prototypeName: "heat-exchanger",
    inputs: [
      {item: I.copperPlate, amount: 100},
      {item: I.pipe, amount: 10},
      {item: I.steelPlate, amount: 10},
    ],
    outputs: [
      {item: I.heatExchanger, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 3000,
    order: [ELECTRIC, 9],
  },
  {
    prototypeName: "steam-turbine",
    inputs: [
      {item: I.copperPlate, amount: 50},
      {item: I.ironGear, amount: 50},
      {item: I.pipe, amount: 20},
    ],
    outputs: [
      {item: I.steamTurbine, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 3000,
    order: [ELECTRIC, 10],
  },
  {
    prototypeName: "bulk-inserter",
    inputs: [
      {item: I.advancedCircuit, amount: 1},
      {item: I.electronicCircuit, amount: 15},
      {item: I.fastInserter, amount: 1},
      {item: I.ironGear, amount: 15},
    ],
    outputs: [
      {item: I.bulkInserter, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 500,
    order: [LOGISTICS, 14],
  },
  {
    prototypeName: "electric-mining-drill",
    inputs: [
      {item: I.electronicCircuit, amount: 3},
      {item: I.ironGear, amount: 5},
      {item: I.ironPlate, amount: 10},
    ],
    outputs: [
      {item: I.electricMiningDrill, amount: 1},
    ],
    entities: [NATURAL.character, NAME.assemblingMachine1, NAME.assemblingMachine2, NAME.assemblingMachine3],
    duration: 2000,
    order: [PROCESSING, 2],
  },
  
  
  {
    prototypeName: "iron-ore-mining",
    inputs: [],
    outputs: [
      {item: I.ironOre, amount: 1},
    ],
    entities: [NAME.burnerDrill, NAME.electricMiningDrill],
    duration: 1000,
    order: [NONE, 1],
  },
  {
    prototypeName: "copper-ore-mining",
    inputs: [],
    outputs: [
      {item: I.copperOre, amount: 1},
    ],
    entities: [NAME.burnerDrill, NAME.electricMiningDrill],
    duration: 1000,
    order: [NONE, 2],
  },
  {
    prototypeName: "coal-mining",
    inputs: [],
    outputs: [
      {item: I.coal, amount: 1},
    ],
    entities: [NAME.burnerDrill, NAME.electricMiningDrill],
    duration: 1000,
    order: [NONE, 3],
  },
  {
    prototypeName: "stone-mining",
    inputs: [],
    outputs: [
      {item: I.stone, amount: 1},
    ],
    entities: [NAME.burnerDrill, NAME.electricMiningDrill],
    duration: 1000,
    order: [NONE, 4],
  },
  {
    prototypeName: "uranium-ore-mining",
    inputs: [
      {item: I.sulfuricAcid, amount: 1},
    ],
    outputs: [
      {item: I.uraniumOre, amount: 1},
    ],
    entities: [NAME.electricMiningDrill],
    duration: 2000,
    order: [NONE, 5],
  },
  {
    prototypeName: "iron-ore-mining",
    inputs: [],
    outputs: [
      {item: I.ironOre, amount: 1},
    ],
    entities: [NAME.burnerDrill, NAME.electricMiningDrill],
    duration: 1000,
    order: [NONE, 1],
  },
  {
    prototypeName: "water-pumping",
    inputs: [],
    outputs: [
      {item: I.water, amount: 1200 / 6},
    ],
    entities: [NAME.offshorePump],
    duration: 1000 / 6,
    order: [NONE, 6],
  },
  {
    prototypeName: "steam",
    inputs: [
      {item: I.water, amount: 6 / 6},
    ],
    outputs: [
      {item: I.steam, amount: 60 / 6},
    ],
    entities: [NAME.boiler],
    duration: 1000 / 6,
    order: [NONE, 7],
  },
  {
    prototypeName: "heat-steam",
    inputs: [
      {item: I.water, amount: 10.3 / 6},
    ],
    outputs: [
      {item: I.steam, amount: 103 / 6},
    ],
    entities: [NAME.heatExchanger],
    duration: 1000 / 6,
    order: [NONE, 8],
  },
  {
    prototypeName: "rocket-part",
    inputs: [
      {item: I.processingUnit, amount: 1},
      {item: I.lowDensityStructure, amount: 1},
      {item: I.rocketFuel, amount: 1},
    ],
    outputs: [],
    entities: [NAME.rocketSilo],
    duration: 1500,
    order: [NONE, 9],
  },
  {
    prototypeName: "rocket-science",
    inputs: [
      {item: I.satellite, amount: 1},
    ],
    outputs: [
      {item: I.spaceScience, amount: 1000},
    ],
    entities: [NAME.rocketSilo],
    duration: 0,
    order: [NONE, 10],
  },
];

export const FURNACE_FILTERS = RECIPES
    .filter(r => r.entities.includes(NAME.stoneFurnace))
    .map(r => r.inputs[0])
    .sort((a, b) => b - a);

export const PROTO_TO_RECIPE = new Map(
    RECIPES.map(r => [r.prototypeName, r]));

export const CHARACTER_CRAFTING = new Map(
    RECIPES.filter(r => r.entities.includes(NATURAL.character))
        .map(r => [r.outputs[0].item, r]));
export const ITEM_TO_PROTO = new Map(
    RECIPES.filter(r => r.outputs.length)
        .map(r => [r.outputs[0].item, r.prototypeName]));

export const RECIPE_GROUPS = RECIPES
    .reduce((groups, recipe) => {
      groups[recipe.order[0] - 1].push(recipe);
      return groups;
    }, Array.from({ length: MILITARY }, () => []))
    .map(group => group.sort((a, b) => a.order[1] - b.order[1]));

export const WATER_PUMPING_RECIPE =
    PROTO_TO_RECIPE.get("water-pumping");
export const BOILER_RECIPE =
    PROTO_TO_RECIPE.get("steam");
export const HEAT_EXCHANGER_RECIPE =
    PROTO_TO_RECIPE.get("heat-steam");
export const ROCKET_SILO_RECIPE =
    PROTO_TO_RECIPE.get("rocket-part");
export const ROCKET_SCIENCE_RECIPE =
    PROTO_TO_RECIPE.get("rocket-science");

