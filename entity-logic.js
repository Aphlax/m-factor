import {TYPE, NAME, NEVER, STATE, ENERGY, FUEL_FILTERS, MINE_PATTERN, RESOURCE_NAMES} from './entity-properties.js';
import {ITEMS, FLUID_START, FLUID_END} from './item-definitions.js';

export function insert(item, amount, time) {
  if (this.isGhost) return 0;
  if (this.fuelInventory) {
    for (let filter of FUEL_FILTERS) {
      if (item == filter.item) {
        const count = this.fuelInventory.insert(item, amount);
        if (count && (this.state == STATE.outOfEnergy ||
            this.state == STATE.noEnergy)) {
          this.nextUpdate = time;
        }
        return count;
      }
    }
  }
  if (this.inputInventory) {
    const count = this.inputInventory.insert(item, amount);
    if (count) {
      if (this.type == TYPE.chest ||
          this.type == TYPE.lab) {
        for (let outputEntity of this.outputEntities) {
          if (outputEntity.state == STATE.missingItem ||
              outputEntity.state == STATE.outputFull) {
            outputEntity.nextUpdate = time;
          }
        }
      }
      if (this.state == STATE.missingItem) {
        this.nextUpdate = time;
      }
    }
    return count;
  }
  return 0;
};

/**
 * Returns the itemId of an allowed item,
 * otherwise returns -1 if the ouputEntity
 * is full or 0 if none of the items can be
 * inserted.
 */
export function inserterAllowsItems(a, b, c) {
  const filters = this.data.itemFilters;
  if (filters) {
    if (c && filters.includes(c) == !this.data.filterMode) {
      c = 0;
    }
    if (b && filters.includes(b) == !this.data.filterMode) {
      b = c; c = 0;
    }
    if (filters.includes(a) == !this.data.filterMode) {
      a = b; b = c; c = 0;
    }
  }
  if (!a) return 0;
  const [outputEntity] = this.outputEntities;
  if (outputEntity.type == TYPE.belt ||
      outputEntity.type == TYPE.undergroundBelt ||
      outputEntity.type == TYPE.splitter) {
    return a;
  } else if (outputEntity.type == TYPE.assembler) {
    const out = outputEntity.outputInventory;
    if (!out.filters) return -2;
    let full = true;
    for (let i = 0; i < out.filters.length; i++) {
      if (!out.items[i] ||
          out.amounts[i] < out.filters[i].amount * 2) {
        full = false;
      }
    }
    if (full) return -1;
    return outputEntity.inputInventory.allowsItems(a, b, c);
  } else if (outputEntity.inputInventory &&
      outputEntity.energySource == ENERGY.burner) {
    const input = outputEntity.inputInventory.allowsItems(a, b, c);
    if (input > 0) return input;
    const fuel = outputEntity.fuelInventory.allowsItems(a, b, c);
    if (fuel > 0) return fuel;
    return input && fuel ? -1 : 0;
  } else if (outputEntity.energySource == ENERGY.burner) {
    return outputEntity.fuelInventory.allowsItems(a, b, c);
  } else if (outputEntity.inputInventory) {
    return outputEntity.inputInventory.allowsItems(a, b, c);
  }
  return 0;
}

export function extract(item, amount, time) {
  if (this.isGhost) return 0;
  if (this.outputInventory) {
    const count = this.outputInventory.extract(item, amount);
    if (count) {
      if (this.type == TYPE.chest ||
          this.type == TYPE.assembler ||
          this.type == TYPE.lab) {
        for (let inputEntity of this.inputEntities) {
          if (inputEntity.state == STATE.outputFull ||
              inputEntity.state == STATE.itemReady) {
            inputEntity.nextUpdate = time;
          }
        }
      }
      if (this.state == STATE.outputFull ||
          this.state == STATE.itemReady) {
        this.nextUpdate = time;
      }
    }
    return count;
  }
  return 0;
};

