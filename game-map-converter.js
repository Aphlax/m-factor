import {GameMap, MAP} from './game-map.js';
import {World} from './world.js';
import {Character} from './character.js';
import {Chunk} from './chunk.js';
import {ENTITIES, PROTO_TO_NAME, NAME_TO_RECIPE_NAME} from './entity-definitions.js';
import {TYPE, ENERGY, STATE} from './entity-properties.js';
import {ITEMS, PROTO_TO_ITEM} from './item-definitions.js';
import {PROTO_TO_RECIPE, CHARACTER_CRAFTING} from './recipe-definitions.js';
import {TECHNOLOGIES} from './technology-definitions.js';
import {Random} from './utils.js';


function GMC() {
  
}

GMC.serializeWorld = function(world) {
  return {
    seed: world.seed,
    playTime: world.playTime,
    achievedVictory: world.achievedVictory,
    
    gameMap: GMC.serializeMap(world.gameMap),
    character: GMC.serializeCharacter(world.character),
    
    researchQueue: world.researchQueue.map(r => r.prototypeName),
    technologies: [...world.technologies.values()],
    researchProgress: [...world.researchProgress.entries()].flat(),
    
    productionRandom: world.productionRandom.getState(),
  };
};

GMC.serializeMap = function(gameMap) {
  const entities = [], chunks = [];
  for (let [cx, gameChunks] of gameMap.chunks.entries()) {
    for (let [cy, chunk] of gameChunks.entries()) {
      for (let entity of chunk.entities) {
        entities.push(GMC.serializeEntity(
            entities.length + 1, entity,
            /*blueprintOnly*/ false));
      }
      chunks.push({
        x: cx, y: cy,
        tiles: chunk.tiles,
        resources: chunk.resources,
        mapBlocks: chunk.mapBlocks,
        mapResources: chunk.mapResources,
        minimapBlocks: chunk.minimapBlocks,
        minimapResources: chunk.minimapResources,
      });
    }
  }
  const transportNetworkLanes =
      gameMap.transportNetwork.lanes
      .filter(lane => lane.belts.length)
      .map(lane => ({
        x: lane.belts[0].x,
        y: lane.belts[0].y,
        splitterLeft: lane.belts[0].type == TYPE.splitter ?
            lane.belts[0].data.leftOutLane == lane : undefined,
        minusFlow: lane.minusFlow,
        plusFlow: lane.plusFlow,
      }));
  const fluidNetworkChannels =
      gameMap.fluidNetwork.channels
      .filter(channel => channel.pipes.size)
      .map(channel => {
        const [pipe] = channel.pipes;
        return {
          x: pipe.x,
          y: pipe.y,
          fluid: channel.fluid,
          amount: channel.amount,
        };
      });
  const electricNetworkGrids =
      gameMap.electricNetwork.grids
      .filter(grid => grid.poles.size)
      .map(grid => {
        const [pole] = grid.poles;
        return {
          x: pole.x,
          y: pole.y,
          satisfaction: grid.satisfaction,
        };
      });
  const heatNetworkConduits =
      gameMap.heatNetwork.conduits
      .filter(conduit => conduit.parts.size)
      .map(conduit => {
        const [part] = conduit.parts;
        return {
          x: part.x,
          y: part.y,
          amount: conduit.amount,
          centerX: conduit.centerX,
          centerY: conduit.centerY,
        };
      });
  return {
    entities,
    chunks,
    transportNetworkLanes,
    fluidNetworkChannels,
    electricNetworkGrids,
    heatNetworkConduits,
    view: gameMap.view,
  };
};

