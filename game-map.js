import {MapGenerator, TestGenerator} from './map-generator.js';
import {Chunk, SIZE} from './chunk.js';
import {MINIMAP_SCALE_BOUNDRY} from './game-map-input.js';
import {S} from './sprite-definitions.js';
import {NAME, TYPE, STATE, MAX_SIZE, MAX_LOGISTIC_CONNECTION, MAX_UNDERGROUND_CONNECTION, ENERGY, DIRECTIONS, COLOR, MAX_WIRE_REACH, MAX_SHADOW, MAX_ELECTRIC_SUPPLY, MAX_TREE_SIZE, SMOKE_TYPE} from './entity-properties.js';
import {ENTITIES, NAME_TO_ITEM} from './entity-definitions.js';
import {Entity} from './entity.js';
import {TransportNetwork} from './transport-network.js';
import {FluidNetwork} from './fluid-network.js';
import {ElectricNetwork} from './electric-network.js';
import {HeatNetwork} from './heat-network.js';
import {SETTINGS} from './storage.js';
import {Random} from './utils.js';

export const MAP = {
  nauvis: 0,
  test: 1,
};

function GameMap(seed, type) {
  this.world = undefined;
  this.mapGenerator = type == MAP.test ?
      new TestGenerator() :
      new MapGenerator(seed);
  this.view = {};
  this.chunks = new Map(); // 2-D map of coordinate -> chunk
  this.chunkGenerationQueue = [];
  this.particlePool = [];
  this.particles = [];
  
  this.transportNetwork = new TransportNetwork();
  this.fluidNetwork = new FluidNetwork();
  this.electricNetwork = new ElectricNetwork();
  this.heatNetwork = new HeatNetwork();
}

GameMap.prototype.initialize = function(world) {
  this.world = world;
  this.mapGenerator.initialize();
};

GameMap.prototype.setViewFromCanvas = function(canvas) {
  this.view.width = canvas.width;
  this.view.height = canvas.height;
  return this.centerView(0, 0);
};

GameMap.prototype.centerView = function(x, y, scale = 24) {
  this.view.x = Math.floor(x * scale - this.view.width / 2);
  this.view.y = Math.floor(y * scale - this.view.height / 2);
  this.view.scale = scale;
  return this;
};

GameMap.prototype.update = function(time, dt) {
  const timestampBegin = performance.now();
  this.transportNetwork.update(time, dt);
  const timestampBelts = performance.now();
  window.timeBelts = timestampBelts - timestampBegin;
  this.fluidNetwork.update(time, dt);
  const timestampFluids = performance.now();
  window.timeFluids = timestampFluids - timestampBelts;
  this.electricNetwork.update(time, dt);
  const timestampElectric = performance.now();
  window.timeElectric = timestampElectric - timestampFluids;
  this.heatNetwork.update(time, dt);
  const timestampHeat = performance.now();
  window.timeHeat = timestampHeat - timestampElectric;
  for (let chunks of this.chunks.values()) {
    for (let chunk of chunks.values()) {
      for (let entity of chunk.entities) {
        if (entity.isGhost ||
            entity.type == TYPE.belt ||
            entity.type == TYPE.chest ||
            entity.type == TYPE.pipe ||
            entity.type == TYPE.electricPole ||
            entity.type == TYPE.undergroundBelt ||
            entity.type == TYPE.pipeToGround ||
            entity.type == TYPE.rail ||
            entity.type == TYPE.trainStop ||
            entity.type == TYPE.railSignal ||
            entity.type == TYPE.logisticContainer ||
            entity.type == TYPE.roboport ||
            entity.type == TYPE.constantCombinator ||
            entity.type == TYPE.heatPipe ||
            time < entity.nextUpdate) continue;
        entity.update(this, time);
      }
      let expired = 0;
      for (let i = 0; i < chunk.particles.length; i++) {
        const p = chunk.particles[i];
        if (p.startTime + p.duration < time) {
          this.particlePool.push(p);
          expired++;
        } else if (expired) {
          chunk.particles[i - expired] = p;
        }
      }
      if (expired) {
        chunk.particles.length -= expired;
      }
    }
  }
  let expired = 0;
  for (let i = 0; i < this.particles.length; i++) {
    const p = this.particles[i];
    if (p.startTime + p.duration < time) {
      this.particlePool.push(p);
      expired++;
    } else if (expired) {
      this.particles[i - expired] = p;
    }
  }
  if (expired) {
    this.particles.length -= expired;
  }
  const timestampEntities = performance.now();
  window.timeEntities = timestampEntities - timestampHeat;
  
  // Generate missing chunks.
  const {x: vx, y: vy, width: vw, height: vh, scale: s} = this.view;
  const size = SIZE * s, q = this.chunkGenerationQueue;
  if (s >= MINIMAP_SCALE_BOUNDRY) {
    const vcx = Math.floor(vx / size),
        vcy = Math.floor(vy / size);
    for (let x = 0; x <= Math.ceil(vw / size); x++) {
      yLoop:
      for (let y = 0; y <= Math.ceil(vh / size); y++) {
        const cx = vcx + x, cy = vcy + y;
        if (this.chunks.has(cx) && this.chunks.get(cx).has(cy)) continue;
        for (let i = 0; i < q.length; i += 2) {
          if (q[i] == cx && q[i + 1] == cy) continue yLoop;
        }
        q.push(cx, cy);
      }
    }
  }
  if (q.length) {
    let dist = Infinity, index;
    const cvx = (vx + vw / 2 - 0.5) / size,
        cvy = (vy + vh / 2 - 0.5) / size;
    for (let i = 0; i < q.length; i += 2) {
      if ((q[i] + 1) * size < vx || q[i] * size > vx + vw ||
          (q[i + 1] + 1) * size < vy || q[i + 1] * size > vy + vh) {
        q.splice(i, 2);
        i -= 2;
        continue;
      }
      const d = (q[i] - cvx)**2 + (q[i + 1] - cvy)**2;
      if (d > dist) continue;
      dist = d;
      index = i;
    }
    this.generateChunk(q[index], q[index + 1]);
    q.splice(index, 2);
  }
  const timestampMapGen = performance.now();
  window.timeMapGen = timestampMapGen - timestampEntities;
};