/**
 * Returns the expected wait time in ms until the belt is free to take the item.
 * If 0, the item was put on the belt.
 */
export function beltInsert(item, time, origin, positionForBelt) {
  if (this.isGhost) return NEVER;
  let lane;
  if (this.type != TYPE.splitter) {
    lane = this.data.lane;
  } else {
    const dir = this.direction,
        ic = dir&0x1 ? origin.y : origin.x,
        tc = dir&0x1 ? this.y : this.x;
    const swap = origin.type == TYPE.inserter &&
        origin.data.inserterReach == 2 &&
        (ic == tc - 1 || ic == tc + 2);
    lane = swap != ((ic <= tc) == (dir < 2)) ?
        this.data.leftInLane :
        this.data.rightInLane;
  }
  const wait = lane.insertItem(item, this, time, positionForBelt);
  if (!wait) {
    for (let outputEntity of this.outputEntities) {
      if (outputEntity.state == STATE.missingItem) {
        outputEntity.nextUpdate = time;
      }
    }
  }
  return wait;
}

/**
 * items is a filter, -1 for any, otherwise an array of allowed items
 * positionForBelt determines which lane is considered first.
 *
 * returns a negative item id if extracted.
 * returns a positive wait time in ms if no item.
 */
export function beltExtract(inserter, time, positionForBelt) {
  if (this.isGhost) return NEVER;
  let lane;
  if (this.type != TYPE.splitter) {
    lane = this.data.lane;
  } else {
    const dir = this.direction,
        ic = dir&0x1 ? inserter.y : inserter.x,
        tc = dir&0x1 ? this.y : this.x;
    const swap = inserter.data.inserterReach == 2 &&
        (ic == tc - 1 || ic == tc + 2);
    lane = swap != ((ic <= tc) == (dir < 2)) ?
        this.data.leftOutLane :
        this.data.rightOutLane;
  }
  const waitOrItem = lane.extractItem(inserter, this, time, positionForBelt);
  if (waitOrItem < 0) {
    for (let inputEntity of this.inputEntities) {
      if (inputEntity.state == STATE.itemReady) {
        inputEntity.nextUpdate = time;
      }
    }
  }
  return waitOrItem;
}

export function connectBelt(other, transportNetwork) {
  if ((other.direction + 2) % 4 == this.direction) {
    return;
  }
  
  // Front of this
  let dx = 0, dy = 0;
  if (this.direction&0x1) dx = 2 - this.direction;
  else dy = this.direction - 1;
  
  const x = this.x + dx, y = this.y + dy;
  if (x < other.x + other.width &&
      x + this.width > other.x &&
      y < other.y + other.height &&
      y + this.height > other.y &&
      !(this.type == TYPE.undergroundBelt &&
      !this.data.undergroundUp)) {
    if (other.type == TYPE.undergroundBelt &&
        other.direction == this.direction &&
        other.data.undergroundUp)
      return;
    if (other.type == TYPE.splitter &&
        this.direction != other.direction)
      return;
    this.outputEntities.push(other);
    other.inputEntities.push(this);
    transportNetwork.computeBeltConnections(other);
    return true;
  }
  
  // Front of other
  let dx2 = 0, dy2 = 0;
  if (other.direction&0x1) dx2 = 2 - other.direction;
  else dy2 = other.direction - 1;
  
  const x2 = other.x + dx2, y2 = other.y + dy2;
  if (x2 < this.x + this.width &&
      x2 + other.width > this.x &&
      y2 < this.y + this.height &&
      y2 + other.height > this.y &&
      !(other.type == TYPE.undergroundBelt &&
      !other.data.undergroundUp)) {
    if (this.type == TYPE.undergroundBelt &&
        this.direction == other.direction &&
        this.data.undergroundUp)
      return;
    if (this.type == TYPE.splitter &&
        this.direction != other.direction)
      return;
    this.inputEntities.push(other);
    other.outputEntities.push(this);
    transportNetwork.computeBeltConnections(this);
    return true;
  }
}