GMC.serializeEntity = function(index, entity, blueprintOnly) {
  const def = ENTITIES.get(entity.name);
  return {
    entity_number: index,
    name: def.prototypeName,
    position: {
      x: Math.floor(entity.x + entity.width / 2),
      y: Math.floor(entity.y + entity.height / 2),
    },
    ...(def.rotatable || entity.type == TYPE.offshorePump ?
        {direction: entity.direction * 2} : {}),
    ...(entity.data.recipe ?
        {recipe: entity.data.recipe.prototypeName} : {}),
    ...(entity.type == TYPE.chest || entity.type == TYPE.logisticContainer ?
        {bar: entity.outputInventory.bar} : {}),
    ...(entity.type == TYPE.undergroundBelt ?
        {type: entity.data.undergroundUp ? "output" : "input"} : {}),
    ...(entity.type == TYPE.splitter ? {
        ...(entity.data.inputPriority ?
          {input_priority: ["left", "", "right"][entity.data.inputPriority + 1]} : {}),
        ...(entity.data.outputPriority ?
          {output_priority: ["left", "", "right"][entity.data.outputPriority + 1]} : {}),
        ...(entity.data.itemFilter ?
          {filter: ITEMS.get(entity.data.itemFilter).prototypeName} : {}),
      } : {}),
    ...(entity.type == TYPE.inserter && entity.data.itemFilters ? {
        filters: entity.data.itemFilters.map((item, i) =>
            ({item: ITEMS.get(item)?.prototypeName, index: i + 1})).filter(f => f.item),
        filter_mode: entity.data.filterMode ? "whitelist" : "blacklist"} : {}),
    
    // Non-blueprintable.
    ...(blueprintOnly ? {} : {
      isGhost: entity.isGhost,
      ...(entity.type == TYPE.inserter ||
          entity.type == TYPE.mine ||
          entity.type == TYPE.furnace ||
          entity.type == TYPE.assembler ||
          entity.type == TYPE.lab ||
          entity.type == TYPE.boiler ||
          entity.type == TYPE.generator ||
          entity.type == TYPE.rocketSilo ||
          entity.type == TYPE.reactor ? {
            animation: entity.animation,
            state: entity.state,
            nextUpdate: entity.nextUpdate,
            taskStart: entity.taskStart,
            taskEnd: entity.taskEnd,
            taskDuration: entity.taskDuration,
          } : {}),
      ...(entity.energySource == ENERGY.burner ||
          entity.energySource == ENERGY.windUp ||
          entity.energySource == ENERGY.heat ? {
            energyStored: entity.energyStored,
          } : {}),
      ...(entity.energySource == ENERGY.electric ? {
            animationSpeed: entity.animationSpeed,
          } : {}),
      ...(entity.inputInventory ? {inputInventory:
          GMC.serializeInventory(entity.inputInventory)} : {}),
      ...(entity.outputInventory && (entity.inputInventory !=
          entity.outputInventory) ? {outputInventory:
          GMC.serializeInventory(entity.outputInventory)} : {}),
      ...(entity.fuelInventory ? {fuelInventory:
          GMC.serializeInventory(entity.fuelInventory)} : {}),
      ...(entity.outputFluidTank ? {outputFluidTank:
          GMC.serializeFluidTank(entity.outputFluidTank)} : {}),
      ...(entity.inputFluidTank ? {inputFluidTank:
          GMC.serializeFluidTank(entity.inputFluidTank)} : {}),
      
      ...(entity.type == TYPE.belt ? {
          beltSideLoadMinusWait: entity.data.beltSideLoadMinusWait,
          beltSideLoadPlusWait: entity.data.beltSideLoadPlusWait} : {}),
      ...(entity.type == TYPE.inserter ?
          {inserterItem: entity.data.inserterItem} : {}),
      ...(entity.type == TYPE.mine ? {
          minePattern: entity.data.minePattern,
          minedResource: entity.data.minedResource} : {}),
      ...(entity.type == TYPE.rocketSilo ?
          {progress: entity.data.progress} : {}),
      ...(entity.type == TYPE.lab ?
          {tech: entity.data.tech?.prototypeName} : {}),
    }),
  };
};

GMC.serializeCharacter = function(character) {
  const chestIndex = [];
  for (let [item, chests] of character.chestIndex.entries()) {
    chestIndex.push([item, ...chests.flatMap(c => [c.x, c.y])]);
  }
  const craftingQueue = [];
  for (let {item, amount, autoPlace, output} of character.craftingQueue) {
    craftingQueue.push({item, amount, autoPlace, output});
  }
  return {
    inventory: GMC.serializeInventory(character.inventory),
    chestIndex,
    craftingQueue,
    craftingUpdate: character.craftingUpdate,
  };
};