GameMap.prototype.drawGround = function(ctx, time) {
  const size = SIZE * this.view.scale;
  const before = window.numberImageDraws;
  for (let [x, chunks] of this.chunks.entries()) {
    if ((x + 1) * size <= this.view.x) continue;
    if (x * size > this.view.width + this.view.x) continue;
    for (let [y, chunk] of chunks.entries()) {
  	if ((y + 1) * size <= this.view.y) continue;
      if (y * size > this.view.height + this.view.y) continue;
      chunk.drawTerrain(ctx, this.view);
    }
  }
  for (let [x, chunks] of this.chunks.entries()) {
    if ((x + 1) * size <= this.view.x - 0.5 * this.view.scale) continue;
    if (x * size > this.view.width + this.view.x + 0.5 * this.view.scale) continue;
    for (let [y, chunk] of chunks.entries()) {
  	if ((y + 1) * size <= this.view.y - 0.5 * this.view.scale) continue;
      if (y * size > this.view.height + this.view.y + 0.5 * this.view.scale) continue;
      chunk.drawResources(ctx, this.view);
    }
  }
  window.numberGroundDraws = window.numberImageDraws - before;
}

GameMap.prototype.draw = function(ctx, time) {
  const size = SIZE * this.view.scale;
  const countBeforeEntities = window.numberImageDraws;
  for (let [x, chunks] of this.chunks.entries()) {
    if ((x + 1) * size <= this.view.x - this.view.scale * MAX_SIZE) continue;
    if (x * size > this.view.width + this.view.x) continue;
    for (let [y, chunk] of chunks.entries()) {
  	if ((y + 1) * size <= this.view.y - this.view.scale * MAX_SIZE) continue;
      if (y * size > this.view.height + this.view.y) continue;
      for (let entity of chunk.entities) {
        if (entity.type == TYPE.belt ||
            entity.type == TYPE.undergroundBelt ||
            entity.type == TYPE.splitter) {
          entity.drawBelt(ctx, this.view, time);
        }
      }
    }
  }
  const countBeforeItems = window.numberImageDraws;
  this.transportNetwork.draw(ctx, this.view);
  window.numberItemDraws = window.numberImageDraws - countBeforeItems;
  ctx.globalAlpha = 0.5;
  for (let [x, chunks] of this.chunks.entries()) {
    if ((x + 1) * size <= this.view.x - this.view.scale * MAX_TREE_SIZE) continue;
    if (x * size > this.view.width + this.view.x) continue;
    for (let [y, chunk] of chunks.entries()) {
  	if ((y + 1) * size <= this.view.y - this.view.scale * 2) continue;
      if (y * size > this.view.height + this.view.y + 1 * this.view.scale) continue;
      chunk.drawTrees(ctx, this.view, /*shadow*/ 1);
    }
  }
  for (let [x, chunks] of this.chunks.entries()) {
    if ((x + 1) * size <= this.view.x - this.view.scale * (MAX_SIZE + MAX_SHADOW)) continue;
    if (x * size > this.view.width + this.view.x) continue;
    for (let [y, chunk] of chunks.entries()) {
  	if ((y + 1) * size <= this.view.y - this.view.scale * MAX_SIZE) continue;
      if (y * size > this.view.height + this.view.y + 1 * this.view.scale) continue;
      for (let entity of chunk.entities) {
        if (!entity.spriteShadow) continue;
        if (entity.type == TYPE.rail) {
          ctx.globalAlpha = 1;
        }
        entity.drawShadow(ctx, this.view, time);
        if (entity.type == TYPE.rail) {
          ctx.globalAlpha = 0.5;
        }
      }
    }
  }
  for (let [x, chunks] of this.chunks.entries()) {
    if ((x + 1) * size <= this.view.x - (MAX_WIRE_REACH + MAX_SHADOW) * this.view.scale) continue;
    if (x * size > this.view.width + this.view.x + (MAX_WIRE_REACH - MAX_SHADOW) * this.view.scale) continue;
    for (let [y, chunk] of chunks.entries()) {
  	if ((y + 1) * size <= this.view.y - MAX_WIRE_REACH * this.view.scale) continue;
      if (y * size > this.view.height + this.view.y + MAX_WIRE_REACH * this.view.scale) continue;
      for (let entity of chunk.entities) {
        if (entity.type == TYPE.electricPole) {
          entity.drawWireConnections(ctx, this.view, /* shadow */ true);
        }
      }
    }
  }
  ctx.globalAlpha = 1;
  for (let [x, chunks] of this.chunks.entries()) {
    if ((x + 1) * size <= this.view.x - this.view.scale * MAX_SIZE) continue;
    if (x * size > this.view.width + this.view.x) continue;
    for (let [y, chunk] of chunks.entries()) {
  	if ((y + 1) * size <= this.view.y - this.view.scale * MAX_SIZE) continue;
      if (y * size > this.view.height + this.view.y + 1 * this.view.scale) continue;
      for (let entity of chunk.entities) {
        if (entity.type == TYPE.belt) continue;
        const pipeCaps =
            entity.name == NAME.pipeToGround ||
            entity.name == NAME.storageTank ||
            entity.inputFluidTank ||
            entity.outputFluidTank;
        if (pipeCaps) {
          entity.drawPipeCaps(ctx, this.view, /*below*/ true);
        }
        entity.draw(ctx, this.view, time);
        if (pipeCaps) {
          entity.drawPipeCaps(ctx, this.view, /*below*/ false);
        }
        if (entity.type == TYPE.rocketSilo) {
          entity.drawRocketSilo(ctx, this.view, time)
        }
        if (!SETTINGS.altMode) continue;
        if ((entity.type == TYPE.furnace ||
            entity.type == TYPE.assembler) &&
            entity.data.recipe) {
          entity.drawRecipe(ctx, this.view, entity.data.recipe);
        }
        if (entity.type == TYPE.splitter &&
            entity.data.itemFilter) {
          entity.drawSplitterFilter(ctx, this.view);
        }
      }
    }
  }
  for (let [x, chunks] of this.chunks.entries()) {
    if ((x + 1) * size <= this.view.x - 1 * this.view.scale) continue;
    if (x * size > this.view.width + this.view.x + 1 * this.view.scale) continue;
    for (let [y, chunk] of chunks.entries()) {
  	if ((y + 1) * size <= this.view.y - 1 * this.view.scale) continue;
      if (y * size > this.view.height + this.view.y + 1 * this.view.scale) continue;
      for (let entity of chunk.entities) {
        if (entity.type == TYPE.inserter) {
          entity.drawInserterHand(ctx, this.view, time);
        }
      }
    }
  }
  for (let [x, chunks] of this.chunks.entries()) {
    if ((x + 1) * size <= this.view.x - MAX_WIRE_REACH * this.view.scale) continue;
    if (x * size > this.view.width + this.view.x + MAX_WIRE_REACH * this.view.scale) continue;
    for (let [y, chunk] of chunks.entries()) {
  	if ((y + 1) * size <= this.view.y - MAX_WIRE_REACH * this.view.scale) continue;
      if (y * size > this.view.height + this.view.y + MAX_WIRE_REACH * this.view.scale) continue;
      for (let entity of chunk.entities) {
        if (entity.type == TYPE.electricPole) {
          entity.drawWireConnections(ctx, this.view);
        }
      }
    }
  }
  for (let [x, chunks] of this.chunks.entries()) {
    if ((x + 1) * size <= this.view.x - this.view.scale * 2) continue;
    if (x * size > this.view.width + this.view.x) continue;
    for (let [y, chunk] of chunks.entries()) {
  	if ((y + 1) * size <= this.view.y - this.view.scale * 2) continue;
      if (y * size > this.view.height + this.view.y + MAX_TREE_SIZE * this.view.scale) continue;
      chunk.drawTrees(ctx, this.view, /*shadow*/ 0);
    }
  }
  window.numberEntityDraws = window.numberImageDraws -
      countBeforeEntities - window.numberItemDraws;
  this.fluidNetwork.draw(ctx, this.view);
  this.heatNetwork.draw(ctx, this.view);
  this.electricNetwork.draw(ctx, this.view);
  const countBeforeParticles = window.numberImageDraws;
  for (let [x, chunks] of this.chunks.entries()) {
    if ((x + 1) * size <= this.view.x - this.view.scale * 7) continue;
    if (x * size > this.view.width + this.view.x) continue;
    for (let [y, chunk] of chunks.entries()) {
  	if ((y + 1) * size <= this.view.y - this.view.scale * 7) continue;
      if (y * size > this.view.height + this.view.y + this.view.scale * 7) continue;
      chunk.drawParticles(ctx, this.view, time);
    }
  }
  Chunk.prototype.drawParticles.call(this, ctx, this.view, time);
  window.numberParticleDraws = window.numberImageDraws - countBeforeParticles;
};