export function connectUndergroundBelt(other, transportNetwork) {
  if (this.data.undergroundUp == other.data.undergroundUp ||
      this.direction != other.direction ||
      this.name != other.name)
    return;
  const input = this.data.undergroundUp ? other : this,
      output = this.data.undergroundUp ? this : other;
  const dx = output.x - input.x,
      dy = output.y - input.y;
  if (this.direction % 2 == 0 ?
      !(dx == 0 && dy * ((this.direction - 1) % 2) >= 0 &&
      dy * ((this.direction - 1) % 2) <= this.data.maxUndergroundGap + 1) :
      !(dy == 0 && dx * -((this.direction - 2) % 2) >= 0 &&
      dx * -((this.direction - 2) % 2) <= this.data.maxUndergroundGap + 1))
    return;
  input.outputEntities.push(output);
  output.inputEntities.push(input);
  transportNetwork.computeBeltConnections(output);
}

export function updateBeltSprites() {
  if (this.type == TYPE.splitter) {
    this.data.beltBeginSprite =
        (this.direction < 2 ? this.data.leftBeltInput : this.data.rightBeltInput) ? 0 :
        this.data.beltEndSprites[0];
    this.data.otherBeltBeginSprite =
        (this.direction >= 2 ? this.data.leftBeltInput : this.data.rightBeltInput) ? 0 :
        this.data.beltEndSprites[0];
    this.data.beltEndSprite =
        (this.direction < 2 ? this.data.leftBeltOutput : this.data.rightBeltOutput) ? 0 :
        this.data.beltEndSprites[1];
    this.data.otherBeltEndSprite =
        (this.direction >= 2 ? this.data.leftBeltOutput : this.data.rightBeltOutput) ? 0 :
        this.data.beltEndSprites[1];
    return;
  }
  let right = undefined, left = undefined;
  for (let other of this.inputEntities) {
    if (other == this.data.beltInput) continue;
    if (other.type != TYPE.belt &&
        other.type != TYPE.undergroundBelt &&
        other.type != TYPE.splitter) continue;
    if (!right &&
        (this.direction - other.direction + 4) % 4 == 1) {
      right = other;
    } else if (!left &&
        (this.direction - other.direction + 4) % 4 == 3) {
      left = other;
    }
  }
  this.data.beltExtraRightSprite = right?.data.beltEndSprites[1] ?? 0;
  this.data.beltExtraRightAnimation = right ?
      right.data.beltAnimation * 100 + (right.isGhost ? 0 : right.data.beltAnimationSpeed) : 0;
  this.data.beltExtraLeftSprite = left?.data.beltEndSprites[1] ?? 0;
  this.data.beltExtraLeftAnimation = left ?
      left.data.beltAnimation * 100 + (left.isGhost ? 0 : left.data.beltAnimationSpeed) : 0;
  if (this.type == TYPE.belt) {
    if (!this.data.beltInput) {
      this.data.beltSprite = this.data.beltSprites[0];
    } else {
      const curve = (this.direction - this.data.beltInput.direction + 4) % 4;
      this.data.beltSprite = this.data.beltSprites[curve == 3 ? 2 : curve];
    }
  } else {
    this.data.beltSprite = !this.data.undergroundUp ?
        this.data.beltSprites[0] :
        this.data.beltSprites[1];
  }
  if (!this.data.beltInput &&
      !(this.type == TYPE.undergroundBelt && this.data.undergroundUp)) {
    this.data.beltBeginSprite = this.data.beltEndSprites[0];
  } else {
    this.data.beltBeginSprite = 0;
  }
  if (!this.data.beltOutput &&
      !(this.type == TYPE.undergroundBelt && !this.data.undergroundUp)) {
    this.data.beltEndSprite = this.data.beltEndSprites[1];
  } else {
    this.data.beltEndSprite = 0;
  }
  if (this.type == TYPE.undergroundBelt) {
    const sideLoaded = left || right ? 2 : 0;
    this.sprite = this.data.undergroundUp ?
        this.data.beltSprites[3 + sideLoaded] :
        this.data.beltSprites[2 + sideLoaded];
  }
}