GMC.serializeInventory = function(inventory) {
  return {
    items: inventory.items,
    amounts: inventory.amounts,
  };
};

GMC.serializeFluidTank = function(fluidTank) {
  return fluidTank.tanklets.map(tanklet => ({
    amount: tanklet.amount,
  }));
};

/////// DESERIALIZE ///////

const SPLITTER_PRIORITY = new Map([["left", -1], ["none", 0], ["right", 1]]);

GMC.deserializeWorld = function(w) {
  const world = new World();
  world.seed = w.seed,
  world.playTime = w.playTime,
  world.achievedVictory = w.achievedVictory,
  
  world.gameMap = GMC.deserializeMap(w.gameMap, w.seed),
  world.character = GMC.deserializeCharacter(w.character, world.gameMap),
  
  world.researchQueue = w.researchQueue
      .map(n => TECHNOLOGY.get(n));
  world.technologies = new Set(w.technologies);
  world.unlockedEntities = new Set(w.technologies
      .flatmap(n => TECHNOLOGIES.get(n).unlockEntities));
  world.unlockedRecipes = new Set(w.technologies
      .flatmap(n => {
        const tech = TECHNOLOGIES.get(n);
        return [...tech.unlockRecipes,
            ...tech.unlockEntities.map(entity => NAME_TO_RECIPE_NAME.get(entity))];
      }));
  world.researchProgress = new Map(
    Array.from({length: w.researchProgress.length / 2},
      (_, i) => w.researchProgress.slice(i * 2, i * 2 + 2)));
  
  
  world.productionRandom =
      Random.fromState(w.productionRandom);
  return world;
};

GMC.deserializeMap = function(map, seed) {
  const gameMap = new GameMap(seed, MAP.nauvis);
  Object.assign(gameMap.view, map.view);
  for (let c of map.chunks) {
    if (!gameMap.chunks.has(c.x)) {
      gameMap.chunks.set(c.x, new Map());
    }
    const chunk = new Chunk(c.x, c.y);
    Object.assign(chunk, c);
    gameMap.chunks.get(c.x).set(c.y, chunk);
  }
  for (let e of map.entities) {
    const entity = GMC.deserializeEntity(e);
    e.entity = gameMap.createEntity(entity, 0);
  }
  for (let e of map.entities) {
    // Separate loop to prevent connecting from changing timings.
    GMC.deserializeEntityCustomFields(e, e.entity);
  }
  for (let lane of map.transportNetworkLanes) {
    const belt = gameMap.getEntityAt(lane.x, lane.y);
    if (belt.type != TYPE.splitter) {
      if (belt != belt.data.lane.belts[0]) {
        // Circular lane, make it start at correct belt.
        gameMap.transportNetwork.lanes.push(
            belt.data.lane.split(belt, gameMap.transportNetwork.laneId++));
      }
      belt.data.lane.minusFlow.push(...lane.minusFlow);
      belt.data.lane.plusFlow.push(...lane.plusFlow);
    } else {
      const outLane = lane.splitterLeft ?
          belt.data.leftOutLane : belt.data.rightOutLane;
      outLane.minusFlow.push(...lane.minusFlow);
      outLane.plusFlow.push(...lane.plusFlow);
    }
  }
  for (let channel of map.fluidNetworkChannels) {
    const pipe = gameMap.getEntityAt(channel.x, channel.y);
    if (!pipe) continue;  // TODO: Remove when pipe placment fixed.
    pipe.data.channel.fluid = channel.fluid;
    pipe.data.channel.amount = channel.amount;
  }
  for (let grid of map.electricNetworkGrids) {
    const pole = gameMap.getEntityAt(grid.x, grid.y);
    pole.data.grid.satisfaction = grid.satisfaction;
  }
  for (let conduit of map.heatNetworkConduits) {
    const part = gameMap.getEntityAt(conduit.x, conduit.y);
    part.data.conduit.amount = conduit.amount;
    part.data.conduit.centerX = conduit.centerX;
    part.data.conduit.centerY = conduit.centerY;
  }
  return gameMap;
};