GameMap.prototype.drawMap = function(ctx) {
  const {x: vx, y: vy, width: vw, height: vh, scale: s} = this.view;
  const size = SIZE * s;
  for (let [x, chunks] of this.chunks.entries()) {
    if ((x + 1) * size <= vx || x * size > vx + vw) continue;
    for (let [y, chunk] of chunks.entries()) {
      if ((y + 1) * size <= vy || y * size > vy + vh) continue;
      chunk.drawMap(ctx, this.view);
    }
  }
  this.transportNetwork.drawMap(ctx, this.view);
  let lastColor = undefined, countDraws = 0;
  for (let [x, chunks] of this.chunks.entries()) {
    if ((x + 1) * size <= vx - s || x * size > vx + vw + s) continue;
    for (let [y, chunk] of chunks.entries()) {
  	if ((y + 1) * size <= vy - s || y * size > vy + vh + s) continue;
      for (let {type, x: ex, y: ey, width, height, mapColor, isGhost} of chunk.entities) {
        if (((type == TYPE.belt ||
            type == TYPE.undergroundBelt) && !isGhost) ||
            (s < MINIMAP_SCALE_BOUNDRY &&
            (type == TYPE.belt ||
            type == TYPE.undergroundBelt ||
            type == TYPE.chest ||
            type == TYPE.inserter ||
            (type == TYPE.electricPole && width == 1) ||
            type == TYPE.undergroundBelt ||
            type == TYPE.splitter ||
            (type == TYPE.pipe && width == 1) ||
            type == TYPE.pipeToGround ||
            type == TYPE.logisticContainer ||
            type == TYPE.heatPipe))) continue;
        const color = isGhost ? COLOR.ghostMap : mapColor;
        if (color != lastColor) {
          ctx.fillStyle = lastColor = color;
        }
        ctx.fillRect(Math.floor(ex * s - vx), Math.floor(ey * s - vy),
            Math.ceil(width * s), Math.ceil(height * s));
        countDraws++;
      }
    }
  }
  window.numberOtherDraws += countDraws;
  window.numberGroundDraws = 0;
  window.numberItemDraws = 0;
  window.numberEntityDraws = 0;
  window.numberParticleDraws = 0;
};