export function connectInserter(other, time) {
  const dx = (-(this.direction - 2) % 2) *
      this.data.inserterReach;
  const dy = ((this.direction - 1) % 2) *
      this.data.inserterReach;
  if (other.x <= this.x + dx &&
      other.x + other.width > this.x + dx &&
      other.y <= this.y + dy &&
      other.y + other.height > this.y + dy) {
    if (other.inputInventory || other.fuelInventory ||
        other.type == TYPE.belt ||
        other.type == TYPE.undergroundBelt ||
        other.type == TYPE.splitter) {
      this.outputEntities.push(other);
      other.inputEntities.push(this);
      if (this.state == STATE.noOutput ||
          this.state == STATE.outputFull ||
          this.state == STATE.itemReady) {
        this.nextUpdate = time;
      }
    }
  } else if (other.x <= this.x - dx &&
      other.x + other.width > this.x - dx &&
      other.y <= this.y - dy &&
      other.y + other.height > this.y - dy) {
    if (other.outputInventory ||
        other.type == TYPE.belt ||
        other.type == TYPE.undergroundBelt ||
        other.type == TYPE.splitter) {
      this.inputEntities.push(other);
      other.outputEntities.push(this);
      if (this.state == STATE.missingItem) {
        this.nextUpdate = time;
      }
    }
  }
}

export function connectMine(other, time) {
  if (this.name == NAME.pumpjack) return;
  const x = this.x + this.data.mineOutputX,
        y = this.y + this.data.mineOutputY;
  if (other.x > x || other.x + other.width <= x ||
      other.y > y || other.y + other.height <= y) {
    return;
  }
  this.outputEntities.push(other);
  other.inputEntities.push(this);
  if (this.state == STATE.noOutput ||
      this.state == STATE.outputFull ||
      this.state == STATE.itemReady) {
    this.state = STATE.itemReady;
    this.nextUpdate = time;
  }
}

export function connectResources(gameMap) {
  for (let {x, y} of MINE_PATTERN[this.data.drillArea]) {
    const res = gameMap.getResourceAt(this.x + x, this.y + y);
    this.data.mineResources.push(!res ||
        (this.name == NAME.pumpjack) !=
        (res.id == RESOURCE_NAMES.crudeOil) ?
        undefined : res);
  }
}