GMC.deserializeEntity = function(e) {
  const name = PROTO_TO_NAME.get(e.name);
  const def = ENTITIES.get(name);
  const direction = (e.direction ?? 0) / 2;
  const {width, height} = def.size ? def.size[direction] : def;
  const x = e.position.x - Math.floor(width / 2),
      y = e.position.y - Math.floor(height / 2);
  const isGhost = !!e.isGhost;
  
  const data = {
    ...((def.type == TYPE.chest || def.type == TYPE.logisticContainer) && e.bar ?
        {bar: e.bar} : {}),
    ...(def.type == TYPE.assembler && e.recipe ?
        {recipe: PROTO_TO_RECIPE.get(e.recipe)} : {}),
    ...(def.type == TYPE.undergroundBelt ?
        {undergroundUp: e.type == "output"} : {}),
    ...(def.type == TYPE.splitter ?
        {
          inputPriority: SPLITTER_PRIORITY.get(e.input_priority),
          outputPriority: SPLITTER_PRIORITY.get(e.output_priority),
          itemFilter: e.filter ? PROTO_TO_ITEM.get(e.filter).name : undefined,
        } : {}),
    ...(def.type == TYPE.inserter && e.filters ? {
        itemFilters: e.filters.reduce((arr, filter) => {
          arr[filter.index - 1] = PROTO_TO_ITEM.get(filter.item).name;
          return arr;
        }, []),
        filterMode: e.filter_mode == "whitelist"} : {}),
  };
  return {name, x, y, direction, isGhost, data};
};

GMC.deserializeEntityCustomFields = function(e, entity) {
  if (entity.type == TYPE.inserter ||
      entity.type == TYPE.mine ||
      entity.type == TYPE.furnace ||
      entity.type == TYPE.assembler ||
      entity.type == TYPE.rocketSilo ||
      entity.type == TYPE.lab ||
      entity.type == TYPE.boiler ||
      entity.type == TYPE.generator ||
      entity.type == TYPE.rocketSilo ||
      entity.type == TYPE.reactor) {
    entity.animation = e.animation;
    entity.state = e.state;
    entity.nextUpdate = e.nextUpdate;
    entity.taskStart = e.taskStart;
    entity.taskEnd = e.taskEnd;
    entity.taskDuration = e.taskDuration;
  }
  if (entity.energySource == ENERGY.burner ||
      entity.energySource == ENERGY.windUp ||
      entity.energySource == ENERGY.heat) {
    entity.energyStored = e.energyStored;
  }
  if (entity.energySource == ENERGY.electric) {
    entity.animationSpeed = e.animationSpeed;
  }
  if (e.inputInventory) {
    Object.assign(entity.inputInventory, e.inputInventory);
  }
  if (e.outputInventory &&
      entity.inputInventory != entity.outputInventory) {
    Object.assign(entity.outputInventory, e.outputInventory);
  }
  if (e.fuelInventory) {
    entity.fuelInventory.items.push(...e.fuelInventory.items);
    entity.fuelInventory.amounts.push(...e.fuelInventory.amounts);
  }
  if (e.outputFluidTank) {
    for (let i = 0; i < e.outputFluidTank.length; i++) {
      entity.outputFluidTank.tanklets[i].amount =
          e.outputFluidTank[i].amount;
    }
  }
  if (e.inputFluidTank) {
    for (let i = 0; i < e.inputFluidTank.length; i++) {
      entity.inputFluidTank.tanklets[i].amount =
          e.inputFluidTank[i].amount;
    }
  }
  if (entity.type == TYPE.furnace && e.recipe) {
    entity.data.recipe = PROTO_TO_RECIPE.get(e.recipe);
  }
  if (entity.state == STATE.running &&
      entity.data.workingAnimation) {
    entity.sprite = entity.data.workingAnimation;
  }
  if (entity.type == TYPE.belt) {
    entity.data.beltSideLoadMinusWait = e.beltSideLoadMinusWait;
    entity.data.beltSideLoadPlusWait = e.beltSideLoadPlusWait;
  }
  if (entity.type == TYPE.inserter) {
    entity.data.inserterItem = e.inserterItem;
  }
  if (entity.type == TYPE.mine) {
    entity.data.minePattern = e.minePattern;
    entity.data.minedResource = e.minedResource;
  }
  if (entity.type == TYPE.rocketSilo) {
    entity.data.progress = e.progress;
    const {recipe, science, rocketParts} = entity.data;
    if (entity.state == STATE.missingItem &&
        e.progress == rocketParts) {
      for (let i = 0; i < science.inputs.length; i++) {
        entity.inputInventory.filters
          [recipe.inputs.length + i].item = science.inputs[i].item;
      }
    }
  }
  if (entity.type == TYPE.lab) {
    entity.data.tech = TECHNOLOGIES.get(e.tech);
  }
};