GameMap.prototype.createEntity = function({name, x, y, direction, isGhost, data}, time) {
  const cx = Math.floor(x / SIZE);
  const cy = Math.floor(y / SIZE);
  if (!this.chunks.has(cx) || !this.chunks.get(cx).has(cy))
    this.generateChunk(cx, cy);
  
  time = time ?? this.world.playTime;
  const entity = new Entity().setup(name, x, y, direction, isGhost, time, data);
  
  const entities = this.chunks.get(cx).get(cy).entities;
  const i = entities.findIndex(e => e.y >= y && (e.y > y || e.x > x));
  entities.splice(i, 0, entity);
  
  if (this.connectEntity(entity, time)) {
    return undefined;
  }
  
  return entity;
};

GameMap.prototype.createEntities = function(entities, x = 0, y = 0, time) {
  for (let ent of entities) {
    const entity = {...ent, x: ent.x + x, y: ent.y + y};
    this.createEntity(entity, time);
  }
};

GameMap.prototype.playerCreateEntity = function(entity, time) {
  const def = ENTITIES.get(entity.name);
  if (!this.canPlace(entity)) return;
  const character = this.world.character;
  entity.isGhost = character.getItemCount(def.item) < 1;
  const result = this.createEntity(entity, time);
  if (result) {
    if (!entity.isGhost) {
      character.extractItem(def.item);
    } else {
      character.craftItem(def.item, entity);
    }
  }
  return result;
};

GameMap.prototype.playerCreateEntities = function(entities, x = 0, y = 0, time) {
  for (let ent of entities) {
    const entity = {...ent, x: ent.x + x, y: ent.y + y};
    this.playerCreateEntity(entity, time);
  }
};

GameMap.prototype.deleteEntity = function(entity, time) {
  if (!entity) return;
  const cx = Math.floor(entity.x / SIZE);
  const cy = Math.floor(entity.y / SIZE);
  const entities = this.chunks.get(cx).get(cy).entities;
  const index = entities.indexOf(entity);
  if (index == -1) return;
  entities.splice(index, 1);
  
  time = time ?? this.world.playTime;
  this.disconnectEntity(entity, time);
};

GameMap.prototype.deleteEntities = function(entities, time) {
  for (let entity of entities) {
    this.deleteEntity(entity, time);
  }
};

GameMap.prototype.playerDeleteEntity = function(entity, time) {
  this.deleteEntity(entity, time);
  if (entity.isGhost) return;
  const character = this.world.character;
  const def = ENTITIES.get(entity.name);
  character.insertItem(def.item);
};

GameMap.prototype.replaceGhost = function(entity, time) {
  const ghost = this.getEntityAt(entity.x, entity.y);
  if (!ghost || ghost.x != entity.x || ghost.y != entity.y ||
      ghost.direction != entity.direction ||
      ghost.name != entity.name || !ghost.isGhost)
    return;
  if (!this.canPlace(entity, ghost)) return;
  this.deleteEntity(ghost, time);
  entity.isGhost = false;
  return this.createEntity(entity, time);
};

GameMap.prototype.playerReplaceGhost = function(entity, time) {
  const ghost = this.getEntityAt(entity.x, entity.y);
  if (!ghost || ghost.x != entity.x || ghost.y != entity.y ||
      ghost.direction != entity.direction ||
      ghost.name != entity.name || !ghost.isGhost)
    return;
  if (!this.canPlace(entity, ghost)) return;
  const def = ENTITIES.get(entity.name);
  const character = this.world.character;
  if (character.getItemCount(def.item) < 1) {
    character.craftItem(def.item, entity);
  } else {
    this.deleteEntity(ghost, time);
    entity.isGhost = false;
    this.createEntity(entity, time);
    character.extractItem(def.item);
  }
};