/** Returns true iff the recipe choice is invalid. */
export function setRecipe(recipe, time) {
  if (this.type != TYPE.assembler ||
      this.data.recipe == recipe) return;
  
  if (!recipe) {
    this.inputInventory.items.length = 0;
    this.inputInventory.amounts.length = 0;
    this.inputInventory.capacity = 0;
    this.inputInventory.setFilters();
    this.outputInventory.items.length = 0;
    this.outputInventory.amounts.length = 0;
    this.outputInventory.capacity = 0;
    this.outputInventory.setFilters();
    this.inputFluidTank?.setFilters();
    this.outputFluidTank?.setFilters();
    for (let entity of this.inputEntities) {
      entity.data.channel?.outputTanklets.delete(this);
    }
    for (let entity of this.outputEntities) {
      entity.data.channel?.inputTanklets.delete(this);
    }
  } else {
    const inputs = [], fluidInputs = [];
    for (let input of recipe.inputs) {
      if (!input.item) throw new Error("Invalid input, " + recipe.prototypeName);
      if (input.item < FLUID_START ||
          input.item >= FLUID_END) {
        inputs.push(input);
      } else {
        fluidInputs.push(input);
      }
    }
    const usedChannels = [];
    if (fluidInputs.length) {
      for (let i = 0; i < this.inputFluidTank.pipeConnections.length; i++) {
        const entity = this.inputFluidTank.pipes[i];
        if (!entity) continue;
        const channel = entity.data.channel;
        const fluid = fluidInputs[i] ?? fluidInputs[0];
        if (channel.fluid && fluid &&
            channel.fluid != fluid.item) {
          return true;
        }
        for (let j = 0; j < usedChannels.length; j += 2) {
          if (channel == usedChannels[j] &&
              fluid.item != usedChannels[j + 1]) {
            return true;
          }
        }
        usedChannels.push(channel, fluid.item);
      }
    }
    
    const outputs = [], fluidOutputs = [];
    for (let output of recipe.outputs) {
      if (!output.item) throw new Error("Invalid output, " + recipe.prototypeName);
      if (output.item < FLUID_START ||
          output.item >= FLUID_END) {
        outputs.push(output);
      } else {
        fluidOutputs.push(output);
      }
    }
    if (fluidOutputs.length) {
      for (let i = 0; i < this.outputFluidTank.pipeConnections.length; i++) {
        const entity = this.outputFluidTank.pipes[i];
        if (!entity) continue;
        const channel = entity.data.channel;
        const fluid = fluidOutputs[i] ?? fluidOutputs[0];
        if (channel.fluid && fluid &&
            channel.fluid != fluid.item) {
          return true;
        }
        for (let j = 0; j < usedChannels.length; j += 2) {
          if (channel == usedChannels[j] &&
              fluid.item != usedChannels[j + 1]) {
            return true;
          }
        }
        usedChannels.push(channel, fluid.item);
      }
    }
    
    this.inputInventory.items.length = 0;
    this.inputInventory.amounts.length = 0;
    this.inputInventory.capacity = inputs.length;
    this.inputInventory.setFilters(inputs);
    for (let entity of this.inputEntities) {
      entity.data.channel?.outputTanklets.delete(this);
    }
    this.inputFluidTank?.setFilters(fluidInputs);
    for (let entity of this.inputEntities) {
      if (!entity.data.channel) continue;
      this.connectFluidInput(entity, /*skipConnect*/ true);
    }
    
    this.outputInventory.items.length = 0;
    this.outputInventory.amounts.length = 0;
    this.outputInventory.capacity = outputs.length;
    this.outputInventory.setFilters(outputs);
    for (let entity of this.outputEntities) {
      entity.data.channel?.inputTanklets.delete(this);
    }
    this.outputFluidTank?.setFilters(fluidOutputs);
    for (let entity of this.outputEntities) {
      if (!entity.data.channel) continue;
      this.connectFluidOutput(entity, /*skipConnect*/ true);
    }
  }
  
  this.data.recipe = recipe;
  this.data.hasChance = recipe.hasChance ?? 0;
  this.taskDuration = recipe.duration / this.data.processingSpeed;
  this.state = recipe ? STATE.missingItem : STATE.noRecipe;
  this.nextUpdate = NEVER;
  if (recipe) {
    for (let inputEntity of this.inputEntities) {
      if (inputEntity.state == STATE.outputFull ||
          inputEntity.state == STATE.itemReady ||
          inputEntity.state == STATE.missingItem) {
        inputEntity.nextUpdate = time;
      }
    }
  }
}

export function connectPipe(other) {
  for (let i = 0; i < this.data.pipeConnections.length; i++) {
    const p1 = this.data.pipeConnections[i];
    if (this.x + p1.x < other.x ||
        this.x + p1.x >= other.x + other.width ||
        this.y + p1.y < other.y ||
        this.y + p1.y >= other.y + other.height) continue;
    for (let j = 0; j < other.data.pipeConnections.length; j++) {
      const p2 = other.data.pipeConnections[j];
      if (other.x + p2.x < this.x ||
          other.x + p2.x >= this.x + this.width ||
          other.y + p2.y < this.y ||
          other.y + p2.y >= this.y + this.height ||
          (other.x + p2.x != this.x + p1.x &&
          other.y + p2.y != this.y + p1.y)) continue;
      this.data.pipes[i] = other;
      other.data.pipes[j] = this;
      return true;
    }
  }
}