GMC.deserializeCharacter = function(c, gameMap) {
  const character = new Character();
  Object.assign(character.inventory, c.inventory);
  for (let entry of c.chestIndex) {
    const chests = [];
    for (let i = 1; i < entry.length; i += 2) {
      const chest = gameMap.getEntityAt(entry[i], entry[i + 1]);
      if (!chest) continue;
      chests.push(chest);
    }
    character.chestIndex.set(entry[0], chests);
  }
  let autoPlaceCount = 0;
  for (let {item, amount, autoPlace, output} of c.craftingQueue) {
    const recipe = CHARACTER_CRAFTING.get(item);
    const duration = recipe.duration;
    const sprite = recipe.sprite ?? ITEMS.get(item).sprite;
    character.craftingQueue.push(
        {item, amount, duration, autoPlace, output, sprite});
    autoPlaceCount += autoPlace?.length ?? 0;
  }
  character.craftingUpdate = c.craftingUpdate;
  character.autoPlaceCount = autoPlaceCount;
  return character;
};

/////// BLUEPRINT ///////

GMC.toBlueprint = function(entities) {
  if (!entities.length) return;
  let x = entities[0].x, y = entities[0].y;
  for (let entity of entities) {
    if (entity.x < x) x = entity.x;
    if (entity.y < y) y = entity.y;
  }
  const bpEntities = [];
  for (let i = 0; i < entities.length; i++) {
    const entity = GMC.serializeEntity(i + 1,
        entities[i], /*blueprintOnly*/ true);
    entity.x -= x; entity.y -= y;
    bpEntities.push(entity);
  }
  return {blueprint: {
    entities: bpEntities,
  }};
};

GMC.entitiesFromBlueprint = function(bp, x = 0, y = 0, rotation = 0) {
  const entities = [];
  for (let bp of bp.blueprint.entities) {
    const entity = GMC.deserializeEntity(bp);
    const def = ENTITIES.get(entity.name);
    for (let i = 0; i < rotation; i++) {
      entity.direction = (entity.direction + 1) % 4;
      const width = (def.size ? def.size[direction] : def).width;
      const temp = entity.x;
      entity.x = -entity.y - width + 1;
      entity.y = temp;
    }
    entity.x += x; entity.y += y;
    entities.push(entity);
  }
  return entities;
};

GMC.toBpString = async function(blueprint) {
  const json = JSON.stringify(blueprint);
  
  const stream = Blob([json]).stream()
      .pipeThrough(new CompressionStream('deflate'));
  
  const buffer = await new Response(stream)
      .arrayBuffer();
  
  return btoa(String.fromCharCode(...new Uint8Array(buffer)));
};

GMC.fromBpString = async function(bpString) {
  const bytes = Uint8Array.from(atob(bpString), c => c.charCodeAt(0));
  
  const stream = new ReadableStream({
    start: ctr => {
      ctr.enqueue(bytes);
      ctr.close();
    }
  }).pipeThrough(new DecompressionStream('deflate'));
  
  const json = await new Response(stream).text();
  
  return JSON.parse(json);
};

export {GMC};