GameMap.prototype.canPlace = function(entity, ignoredEntity) {
  const def = ENTITIES.get(entity.name);
  if (!def) throw new Error('Unknown entity: ' + JSON.stringify(entity));
  const {x, y, direction} = entity;
  const {width, height} = def.size ? def.size[direction] : def;
  if (def.type != TYPE.offshorePump) {
    for (let i = 0; i < width; i++) {
      for (let j = 0; j < height; j++) {
        if (this.getTerrainAt(x + i, y + j) >= S.water) {
          return false;
        }
      }
    }
  } else {
    const xb = direction == 3 ? x + 1 : x;
    const yb = direction == 0 ? y + 1 : y;
    const {dx, dy} = DIRECTIONS[direction];
    const px = -dy, py = dx;
    for (let d = -1; d <= 1; d++) {
      if (this.getTerrainAt(xb + d * px, yb + d * py) < S.water ||
          this.getTerrainAt(xb + dx + d * px, yb + dy + d * py) >= S.water)
        return false;
    }
  }
  const cx1 = Math.floor((x - MAX_SIZE) / SIZE);
  const cx2 = Math.floor((x + width - 1) / SIZE);
  const cy1 = Math.floor((y - MAX_SIZE) / SIZE);
  const cy2 = Math.floor((y + height - 1) / SIZE);
  for (let i = cx1; i <= cx2; i++) {
    if (!this.chunks.has(i)) {
      if (i == cx1 && cx1 != Math.floor(x / SIZE))
        continue;
      return false;
    }
    for (let j = cy1; j <= cy2; j++) {
      if (!this.chunks.get(i).has(j)) {
        if (j == cy1 && cy1 != Math.floor(y / SIZE))
          continue;
        return false;
      }
      const chunk = this.chunks.get(i).get(j);
      for (let entity of chunk.entities) {
        if (entity == ignoredEntity) continue;
        if (x + width > entity.x && x < entity.x + entity.width &&
            y + height > entity.y && y < entity.y + entity.height)
          return false;
      }
      for (let {x: tx, y: ty} of chunk.trees) {
        if (x + width > tx && x < tx + 1 &&
            y + height > ty && y < ty + 1)
          return false;
      }
    }
  }
  return true;
};

GameMap.prototype.getEntityAt = function(x, y) {
  const cx1 = Math.floor((x - MAX_SIZE) / SIZE);
  const cx2 = Math.floor(x / SIZE);
  const cy1 = Math.floor((y - MAX_SIZE) / SIZE);
  const cy2 = Math.floor(y / SIZE);
  for (let i = cx1; i <= cx2; i++) {
    if (!this.chunks.has(i)) continue;
    const chunks = this.chunks.get(i);
    for (let j = cy1; j <= cy2; j++) {
      if (!chunks.has(j)) continue;
      for (let entity of chunks.get(j).entities) {
        if (x >= entity.x && x < entity.x + entity.width &&
            y >= entity.y && y < entity.y + entity.height)
          return entity;
      }
    }
  }
  return undefined;
};

GameMap.prototype.getEntitiesIn = function(x, y, width, height, entityType) {
  const cx1 = Math.floor((x - MAX_SIZE) / SIZE);
  const cx2 = Math.floor((x + width) / SIZE);
  const cy1 = Math.floor((y - MAX_SIZE) / SIZE);
  const cy2 = Math.floor((y + height) / SIZE);
  const result = []; // Oh no.
  for (let i = cx1; i <= cx2; i++) {
    if (!this.chunks.has(i)) continue;
    const chunks = this.chunks.get(i);
    for (let j = cy1; j <= cy2; j++) {
      if (!chunks.has(j)) continue;
      for (let entity of chunks.get(j).entities) {
        if (entityType && entity.type != entityType)
          continue;
        if (x + width <= entity.x || x >= entity.x + entity.width ||
            y + height <= entity.y || y >= entity.y + entity.height)
          continue;
        result.push(entity);
      }
    }
  }
  return result;
};

GameMap.prototype.touchEntities = function(type, state, time) {
  for (let [x, chunks] of this.chunks.entries()) {
    for (let [y, chunk] of chunks.entries()) {
  	  for (let entity of chunk.entities) {
        if (entity.type == type && entity.state == state) {
          entity.nextUpdate = time;
        }
      }
    }
  }
};