export function connectPipeToGround(other, fluidNetwork) {
  if ((this.direction - other.direction + 4) % 4 != 2 ||
      this.name != other.name)
    return;
  const dx = this.x - other.x,
      dy = this.y - other.y;
  if (this.direction % 2 == 0 ?
      !(dx == 0 && dy * ((this.direction - 1) % 2) >= 0 &&
      dy * ((this.direction - 1) % 2) <= this.data.maxUndergroundGap + 1) :
      !(dy == 0 && dx * -((this.direction - 2) % 2) >= 0 &&
      dx * -((this.direction - 2) % 2) <= this.data.maxUndergroundGap + 1))
    return;
  this.data.undergroundPipes.push(other);
  other.data.undergroundPipes.push(this);
  
  // Set data.pipes connection.
  const cc = this.data.pipes[1],
      oc = other.data.pipes[1],
      dist = Math.abs(this.x - other.x + this.y - other.y);
  if (cc &&
      Math.abs(cc.x - this.x + cc.y - this.y) < dist) {
    return;
  }
  if (oc &&
      Math.abs(oc.x - other.x + oc.y - other.y) < dist) {
    if (cc) {
      cc.data.pipes[1] = undefined;
      this.data.pipes[1] = undefined;
    }
    return;
  }
  if (cc) {
    cc.data.pipes[1] = undefined;
  }
  if (oc) {
    other.data.pipes[1] = undefined;
    oc.data.pipes[1] = undefined;
    const segment =
        other.data.channel.split(other, undefined, oc);
    if (segment)
      fluidNetwork.channels.push(segment);
  }
  for (let p of this.data.undergroundPipes) {
    if (Math.abs(p.x - this.x + p.y - this.y) < dist)
      return;
  }
  this.data.pipes[1] = other;
  other.data.pipes[1] = this;
}

export function disconnectPipe() {
  for (let i = 0; i < this.data.pipeConnections.length; i++) {
    const other = this.data.pipes[i];
    if (!other) continue;
    this.data.pipes[i] = undefined;
    if (other.data.pipeConnections) {
      for (let j = 0; j < other.data.pipeConnections.length; j++) {
        if (other.data.pipes[j] != this) continue;
        other.data.pipes[j] = undefined;
        other.updatePipeSprites();
      }
    }
    if (other.outputFluidTank) {
      for (let i = 0; i < other.outputFluidTank.pipes.length; i++) {
        if (other.outputFluidTank.pipes[i] != this) continue;
        delete other.outputFluidTank.pipes[i];
      }
    }
    if (other.inputFluidTank &&
        !other.inputFluidTank.internalInlet) {
      for (let i = 0; i < other.inputFluidTank.pipes.length; i++) {
        if (other.inputFluidTank.pipes[i] != this) continue;
        delete other.inputFluidTank.pipes[i];
      }
    }
  }
}

export function disconnectPipeToGround() {
  for (let other of this.data.undergroundPipes) {
    other.data.undergroundPipes.splice(
        other.data.undergroundPipes.indexOf(this), 1);
  }
  const other = this.data.pipes[1];
  if (!other) return;
  let closest = undefined;
  for (let oc of other.data.undergroundPipes) {
    if (closest &&
        Math.abs(closest.x - other.x + closest.y - other.y) <
        Math.abs(oc.x - other.x + oc.y - other.y))
      continue;
    closest = oc;
  }
  if (closest && !closest.data.pipes[1]) {
    other.data.pipes[1] = closest;
    closest.data.pipes[1] = other;
    other.data.channel.join(other.data.pipes[1].data.channel);
  } else {
    other.data.pipes[1] = undefined;
  }
}