GameMap.prototype.connectEntity = function(entity, time) {
  const isPole = entity.type == TYPE.electricPole;
  const isElectric = isPole ||
      entity.energySource == ENERGY.electric ||
      entity.type == TYPE.generator;
  const isUnderground = entity.type == TYPE.undergroundBelt ||
      entity.type == TYPE.pipeToGround;
  const l = MAX_LOGISTIC_CONNECTION;
  const r = Math.max(l,
      isElectric ? MAX_ELECTRIC_SUPPLY : 0,
      isUnderground ? entity.data.maxUndergroundGap + 1 : 0,
      isPole ? entity.data.wireReach : 0);
  const poleConnections = isPole ? [] : undefined;
  const cx1 = Math.floor((entity.x - r - MAX_SIZE) / SIZE);
  const cx2 = Math.floor((entity.x + entity.width + r - 1) / SIZE);
  const cy1 = Math.floor((entity.y - r - MAX_SIZE) / SIZE);
  const cy2 = Math.floor((entity.y + entity.height + r - 1) / SIZE);
  for (let i = cx1; i <= cx2; i++) {
    if (!this.chunks.has(i)) continue;
    const chunks = this.chunks.get(i);
    for (let j = cy1; j <= cy2; j++) {
      if (!chunks.has(j)) continue;
      for (let other of chunks.get(j).entities) {
        if (other == entity) continue;
        if (((entity.type == TYPE.electricPole &&
            (other.energySource == ENERGY.electric ||
            other.type == TYPE.generator)) ||
            ((entity.energySource == ENERGY.electric ||
            entity.type == TYPE.generator) &&
            other.type == TYPE.electricPole)) &&
            !entity.isGhost && !other.isGhost) {
          const pole = entity.type == TYPE.electricPole ? entity : other;
          const dist = pole.data.powerSupplyArea;
          if (!(entity.x + entity.width + dist > other.x &&
              entity.x - dist < other.x + other.width &&
              entity.y + entity.height + dist > other.y &&
              entity.y - dist < other.y + other.height))
            continue;
          entity.electricConnections.push(other);
          other.electricConnections.push(entity);
          continue;
        }
        if (isPole && other.type == TYPE.electricPole) {
          poleConnections.push(other);
        }
        if (entity.type == TYPE.undergroundBelt &&
            other.type == TYPE.undergroundBelt &&
            (entity.x == other.x || entity.y == other.y)) {
          entity.connectUndergroundBelt(other, this.transportNetwork);
        }
        if (entity.type == TYPE.pipeToGround &&
            other.type == TYPE.pipeToGround &&
            (entity.x == other.x || entity.y == other.y)) {
          entity.connectPipeToGround(other, this.fluidNetwork);
        }
        // From here on only check for logistic (short) connections.
        if (!(entity.x + entity.width > other.x && entity.x < other.x + other.width &&
            entity.y + entity.height + l > other.y && entity.y - l < other.y + other.height) &&
            !(entity.x + entity.width + l > other.x && entity.x - l < other.x + other.width &&
            entity.y + entity.height > other.y && entity.y < other.y + other.height))
          continue;
        if ((entity.type == TYPE.belt ||
            entity.type == TYPE.undergroundBelt ||
            entity.type == TYPE.splitter) &&
            (other.type == TYPE.belt ||
            other.type == TYPE.undergroundBelt ||
            other.type == TYPE.splitter)) {
          if (Math.abs(entity.x - other.x) + Math.abs(entity.y - other.y) == 1 ||
              entity.type == TYPE.splitter ||
              other.type == TYPE.splitter) {
            if (entity.connectBelt(other, this.transportNetwork)) {
              entity.updateBeltSprites();
              other.updateBeltSprites();
            }
          }
        }
        if (entity.data.pipeConnections && other.data.pipeConnections) {
          if (entity.connectPipe(other)) {
            entity.updatePipeSprites();
            other.updatePipeSprites();
          }
        }
        if (entity.data.heatConnections && other.data.heatConnections) {
          entity.connectHeat(other);
        }
        if (entity.type == TYPE.inserter && !entity.isGhost && !other.isGhost) {
          entity.connectInserter(other, time);
        }
        if (other.type == TYPE.inserter && !entity.isGhost && !other.isGhost) {
          other.connectInserter(entity, time);
        }
        if (entity.type == TYPE.mine && !entity.isGhost && !other.isGhost) {
          entity.connectMine(other, time);
        }
        if (other.type == TYPE.mine && !entity.isGhost && !other.isGhost) {
          other.connectMine(entity, time);
        }
        
        if (entity.data.pipeConnections && other.outputFluidTank) {
          if (other.connectFluidOutput(entity)) {
            this.deleteEntity(entity);
            return true;
          }
        }
        if (other.data.pipeConnections && entity.outputFluidTank) {
          if (entity.connectFluidOutput(other)) {
            this.deleteEntity(entity);
            return true;
          }
        }
        if (entity.data.pipeConnections && other.inputFluidTank) {
          if (other.connectFluidInput(entity)) {
            this.deleteEntity(entity);
            return true;
          }
        }
        if (other.data.pipeConnections && entity.inputFluidTank) {
          if (entity.connectFluidInput(other)) {
            this.deleteEntity(entity);
            return true;
          }
        }
      }
    }
  }
  if ((entity.type == TYPE.belt ||
      entity.type == TYPE.undergroundBelt ||
      entity.type == TYPE.splitter) && !entity.isGhost) {
    this.transportNetwork.addBelt(entity);
  }
  if (entity.data.pipeConnections && !entity.isGhost) {
    if (this.fluidNetwork.addPipe(entity)) {
      this.deleteEntity(entity);
      return true;
    }
  }
  if (entity.data.heatConnections && !entity.isGhost) {
    this.heatNetwork.addPart(entity);
  }
  if (isPole) {
    this.electricNetwork.addPole(entity, poleConnections, time);
    for (let other of entity.electricConnections) {
      if (other.energySource == ENERGY.electric) {
        this.electricNetwork.modifyConsumer(other, time);
      }
      if (other.type == TYPE.generator) {
        this.electricNetwork.modifyGenerator(other);
      }
    }
  }
  if (entity.energySource == ENERGY.electric && !entity.isGhost) {
    this.electricNetwork.modifyConsumer(entity, time);
  }
  if (entity.type == TYPE.generator && !entity.isGhost) {
    this.electricNetwork.modifyGenerator(entity);
  }
  if (entity.type == TYPE.mine && !entity.isGhost) {
    entity.connectResources(this);
  }
};