export function updatePipeSprites() {
  if (this.name != NAME.pipe) return;
  let count = 0, direction, notdirection;
  for (let i = 0; i < 4; i++) {
    if (this.data.pipes[i]) {
      count++;
      direction = i;
    } else {
      notdirection = i;
    }
  }
  if (!count) {
    this.sprite = this.data.pipeSprites[0];
  } else if (count == 1) {
    this.sprite = this.data.pipeSprites[direction + 1];
  } else if (count == 2) {
    if (this.data.pipes[0] && this.data.pipes[2]) {
      this.sprite = this.data.pipeSprites[5];
    } else if (this.data.pipes[1] && this.data.pipes[3]) {
      this.sprite = this.data.pipeSprites[6];
    } else if (this.data.pipes[0] && this.data.pipes[3]) {
      this.sprite = this.data.pipeSprites[7];
    } else {
      this.sprite = this.data.pipeSprites[direction + 7];
    }
  } else if (count == 3) {
    this.sprite = this.data
        .pipeSprites[((notdirection + 2) % 4) + 11];
  } else {
    this.sprite = this.data.pipeSprites[15];
  }
}

/** Returns true if this is an invalid connection and it should be removed. */
export function connectFluidOutput(pipe, skipConnect) {
  const connection =
      this.getFluidTankConnection(this.outputFluidTank, pipe);
  if (!connection) return;
  const [i, j] = connection;
  if (!skipConnect) {
    pipe.inputEntities.push(this);
    this.outputEntities.push(pipe);
    this.outputFluidTank.pipes[i] = pipe;
    pipe.data.pipes[j] = this;
    pipe.updatePipeSprites();
  }
  if (pipe.data.channel) {
    // After a pipe is created, we first add
    // input/output before it gets its channel.
    return pipe.data.channel.addInputEntity(this, i);
  }
  return;
}

/** Returns true if this is an invalid connection and it should be removed. */
export function connectFluidInput(pipe, skipConnect) {
  if (this.inputFluidTank.internalInlet) return;
  const connection =
      this.getFluidTankConnection(this.inputFluidTank, pipe);
  if (!connection) return;
  const [i, j] = connection;
  if (!skipConnect) {
    pipe.outputEntities.push(this);
    this.inputEntities.push(pipe);
    this.inputFluidTank.pipes[i] = pipe;
    pipe.data.pipes[j] = this;
    pipe.updatePipeSprites();
  }
  if (pipe.data.channel) {
    // After a pipe is created, we first add
    // input/output before it gets its channel.
    return pipe.data.channel.addOutputEntity(this, i);
  }
  return;
}

export function getFluidTankConnection(tank, pipe) {
  for (let i = 0; i < tank.pipeConnections.length; i++) {
    const p1 = tank.pipeConnections[i];
    if (this.x + p1.x < pipe.x ||
        this.x + p1.x >= pipe.x + pipe.width ||
        this.y + p1.y < pipe.y ||
        this.y + p1.y >= pipe.y + pipe.height) continue;
    for (let j = 0; j < pipe.data.pipeConnections.length; j++) {
      const p2 = pipe.data.pipeConnections[j];
      if (pipe.x + p2.x < this.x ||
          pipe.x + p2.x >= this.x + this.width ||
          pipe.y + p2.y < this.y ||
          pipe.y + p2.y >= this.y + this.height ||
          (this.x + p1.x != pipe.x + p2.x &&
          this.y + p1.y != pipe.y + p2.y)) continue;
      return [i, j];
    }
  }
  return;
}

export function connectHeat(other) {
  let connected = false;
  for (let i = 0; i < this.data.heatConnections.length; i++) {
    const p1 = this.data.heatConnections[i];
    if (this.x + p1.x < other.x ||
        this.x + p1.x >= other.x + other.width ||
        this.y + p1.y < other.y ||
        this.y + p1.y >= other.y + other.height) continue;
    for (let j = 0; j < other.data.heatConnections.length; j++) {
      const p2 = other.data.heatConnections[j];
      if (other.x + p2.x < this.x ||
          other.x + p2.x >= this.x + this.width ||
          other.y + p2.y < this.y ||
          other.y + p2.y >= this.y + this.height ||
          (other.x + p2.x != this.x + p1.x &&
          other.y + p2.y != this.y + p1.y)) continue;
      this.data.heatParts[i] = other;
      other.data.heatParts[j] = this;
      connected = true;
      break;
    }
  }
  if (!connected) return;
  this.updateHeatSprites();
  other.updateHeatSprites();
}