GameMap.prototype.disconnectEntity = function(entity, time) {
  entity.inputEntities.forEach(other =>
      other.outputEntities.splice(other.outputEntities.indexOf(entity), 1));
  entity.outputEntities.forEach(other =>
      other.inputEntities.splice(other.inputEntities.indexOf(entity), 1));
  entity.electricConnections.forEach(other =>
      other.electricConnections.splice(other.electricConnections.indexOf(entity), 1));
  
  if (entity.type == TYPE.belt ||
      entity.type == TYPE.undergroundBelt ||
      entity.type == TYPE.splitter) {
    if (!entity.isGhost) {
      this.transportNetwork.removeBelt(entity);
    }
    for (let other of entity.inputEntities) {
      if (other.type == TYPE.belt ||
          other.type == TYPE.undergroundBelt) {
        other.data.beltOutput = undefined;
        for (let other2 of other.outputEntities) {
          if (other2.type == TYPE.undergroundBelt) {
            this.transportNetwork.computeBeltConnections(other2);
          }
        }
        other.updateBeltSprites();
      } else if (other.type == TYPE.splitter) {
        if (other.data.leftBeltOutput == entity) {
          other.data.leftBeltOutput = undefined;
        }
        if (other.data.rightBeltOutput == entity) {
          other.data.rightBeltOutput = undefined;
        }
        other.updateBeltSprites();
      }
    }
    for (let other of entity.outputEntities) {
      if (other.type == TYPE.belt ||
          other.type == TYPE.undergroundBelt) {
        if (this.transportNetwork.computeBeltConnections(other)) {
          for (let other2 of other.inputEntities) {
            if (other2.type == TYPE.belt ||
                other2.type == TYPE.undergroundBelt) {
              other2.updateBeltSprites();
            }
          }
        }
        other.updateBeltSprites();
      } else if (other.type == TYPE.splitter) {
        if (other.data.leftBeltInput == entity) {
          other.data.leftBeltInput = undefined;
        }
        if (other.data.rightBeltInput == entity) {
          other.data.rightBeltInput = undefined;
        }
        other.updateBeltSprites();
      }
    }
  }
  if (entity.data.pipeConnections) {
    if (entity.type == TYPE.pipeToGround) {
      entity.disconnectPipeToGround();
    }
    if (!entity.isGhost) {
      this.fluidNetwork.removePipe(entity);
    }
    entity.disconnectPipe();
  }
  if (entity.data.heatConnections) {
    if (!entity.isGhost) {
      this.heatNetwork.removePart(entity);
    }
    entity.disconnectHeat();
  }
  if (entity.outputFluidTank && !entity.isGhost) {
    this.fluidNetwork.removeOutputFluidTank(entity);
  }
  if (entity.inputFluidTank && !entity.isGhost) {
    this.fluidNetwork.removeInputFluidTank(entity);
  }
  if (entity.type == TYPE.electricPole) {
    this.electricNetwork.removePole(entity, time);
    for (let other of entity.electricConnections) {
      if (other.energySource == ENERGY.electric) {
        this.electricNetwork.modifyConsumer(other, time);
      }
      if (other.type == TYPE.generator) {
        this.electricNetwork.modifyGenerator(other);
      }
    }
  }
  if (entity.energySource == ENERGY.electric && !entity.isGhost) {
    entity.electricConnections.length = 0;
    this.electricNetwork.modifyConsumer(entity, time);
  }
  if (entity.type == TYPE.generator && !entity.isGhost) {
    entity.electricConnections.length = 0;
    this.electricNetwork.modifyGenerator(entity);
  }
  if ((entity.type == TYPE.chest ||
      entity.type == TYPE.logisticContainer) &&
      !entity.isGhost) {
    this.world.character.removeChest(entity);
  }
};

GameMap.prototype.generateChunk = function(cx, cy) {
  if (!this.chunks.has(cx)) {
    this.chunks.set(cx, new Map());
    // Iteration order in ascending x.
    const sorted = [...this.chunks.entries()]
        .sort(([a], [b]) => a - b);
    this.chunks.clear();
    for (const [x, cs] of sorted) {
      this.chunks.set(x, cs);
    }
  }
  const yChunks = this.chunks.get(cx);
  if (!yChunks.has(cy)) {
    yChunks.set(cy,
        new Chunk(cx, cy)
            .generate(this.mapGenerator));
    // Iteration order in ascending y.
    const sorted = [...yChunks.entries()]
        .sort(([a], [b]) => a - b);
    yChunks.clear();
    for (const [x, cs] of sorted) {
      yChunks.set(x, cs);
    }
  }
};

GameMap.prototype.getTerrainAt = function(x, y) {
  const cx = Math.floor(x / SIZE);
  const cy = Math.floor(y / SIZE);
  if (!this.chunks.has(cx) ||
      !this.chunks.get(cx).has(cy)) {
    this.generateChunk(cx, cy);
  }
  const chunk = this.chunks.get(cx).get(cy);
  return chunk.tiles[x - cx * SIZE][y - cy * SIZE];
};

GameMap.prototype.getResourceAt = function(x, y, remove) {
  const cx = Math.floor(x / SIZE);
  if (!this.chunks.has(cx)) return;
  const cy = Math.floor(y / SIZE);
  if (!this.chunks.get(cx).has(cy)) return;
  const chunk = this.chunks.get(cx).get(cy);
  const ex = Math.floor(x - cx * SIZE),
      ey = Math.floor(y - cy * SIZE);
  if (!chunk.resources?.[ex]?.[ey]) {
    return undefined;
  }
  if (remove) {
    const res = chunk.resources[ex][ey];
    delete chunk.resources[ex][ey];
    return res;
  }
  return chunk.resources[ex][ey];
};

GameMap.prototype.getTreeAt = function(x, y, remove) {
  const cx1 = Math.floor((x - 1) / SIZE);
  const cx2 = Math.floor(x / SIZE);
  const cy1 = Math.floor((y - 1) / SIZE);
  const cy2 = Math.floor(y / SIZE);
  for (let cx = cx1; cx <= cx2; cx++) {
    if (!this.chunks.has(cx)) continue;
    for (let cy = cy1; cy <= cy2; cy++) {
      if (!this.chunks.get(cx).has(cy)) continue;
      const chunk = this.chunks.get(cx).get(cy);
      for (let tree of chunk.trees) {
        if (x < tree.x || x >= tree.x + 1 ||
            y < tree.y || y >= tree.y + 1) continue;
        if (remove) {
          const index = chunk.trees.indexOf(tree);
          chunk.trees.splice(index, 1);
        }
        return tree;
      }
    }
  }
  return;
};