export function disconnectHeat() {
  for (let i = 0; i < this.data.heatConnections.length; i++) {
    const other = this.data.heatParts[i];
    if (!other) continue;
    this.data.heatParts[i] = undefined;
    for (let j = 0; j < other.data.heatConnections.length; j++) {
      if (other.data.heatParts[j] != this) continue;
      other.data.heatParts[j] = undefined;
      other.updateHeatSprites();
    }
  }
}

export function updateHeatSprites() {
  if (this.name != NAME.heatPipe) return;
  let count = 0, direction, notdirection;
  for (let i = 0; i < 4; i++) {
    if (this.data.heatParts[i]) {
      count++;
      direction = i;
    } else {
      notdirection = i;
    }
  }
  const cold = this.data.heatPipeSprites;
  const hot = this.data.heatPipeHotSprites;
  if (!count) {
    this.sprite = cold[0];
    this.extraSpriteOver = hot[0];
  } else if (count == 1) {
    this.sprite = cold[direction + 1];
    this.extraSpriteOver = hot[direction + 1];
  } else if (count == 2) {
    if (this.data.heatParts[0] && this.data.heatParts[2]) {
      this.sprite = cold[5];
      this.extraSpriteOver = hot[5];
    } else if (this.data.heatParts[1] && this.data.heatParts[3]) {
      this.sprite = cold[6];
      this.extraSpriteOver = hot[6];
    } else if (this.data.heatParts[0] && this.data.heatParts[3]) {
      this.sprite = cold[7];
      this.extraSpriteOver = hot[7];
    } else {
      this.sprite = cold[direction + 7];
      this.extraSpriteOver = hot[direction + 7];
    }
  } else if (count == 3) {
    this.sprite = cold[((notdirection + 2) % 4) + 11];
    this.extraSpriteOver = hot[((notdirection + 2) % 4) + 11];
  } else {
    this.sprite = cold[15];
    this.extraSpriteOver = hot[15];
  }
}

/** Extracts the filters from both the inventory and fluid tanks. */
export function extractCombinedFilters() {
  const inventoryFilters = this.inputInventory.filters;
  for (let i = 0; i < inventoryFilters.length; i++) {
    if ((this.inputInventory.amounts[i] ?? 0) < inventoryFilters[i].amount) {
      return false;
    }
  }
  for (let tanklet of this.inputFluidTank.tanklets) {
    if (tanklet.amount < tanklet.capacity / 2) {
      return false;
    }
  }
  this.inputInventory.extractFilters();
  for (let tanklet of this.inputFluidTank.tanklets) {
    tanklet.amount -= tanklet.capacity / 2;
  }
  return true;
}

/** Inserts the filters to both the inventory and fluid tanks. */
export function insertCombinedFilters() {
  const inventoryFilters = this.outputInventory.filters;
  for (let i = 0; i < inventoryFilters.length; i++) {
    const stackSize = ITEMS.get(inventoryFilters[i].item).stackSize;
    if ((this.outputInventory.amounts[i] ?? 0) + inventoryFilters[i].amount > stackSize) {
      return false;
    }
  }
  for (let tanklet of this.outputFluidTank.tanklets) {
    if (tanklet.amount > tanklet.capacity / 2) {
      return false;
    }
  }
  this.outputInventory.insertFilters();
  for (let tanklet of this.outputFluidTank.tanklets) {
    tanklet.amount += tanklet.capacity / 2;
  }
  return true;
}