GameMap.prototype.getTreesIn = function(x, y, w, h) {
  const cx1 = Math.floor((x - 1) / SIZE);
  const cx2 = Math.floor((x + w) / SIZE);
  const cy1 = Math.floor((y - 1) / SIZE);
  const cy2 = Math.floor((y + h) / SIZE);
  const result = [];
  for (let cx = cx1; cx <= cx2; cx++) {
    if (!this.chunks.has(cx)) continue;
    for (let cy = cy1; cy <= cy2; cy++) {
      if (!this.chunks.get(cx).has(cy)) continue;
      const chunk = this.chunks.get(cx).get(cy);
      for (let tree of chunk.trees) {
        if (tree.x < x - 1 || tree.x >= x + w ||
            tree.y < y || tree.y >= y + h) continue;
        result.push(tree);
      }
    }
  }
  return result;
};

GameMap.prototype.getSelectedEntity = function(screenX, screenY) {
  const x = (this.view.x + screenX) / this.view.scale;
  const y = (this.view.y + screenY) / this.view.scale;
  return this.getEntityAt(x, y) ||
      this.getResourceAt(x, y) ||
      this.getTreeAt(x, y);
};

GameMap.prototype.createSmoke = function(type, x, y, time, duration) {
  const cx = Math.floor(x / SIZE);
  if (!this.chunks.has(cx)) return;
  const cy = Math.floor(y / SIZE);
  if (!this.chunks.get(cx).has(cy)) return;
  const cadence =
      type == SMOKE_TYPE.smoke ? 200 :
      type == SMOKE_TYPE.steam ? 330 : 160;
  let count = Math.floor(duration / cadence);
  if (!count && time % cadence < duration) count++;
  for (let i = 0; i < count; i++) {
    let p;
    if (this.particlePool.length) {
      p = this.particlePool[this.particlePool.length - 1];
      this.particlePool.length--;
    } else {
      p = {};
    }
    if (type == SMOKE_TYPE.smoke) {
      p.sprite = S.smoke;
      p.animationLength = 60;
      p.xStart = x - 0.59;
      p.yStart = y - 0.2;
      p.xEnd = x + 1.5 + Math.random();
      p.yEnd = y - 4 - 1.5 * Math.random();
      p.sizeStart = 0.2 + 0.075 * Math.random();
      p.sizeEnd = 1 + 0.5 * Math.random();
      p.alphaStart = 0.8;
    } else if (type == SMOKE_TYPE.steam) {
      p.sprite = S.cloud;
      p.animationLength = 45;
      p.xStart = x - 1.5;
      p.yStart = y - 1.3;
      p.xEnd = x + 1.5 + Math.random();
      p.yEnd = y - 7 - 5 * Math.random();
      p.sizeStart = 0.3 + 0.09 * Math.random();
      p.sizeEnd = 0.6 + 0.4 * Math.random();
      p.alphaStart = 0.45;
    } else if (type == SMOKE_TYPE.steamSmall) {
      p.sprite = S.cloud;
      p.animationLength = 45;
      p.xStart = x - 0.25;
      p.yStart = y + 0.01;
      p.xEnd = x + 1 + 0.5 * Math.random();
      p.yEnd = y - 3.5 - 1.1 * Math.random();
      p.sizeStart = 0.07 + 0.02 * Math.random();
      p.sizeEnd = 0.4 + 0.2 * Math.random();
      p.alphaStart = 0.35;
    }
    p.move = 1;
    p.startTime = time + i * duration / count;
    const d = (p.xEnd - p.xStart) ** 2 + (p.yEnd - p.yStart) ** 2;
    p.duration = (d + 25) / 55 * 4000;
    p.alphaEnd = 0.05;
    p.animation = Math.floor(60 * Math.random());
    p.animationSpeed = 0.7;
    
    this.chunks.get(cx).get(cy).particles.push(p);
  }
};

GameMap.prototype.createParticle = function(sprite, length, x, y, time, duration) {
  const cx = Math.floor(x / SIZE);
  if (!this.chunks.has(cx)) return;
  const cy = Math.floor(y / SIZE);
  if (!this.chunks.get(cx).has(cy)) return;
  let p;
  if (this.particlePool.length) {
    p = this.particlePool[this.particlePool.length - 1];
    this.particlePool.length--;
  } else {
    p = {};
  }
  p.sprite = sprite;
  p.xStart = p.xEnd = x;
  p.yStart = p.yEnd = y;
  p.move = 0;
  p.sizeStart = p.sizeEnd = 1;
  p.startTime = time;
  p.duration = duration + 210;
  p.alphaStart = p.alphaEnd = 0.9;
  p.animationLength = length;
  p.animation = Math.floor(time / 60 + x + 2 * y) % length;
  p.animationSpeed = 1;
  
  this.chunks.get(cx).get(cy).particles.push(p);
};

GameMap.prototype.createRocket = function(sprite, length, x, y, distance, time, duration) {
  let p;
  if (this.particlePool.length) {
    p = this.particlePool[this.particlePool.length - 1];
    this.particlePool.length--;
  } else {
    p = {};
  }
  p.sprite = sprite;
  p.xStart = p.xEnd = x;
  p.yStart = y;
  p.yEnd = y - distance;
  p.move = 2;
  p.sizeStart = 1;
  p.sizeEnd = 0.95;
  p.startTime = time;
  p.duration = duration + 210;
  p.alphaStart = p.alphaEnd = 1;
  p.animationLength = length;
  p.animation = length ? Math.floor(time / 60) % length : 0;
  p.animationSpeed = 1;
  this.particles.push(p);
};

export {GameMap};
