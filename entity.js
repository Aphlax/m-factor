import {Inventory} from './inventory.js';
import {FluidTank} from './fluid-tank.js';
import {ENTITIES} from './entity-definitions.js';
import {TYPE, NAME, MAX_SIZE, NEVER, STATE, MINE_PRODUCTS, INSERTER_PICKUP_BEND, LAB_FILTERS, FUEL_FILTERS, ROBOT_FILTERS, ENERGY, MIN_SATISFACTION, DIRECTION, SMOKE_TYPE} from './entity-properties.js';
import {ITEMS, I} from './item-definitions.js';
import {RECIPES, FURNACE_FILTERS} from './recipe-definitions.js';
import {TECHNOLOGIES} from './technology-definitions.js';
import {S, SPRITES} from './sprite-pool.js';
import * as entityLogic from './entity-logic.js';
import * as entityDrawing from './entity-drawing.js';

Object.assign(Entity.prototype, entityLogic);
Object.assign(Entity.prototype, entityDrawing);
function Entity() {
  this.name = 0;
  this.type = 0;
  this.label = undefined;
  this.x = 0;
  this.y = 0;
  this.width = 0;
  this.height = 0;
  this.direction = 0;
  this.isGhost = false;
  this.sprite = 0;
  this.spriteShadow = 0;
  this.animation = 0;
  this.animationLength = 0;
  this.animationSpeed = 0;
  this.spriteShadowAnimation = true;
  this.extraSpriteUnder = 0;
  this.extraSpriteOver = 0;
  
  this.taskStart = 0;
  this.taskDuration = 0;
  this.taskEnd = 0;
  this.nextUpdate = 0;
  this.state = 0;
  this.data = {};
  this.energySource = 0;
  this.energyStored = 0; // kJ.
  this.energyDrain = 0; // kW.
  this.energyConsumption = 0; // kW.
  // Inventories.
  this.inputInventory = undefined;
  this.outputInventory = undefined;
  this.fuelInventory = undefined;
  this.inputFluidTank = undefined;
  this.outputFluidTank = undefined;
  // Connected entities.
  this.inputEntities = [];
  this.outputEntities = [];
  this.electricConnections = [];
}

Entity.prototype.setup = function(name, x, y, direction, isGhost, time, data) {
  const def = ENTITIES.get(name);
  this.name = name;
  this.type = def.type;
  this.label = def.label;
  this.x = x;
  this.y = y;
  direction = def.rotatable ||
      def.type == TYPE.offshorePump ||
      def.type == TYPE.rail ?
      direction : DIRECTION.north;
  if (!def.size) {
    this.width = def.width;
    this.height = def.height;
  } else {
    this.width = def.size[direction].width;
    this.height = def.size[direction].height;
  }
  this.direction = direction;
  this.isGhost = isGhost;
  this.energySource = ENERGY.none;
  this.sprite = def.sprites?.[direction]?.[0];
  this.spriteShadow = def.sprites?.[direction]?.[1];
  this.animation = 0;
  this.animationLength = def.animationLength ?? 0;
  this.animationSpeed = def.animationSpeed ?? 1;
  this.spriteShadowAnimation = !def.noShadowAnimation;
  this.mapColor = def.mapColor;
  this.inputEntities.length = 0;
  this.outputEntities.length = 0;
  this.electricConnections.length = 0;
  
  if (this.type == TYPE.belt) {
    this.nextUpdate = NEVER;
    this.data.beltAnimation = def.beltAnimation;
    this.data.beltAnimationSpeed = def.beltAnimationSpeed;
    this.data.beltSpeed = def.beltSpeed;
    this.data.beltSprites = def.beltSprites[direction];
    this.data.beltEndSprites = def.beltEndSprites[direction];
    this.data.beltInput = undefined;
    this.data.beltOutput = undefined;
    this.data.beltSideLoadMinusWait = 0;
    this.data.beltSideLoadPlusWait = 0;
    this.updateBeltSprites();
  } else if (this.type == TYPE.inserter) {
    this.state = STATE.missingItem;
    this.taskEnd = this.nextUpdate = time;
    this.taskStart = time - def.taskDuration;
    this.taskDuration = def.taskDuration;
    this.data.inserterReach = def.inserterReach;
    this.data.inserterHandSprites = def.inserterHandSprites;
    this.data.inserterItem = 0;
    this.data.inserterPickupBend =
        INSERTER_PICKUP_BEND[(direction + 2) % 4];
    this.energySource = def.energySource;
    if (def.energySource == ENERGY.electric) {
      this.energyDrain = def.energyDrain;
    }
    this.energyConsumption = def.energyConsumption;
    if (data?.itemFilters) {
      this.data.itemFilters = data.itemFilters;
      this.data.filterMode = data.filterMode;
    }
  } else if (this.type == TYPE.mine) {
    this.state = STATE.noEnergy;
    this.taskStart = time;
    this.taskEnd = time;
    this.nextUpdate = this.taskEnd;
    this.taskDuration = def.taskDuration;
    this.data.minePattern = 0;
    this.data.drillArea = def.drillArea;
    this.data.mineResources = [];
    this.data.minedResource = undefined;
    this.energySource = def.energySource;
    if (def.energySource == ENERGY.electric) {
      this.energyDrain = def.energyDrain;
    }
    this.energyConsumption = def.energyConsumption;
    if (def.mineOutput) {
      this.data.mineOutputX = def.mineOutput[direction].x;
      this.data.mineOutputY = def.mineOutput[direction].y;
    } else if (def.fluidOutputs) {
      this.outputFluidTank = new FluidTank()
          .setTanklets([I.crudeOil])
          .setPipeConnections(def.fluidOutputs[direction]);
      this.outputFluidTank.tanklets[0].capacity = 1000;
    }
  } else if (this.type == TYPE.furnace) {
    this.state = STATE.missingItem;
    this.nextUpdate = NEVER;
    this.taskStart = -1;
    this.taskDuration = 0;
    this.taskEnd = 0;
    this.sprite = def.idleAnimation[direction][0];
    this.data.processingSpeed = def.processingSpeed;
    this.data.recipe = undefined;
    this.data.idleAnimation = def.idleAnimation[direction][0];
    this.data.workingAnimation = def.sprites[direction][0];
    this.data.smokeX = def.smokePosition.x;
    this.data.smokeY = def.smokePosition.y;
    this.inputInventory = new Inventory(1)
        .setFilters(FURNACE_FILTERS);
    this.outputInventory = new Inventory(1);
    this.energySource = def.energySource;
    if (def.energySource == ENERGY.burner) {
      this.fuelInventory = new Inventory(1)
          .setFilters(FUEL_FILTERS);
      this.energyConsumption = def.energyConsumption;
    } else if (def.energySource == ENERGY.electric) {
      this.energyDrain = def.energyDrain;
      this.energyConsumption = def.energyConsumption;
    }
  } else if (this.type == TYPE.assembler) {
    this.state = STATE.noRecipe;
    this.nextUpdate = NEVER;
    if (def.idleAnimation) {
      this.sprite = def.idleAnimation[direction][0];
      this.data.idleAnimation = def.idleAnimation[direction][0];
      this.data.workingAnimation = def.sprites[direction][0];
    }
    this.data.processingSpeed = def.processingSpeed;
    this.data.recipe = undefined;
    this.data.hasChance = 0; // For random recipe outputs.
    this.inputInventory = new Inventory(0).setIsFilteredSlots(true);
    this.outputInventory = new Inventory(0).setIsFilteredSlots(true);
    if (def.fluidInputs) {
      this.inputFluidTank = new FluidTank()
          .setPipeConnections(def.fluidInputs[direction]);
      if (def.extraSprites) {
        if (direction == DIRECTION.north) {
          this.extraSpriteUnder = def.extraSprites[direction];
        } else {
          this.extraSpriteOver = def.extraSprites[direction];
        }
      }
    }
    if (def.fluidOutputs) {
      this.outputFluidTank = new FluidTank()
          .setPipeConnections(def.fluidOutputs[direction]);
    }
    this.energySource = def.energySource;
    this.energyDrain = def.energyDrain;
    this.energyConsumption = def.energyConsumption;
    if (def.particle) {
      this.data.particle = def.particle;
      this.data.particleAnimationLength = def.particleAnimationLength;
      this.data.particlePosition = def.particlePosition[direction];
    }
    if (data?.recipe) {
      this.setRecipe(data.recipe, time);
    }
  } else if (this.type == TYPE.chest) {
    this.inputInventory = this.outputInventory =
        new Inventory(def.capacity);
    if (data?.bar) {
      this.inputInventory.bar = data.bar;
    }
  } else if (this.type == TYPE.lab) {
    this.state = STATE.missingItem;
    this.nextUpdate = NEVER;
    this.taskStart = NEVER;
    this.taskEnd = NEVER;
    this.taskDuration = def.taskDuration;
    this.inputInventory = this.outputInventory =
        new Inventory(LAB_FILTERS.length)
        .setFilters(LAB_FILTERS)
        .setIsFilteredSlots(true);
    this.energySource = ENERGY.electric;
    this.energyDrain = 0;
    this.energyConsumption = def.energyConsumption;
    this.data.tech = undefined;
    this.data.grid = undefined;
  } else if (this.type == TYPE.pipe) {
    this.data.pipeConnections = def.pipeConnections[direction];
    this.data.pipes = {};
    this.data.capacity = def.capacity;
    this.data.pipeSprites = def.pipeSprites;
  } else if (this.type == TYPE.offshorePump) {
    this.state = STATE.running;
    this.nextUpdate = time;
    this.taskDuration = def.recipe.duration;
    this.data.outputAmount = def.recipe.outputs[0].amount;
    this.outputFluidTank = new FluidTank()
        .setTanklets([I.water])
        .setPipeConnections(def.fluidOutputs[direction]);
    this.outputFluidTank.tanklets[0].capacity =
        def.recipe.outputs[0].amount *
        1000 / def.recipe.duration;
  } else if (this.type == TYPE.boiler) {
    this.state = STATE.missingItem;
    this.nextUpdate = NEVER;
    this.data.pipeConnections = def.pipeConnections[direction];
    this.data.pipes = {};
    this.data.capacity = def.capacity;
    this.data.inputAmount = def.recipe.inputs[0].amount;
    this.data.outputAmount = def.recipe.outputs[0].amount;
    this.taskDuration = def.recipe.duration;
    this.energySource = def.energySource;
    this.energyConsumption = def.energyConsumption;
    this.data.idleAnimation = def.sprites[direction][0];
    this.data.workingAnimation = def.workingAnimation[direction];
    this.sprite = 0;
    this.extraSpriteUnder = this.data.idleAnimation;
    this.data.smokeType = def.smokeType;
    this.data.smokeX = def.smokePosition[direction].x;
    this.data.smokeY = def.smokePosition[direction].y;
    this.outputFluidTank = new FluidTank()
        .setTanklets([def.recipe.outputs[0].item])
        .setPipeConnections(def.fluidOutputs[direction]);
    this.inputFluidTank = new FluidTank()
        .setTanklets([def.recipe.inputs[0].item])
        .setInternalInlet(true);
    if (def.energySource == ENERGY.burner) {
      this.fuelInventory = new Inventory(1)
          .setFilters(FUEL_FILTERS);
    } if (def.energySource == ENERGY.heat) {
      this.data.heatConnections = def.heatConnections[direction];
      this.data.heatParts = {};
      this.data.heatCapacity = def.heatCapacity;
      this.extraSpriteOver = def.hotAnimation[direction][0];
    }
  } else if (this.type == TYPE.generator) {
    this.state = STATE.idle;
    this.nextUpdate = NEVER;
    this.data.pipeConnections = def.pipeConnections[direction];
    this.data.pipes = {};
    this.data.capacity = def.capacity;
    this.data.fluidConsumption = def.fluidConsumption;
    this.data.powerOutput = def.powerOutput;
    this.inputFluidTank = new FluidTank()
        .setTanklets([I.steam])
        .setInternalInlet(true);
    this.data.smokeType = def.smokeType;
    this.data.smokeX = def.smokePosition?.[direction].x;
    this.data.smokeY = def.smokePosition?.[direction].y;
  } else if (this.type == TYPE.electricPole) {
    this.nextUpdate = NEVER;
    this.data.wireReach = def.wireReach;
    this.data.powerSupplyArea = def.powerSupplyArea;
    this.data.grid = undefined;
    this.data.wires = new Set();
    this.data.wireConnectionPointX = def.wireConnectionPoint.x;
    this.data.wireConnectionPointY = def.wireConnectionPoint.y;
    this.data.wireConnectionPointShadowX = def.wireConnectionPointShadow.x;
    this.data.wireConnectionPointShadowY = def.wireConnectionPointShadow.y;
  } else if (this.type == TYPE.undergroundBelt) {
    this.nextUpdate = NEVER;
    this.data.undergroundUp = !!data?.undergroundUp;
    this.data.maxUndergroundGap = def.maxUndergroundGap;
    this.data.beltAnimation = def.beltAnimation;
    this.data.beltAnimationSpeed = def.beltAnimationSpeed;
    this.data.beltSpeed = def.beltSpeed;
    this.data.beltSprites = def.beltSprites[direction];
    this.data.beltEndSprites = def.beltEndSprites[direction];
    this.data.beltInput = undefined;
    this.data.beltOutput = undefined;
    this.data.beltSideLoadMinusWait = 0;
    this.data.beltSideLoadPlusWait = 0;
    this.updateBeltSprites();
  } else if (this.type == TYPE.pipeToGround) {
    this.nextUpdate = NEVER;
    this.data.pipeConnections = def.pipeConnections[direction];
    this.data.pipes = {};
    this.data.capacity = def.capacity;
    this.data.maxUndergroundGap = def.maxUndergroundGap;
    this.data.undergroundPipes = [];
  } else if (this.type == TYPE.splitter) {
    this.nextUpdate = NEVER;
    this.data.beltAnimation = def.beltAnimation;
    this.data.beltAnimationSpeed = def.beltAnimationSpeed;
    this.data.beltSpeed = def.beltSpeed;
    this.data.beltSprite = def.beltSprites[direction][0];
    this.data.beltEndSprites = def.beltEndSprites[direction];
    this.data.leftBeltInput = undefined;
    this.data.leftBeltOutput = undefined;
    this.data.rightBeltInput = undefined;
    this.data.rightBeltOutput = undefined;
    this.data.minusFromLeft = true;
    this.data.plusFromLeft = true;
    this.data.minusToLeft = true;
    this.data.plusToLeft = true;
    this.data.leftInLane = undefined;
    this.data.leftOutLane = undefined;
    this.data.rightInLane = undefined;
    this.data.rightOutLane = undefined;
    this.updateBeltSprites();
    if (data?.inputPriority) {
      this.data.inputPriority = data.inputPriority;
    }
    if (data?.outputPriority) {
      this.data.outputPriority = data.outputPriority;
    }
    if (data?.itemFilter) {
      this.data.itemFilter = data.itemFilter;
    }
  } else if (this.type == TYPE.pump) {
    this.state = STATE.idle;
    this.energySource = def.energySource;
    this.energyDrain = def.energyDrain;
    this.energyConsumption = def.energyConsumption;
    this.inputFluidTank = new FluidTank()
        .setTanklets([undefined])
        .setPipeConnections(def.fluidInputs[direction]);
    this.outputFluidTank = new FluidTank()
        .setTanklets([undefined])
        .setPipeConnections(def.fluidOutputs[direction]);
  } else if (this.type == TYPE.rail) {
    const dir = this.direction;
    const tmp = Math.sin(72.556 * this.x + 38.912 * this.y + 26.721 * dir) * 31484.7936;
    const hash = Math.floor((tmp - Math.floor(tmp)) * 24);
    this.width = this.height =
        dir < 2 ? 2 : dir < 8 ? 4 : 6;
    const sprites =
        dir < 2 ?
            def.railStraightSprites
            .map(s => s + 8 * dir + hash % 8) :
        dir < 8 ?
            def.railDiagonalSprites
            .map(s => s + 3 * (dir - 2) + hash % 3) :
        def.railCurveSprites
            .map(s => s + 4 * (dir - 8) + hash % 4);
    this.sprite = sprites[2];
    this.spriteShadow = sprites[0];
  } else if (this.type == TYPE.rocketSilo) {
    this.state = STATE.missingItem;
    this.nextUpdate = NEVER;
    this.taskDuration = def.recipe.duration;
    this.extraSpriteUnder = def.drawing.siloSprites[0];
    this.data.recipe = def.recipe;
    this.data.science = def.science;
    this.data.progress = 0;
    this.data.rocketParts = def.rocketParts;
    this.data.deployDuration = def.deployDuration;
    this.data.launchDuration = def.launchDuration;
    this.data.closeDuration = def.closeDuration;
    this.data.drawing = def.drawing;
    const allInputs = [...def.recipe.inputs,
      ...def.science.inputs.map(item => ({...item, item: 0}))];
    this.inputInventory = new Inventory(allInputs.length)
        .setFilters(allInputs).setIsFilteredSlots(true);
    this.outputInventory = new Inventory(def.science.outputs.length)
        .setFilters(def.science.outputs).setIsFilteredSlots(true);
    this.energySource = def.energySource;
    this.energyDrain = def.energyDrain;
    this.energyConsumption = def.energyConsumption;
  } else if (this.type == TYPE.accumulator) {
    this.idleAnimation = def.sprites[direction][0];
    this.data.chargingAnimation = def.extraSprites[0];
    this.data.dischargingAnimation = def.extraSprites[1];
    this.data.animationLength = def.extraAnimationLength;
    this.data.capacity = def.capacity;
    this.data.powerInput = def.powerInput;
    this.data.powerOutput = def.powerOutput;
  } else if (this.type == TYPE.roboport) {
    this.state = STATE.working;
    this.energySource = def.energySource;
    this.energyDrain = def.energyDrain;
    this.energyConsumption = def.energyConsumption;
    this.inputInventory = new Inventory(def.inventoryCapacity)
        .setFilters(ROBOT_FILTERS);
  } else if (this.type == TYPE.radar) {
    this.state = STATE.working;
    this.energySource = def.energySource;
    this.energyDrain = def.energyDrain;
    this.energyConsumption = def.energyConsumption;
  } else if(this.type == TYPE.logisticContainer) {
    this.inputInventory = this.outputInventory =
        new Inventory(def.capacity);
    if (data?.bar) {
      this.inputInventory.bar = data.bar;
    }
  } else if(this.type == TYPE.reactor) {
    this.state = STATE.missingItem;
    this.taskDuration = def.energyPerItem / def.powerOutput * 1000;
    this.data.powerOutput = def.powerOutput;
    this.data.idleAnimation = def.idleAnimation;
    this.data.workingAnimation = def.workingAnimation;
    this.extraSpriteOver = def.hotAnimation;
    this.data.heatConnections = def.heatConnections[direction];
    this.data.heatParts = {};
    this.data.heatCapacity = def.heatCapacity;
    this.data.wasteItem = def.wasteItem;
    this.inputInventory = new Inventory(1)
        .setFilters([{item: def.fuelItem, amount: 1}])
        .setIsFilteredSlots(true);
    this.outputInventory = new Inventory(1);
  } else if (this.type == TYPE.heatPipe) {
    this.data.heatConnections = def.heatConnections[direction];
    this.data.heatParts = {};
    this.data.heatCapacity = def.heatCapacity;
    this.data.heatPipeSprites = def.heatPipeSprites;
    this.data.heatPipeHotSprites = def.heatPipeHotSprites;
  }
  return this;
};

Entity.prototype.getConstructor = function(dx = 0, dy = 0) {
  let data; let hasData = false;
  if (this.type == TYPE.assembler &&
      this.data.recipe) {
    data = {recipe: this.data.recipe};
    hasData = true;
  }
  if (this.type == TYPE.undergroundBelt) {
    data = {undergroundUp: this.data.undergroundUp};
    hasData = true;
  }
  if (this.type == TYPE.splitter) {
    data = {};
    if (this.data.inputPriority) {
      data.inputPriority = this.data.inputPriority;
      hasData = true;
    }
    if (this.data.outputPriority) {
      data.outputPriority = this.data.outputPriority;
      hasData = true;
    }
    if (this.data.itemFilter) {
      data.itemFilter = this.data.itemFilter;
      hasData = true;
    }
  }
  if (this.type == TYPE.inserter &&
      this.data.itemFilters) {
    data = {
      itemFilters: this.data.itemFilters,
      filterMode: this.data.filterMode,
    };
    hasData = true;
  }
  return {
    name: this.name,
    x: this.x + dx,
    y: this.y + dy,
    direction: this.direction,
    isGhost: this.isGhost,
    ...(hasData ? {data} : {}),
  };
};

Entity.prototype.update = function(gameMap, time) {
  if (this.type == TYPE.inserter) {
    let state, nextUpdate = NEVER;
    inserter: {
      if ((this.state == STATE.running && !this.data.inserterItem) ||
          (this.state == STATE.noEnergy && this.energySource == ENERGY.windUp) ||
          this.state == STATE.missingItem ||
          this.state == STATE.noOutput ||
          this.state == STATE.outputFull) {
        if (!this.outputEntities.length || !this.inputEntities.length) {
          state = !this.outputEntities.length ?
              STATE.noOutput : STATE.missingItem;
          break inserter;
        }
        if (this.energySource == ENERGY.windUp && this.energyStored < 1) {
          state = STATE.noEnergy;
          break inserter;
        }
        const [inputEntity] = this.inputEntities;
        const [outputEntity] = this.outputEntities;
        let inserterItem = undefined;
        
        if (inputEntity.type == TYPE.belt ||
            inputEntity.type == TYPE.undergroundBelt ||
            inputEntity.type == TYPE.splitter) {
          const positionForBelt = this.direction * 3 + 1;
          const waitOrItem = inputEntity.beltExtract(
              this, this.nextUpdate, positionForBelt);
          if (waitOrItem == NEVER) {
            state = STATE.outputFull;
            break inserter;
          }
          if (waitOrItem >= 0) {
            state = STATE.missingItem;
            nextUpdate = this.nextUpdate + waitOrItem;
            break inserter;
          }
          inserterItem = -waitOrItem;
        } else {
          const items = inputEntity.outputInventory.items;
          for (let i = 0; i < items.length; i++) {
            let a = 0, b = 0, c = 0;
            for (; !c && i < items.length; i++) {
              const item = items[i];
              if (item == a || item == b || item == c)
                continue;
              if (!a) { a = item; continue; }
              if (!b) { b = item; continue; }
              if (!c) { c = item; continue; }
            }
            while (i + 1 < items.length && c && c == items[i + 1]) i++;
            const res = this.inserterAllowsItems(a, b, c);
            if (res == -1) {
              state = STATE.outputFull;
              break inserter;
            }
            if (res && inputEntity.extract(res, 1, this.nextUpdate)) {
              inserterItem = res;
              break;
            }
          }
          if (!inserterItem) {
            state = STATE.missingItem;
            break inserter;
          }
        }
        if (this.energySource == ENERGY.windUp) { 
          this.energyStored--;
        }
        this.data.inserterItem = inserterItem;
        state = STATE.running;
        this.taskStart = this.nextUpdate;
        const sat = this.energySource == ENERGY.electric ?
            this.data.grid?.satisfaction ?? 0 : 1;
        this.taskEnd = nextUpdate =
            sat < MIN_SATISFACTION ? NEVER :
            this.taskStart + this.taskDuration / sat;
        break inserter;
      } else if (this.state == STATE.running ||
          this.state == STATE.itemReady) {
        // We arrived at the target with the hand holding an item.
        if (!this.outputEntities.length) {
          state = STATE.itemReady;
          break inserter;
        }
        const [outputEntity] = this.outputEntities;
        if (outputEntity.type == TYPE.belt ||
            outputEntity.type == TYPE.undergroundBelt ||
            outputEntity.type == TYPE.splitter) {
          const positionForBelt = this.direction * 3 + 1;
          const wait = outputEntity.beltInsert(
              this.data.inserterItem,
              this.taskEnd, this, positionForBelt);
          if (wait) {
            state = STATE.itemReady;
            nextUpdate = this.nextUpdate + wait;
            break inserter;
          }
        } else {
          const amount = outputEntity.insert(this.data.inserterItem, 1, this.taskEnd);
          if (!amount) {
            state = STATE.itemReady;
            break inserter;
          }
        }
        this.data.inserterItem = undefined;
        state = STATE.running;
        this.taskStart = this.nextUpdate;
        const sat = this.energySource == ENERGY.electric ?
            this.data.grid?.satisfaction ?? 0 : 1;
        this.taskEnd = nextUpdate =
            sat < MIN_SATISFACTION ? NEVER :
            this.taskStart + this.taskDuration / sat;
        break inserter;
      }
    } // break inserter:
    if (this.energySource == ENERGY.electric && this.data.grid) {
      if (this.state != STATE.running && state == STATE.running) {
        this.data.grid.consumerss.get(this.energyDrain).delete(this);
        this.data.grid.consumerss.get(this.energyConsumption).add(this);
      }
      if (this.state == STATE.running && state != STATE.running) {
        this.data.grid.consumerss.get(this.energyConsumption).delete(this);
        this.data.grid.consumerss.get(this.energyDrain).add(this);
      }
    }
    this.state = state;
    this.nextUpdate = nextUpdate;
  } else if (this.type == TYPE.mine) {
    let state = this.state, nextUpdate = NEVER;
    mine: {
      if (state == STATE.running) {
        this.animation = Math.floor(this.animation +
            (time - this.taskStart) * this.animationSpeed / 60) %
            this.animationLength;
        let resource, n = this.data.drillArea ** 2;
        for (let i = 1; i <= n; i++) {
          resource = this.data.mineResources[(this.data.minePattern + i) % n];
          if (resource?.amount) {
            this.data.minePattern = (this.data.minePattern + i) % n;
            break;
          }
        }
        if (!resource?.amount) {
          state = STATE.mineEmpty;
          break mine;
        }
        
        if (this.name != NAME.pumpjack) {
          // Modify resource.
          resource.amount--;
          if (resource.amount == 25 ||
              resource.amount == 100 ||
              resource.amount == 400 ||
              resource.amount == 2000 ||
              resource.amount == 8000 ||
              resource.amount == 40000 ||
              resource.amount == 200000) {
            resource.sprite--;
          } else if (!resource.amount) {
            gameMap.getResourceAt(resource.x, resource.y,
                /*remove*/ true);
          }
        }
        
        this.data.minedResource = resource;
        state = STATE.itemReady;
      }
      if (state == STATE.itemReady &&
          this.name != NAME.pumpjack) {
        const [outputEntity] = this.outputEntities;
        if (!outputEntity) {
          state = STATE.noOutput;
          break mine;
        }
        const item = MINE_PRODUCTS[this.data.minedResource.id];
        if (outputEntity.type == TYPE.belt ||
            outputEntity.type == TYPE.undergroundBelt ||
            outputEntity.type == TYPE.splitter) {
          const positionForBelt = ((this.direction + 2) % 4) * 3 + 1;
          const wait = outputEntity.beltInsert(item, this.nextUpdate, this, positionForBelt);
          if (wait) {
            nextUpdate = this.nextUpdate + wait;
            break mine;
          }
        } else if (!outputEntity.insert(item, 1, this.nextUpdate)) {
          break mine;
        }
        state = STATE.noEnergy;
      }
      if (state == STATE.itemReady &&
          this.name == NAME.pumpjack) {
        const amount = this.data.minedResource.amount;
        const tanklet = this.outputFluidTank.tanklets[0];
        if (tanklet.amount + amount > tanklet.capacity) {
          break mine;
        }
        tanklet.amount += amount;
        state = STATE.noEnergy;
      }
      if (state == STATE.noEnergy) {
        if (this.energySource == ENERGY.windUp) { 
          if (this.energyStored < 1) {
            break mine;
          }
          this.energyStored--;
        }
        state = STATE.running;
        this.taskStart = this.nextUpdate;
        const sat = this.energySource == ENERGY.electric ?
            this.data.grid?.satisfaction ?? 0 : 1;
        this.taskEnd = nextUpdate =
            sat < MIN_SATISFACTION ? NEVER :
            this.taskStart + this.taskDuration / sat;
        this.animationSpeed = sat < MIN_SATISFACTION ?
            1 / NEVER : sat;
        break mine;
      }
    } // break mine:
    if (this.energySource == ENERGY.electric && this.data.grid) {
      if (this.state != STATE.running && state == STATE.running) {
        this.data.grid.consumerss.get(this.energyDrain).delete(this);
        this.data.grid.consumerss.get(this.energyConsumption).add(this);
      }
      if (this.state == STATE.running && state != STATE.running) {
        this.data.grid.consumerss.get(this.energyConsumption).delete(this);
        this.data.grid.consumerss.get(this.energyDrain).add(this);
      }
    }
    this.state = state;
    this.nextUpdate = nextUpdate;
  } else if (this.type == TYPE.furnace) {
    let state = this.state, nextUpdate = NEVER;
    furnace: {
      if (this.energySource == ENERGY.burner &&
          ((state == STATE.running &&
          this.nextUpdate != this.taskEnd) ||
          state == STATE.outOfEnergy)) {
        const p = (this.nextUpdate - this.taskStart) /
            (this.taskEnd - this.taskStart);
        const item = this.fuelInventory.items[0];
        if (!item || !this.fuelInventory.extract(item, 1, true)) {
          if (state == STATE.running) {
            this.taskStart = this.nextUpdate - p * NEVER;
            this.taskEnd = this.nextUpdate + (1 - p) * NEVER;
            state = STATE.outOfEnergy;
          }
          break furnace;
        }
        this.energyStored += ITEMS.get(item).fuelValue;
        for (let inputEntity of this.inputEntities) {
          if (inputEntity.state == STATE.outputFull ||
              inputEntity.state == STATE.itemReady) {
            inputEntity.nextUpdate = this.nextUpdate;
          }
        }
        if (state != STATE.running) {
          this.taskStart = this.nextUpdate - p * this.taskDuration;
          this.taskEnd = this.nextUpdate + (1 - p) * this.taskDuration;
          state = STATE.running;
        }
        nextUpdate = this.taskEnd;
        break furnace;
      }
      if (state == STATE.running ||
          state == STATE.itemReady) {
        if (state == STATE.running &&
            this.energySource == ENERGY.burner) {
          this.energyStored -= (this.nextUpdate - this.taskStart) /
              1000 * this.energyConsumption;
        }
        if (state == STATE.running && this.animationLength) {
          this.animation = Math.floor(this.animation +
            (time - this.taskStart) * this.animationSpeed / 60) %
            this.animationLength;
        }
        const output = this.data.recipe.outputs[0];
        if (!this.outputInventory.insert(output.item, output.amount)) {
          state = STATE.itemReady;
          break furnace;
        }
        for (let outputEntity of this.outputEntities) {
          if (outputEntity.state == STATE.missingItem) {
            outputEntity.nextUpdate = this.nextUpdate;
          }
        }
        state = STATE.missingItem;
      }
      if (state == STATE.missingItem ||
          state == STATE.noEnergy) {
        if (this.energySource == ENERGY.burner &&
            this.energyStored <= 0) {
          const item = this.fuelInventory.items[0];
          if (!item || !this.fuelInventory.extract(item, 1, true)) {
            state = STATE.noEnergy;
            break furnace;
          }
          this.energyStored = ITEMS.get(item).fuelValue;
          for (let inputEntity of this.inputEntities) {
            if (inputEntity.state == STATE.outputFull ||
                inputEntity.state == STATE.itemReady) {
              inputEntity.nextUpdate = this.nextUpdate;
            }
          }
          state = STATE.missingItem;
        }
        const item = this.inputInventory.items[0];
        if (!this.data.recipe ||
            this.data.recipe.inputs[0].item != item) {
          this.data.recipe = RECIPES.filter(r =>
               r.entities.includes(this.name) &&
               r.inputs[0].item == item)[0];
          this.taskDuration = (this.data.recipe?.duration ?? NEVER) / this.data.processingSpeed;
        }
        if (!this.data.recipe) {
          break furnace;
        }
        if (!this.inputInventory.extract(
            item, this.data.recipe.inputs[0].amount,
            true /* onlyFullAmount */)) {
          break furnace;
        }
        for (let inputEntity of this.inputEntities) {
          if (inputEntity.state == STATE.outputFull ||
              inputEntity.state == STATE.itemReady) {
            inputEntity.nextUpdate = this.nextUpdate;
          }
        }
        state = STATE.running;
        this.taskStart = this.nextUpdate;
        const sat = this.energySource == ENERGY.electric ?
            this.data.grid?.satisfaction ?? 0 : 1;
        this.taskEnd = nextUpdate =
            sat < MIN_SATISFACTION ? NEVER :
            this.taskStart + this.taskDuration / sat;
        this.animationSpeed = sat < MIN_SATISFACTION ?
            1 / NEVER : sat;
        break furnace;
      }
    } // break furnace:
    if (this.state != STATE.running && state == STATE.running) {
      this.sprite = this.data.workingAnimation;
      if (this.energySource == ENERGY.electric && this.data.grid) {
        this.data.grid.consumerss.get(this.energyDrain).delete(this);
        this.data.grid.consumerss.get(this.energyConsumption).add(this);
      }
    }
    if (this.state == STATE.running && state != STATE.running) {
      this.sprite = this.data.idleAnimation;
      this.animation = 0;
      if (this.energySource == ENERGY.electric && this.data.grid) {
        this.data.grid.consumerss.get(this.energyConsumption).delete(this);
        this.data.grid.consumerss.get(this.energyDrain).add(this);
      }
    }
    if (state == STATE.running) {
      if (this.energySource == ENERGY.burner &&
          nextUpdate > this.taskStart +
          this.energyStored / this.energyConsumption * 1000) {
        nextUpdate = this.taskStart +
            this.energyStored / this.energyConsumption * 1000;
      }
      gameMap.createSmoke(SMOKE_TYPE.smoke,
          this.x + this.data.smokeX,
          this.y + this.data.smokeY, this.nextUpdate,
          nextUpdate - this.nextUpdate);
    }
    this.state = state;
    this.nextUpdate = nextUpdate;
  } else if (this.type == TYPE.assembler) {
    let state = this.state, nextUpdate = NEVER;
    assembler: {
      if (state == STATE.running ||
          state == STATE.itemReady) {
        if (state == STATE.running && this.animationLength) {
          this.animation = Math.floor(this.animation +
            (time - this.taskStart) * this.animationSpeed / 60) %
            this.animationLength;
        }
        if (this.data.hasChance) {
          let r = gameMap.world.productionRandom.next() * this.data.hasChance;
          for (let i = 0; i < this.outputInventory.filters.length; i++) {
            const filter = this.outputInventory.filters[i];
            if (r <= filter.amount) {
              if (!this.outputInventory.insert(filter.item, 1)) {
                state = STATE.itemReady;
                break assembler;
              }
              break;
            }
            r -= filter.amount;
          }
        } else if (this.outputFluidTank ?
            !this.insertCombinedFilters() :
            !this.outputInventory.insertFilters()) {
          state = STATE.itemReady;
          break assembler;
        }
        for (let outputEntity of this.outputEntities) {
          if (outputEntity.state == STATE.missingItem) {
            outputEntity.nextUpdate = this.nextUpdate;
          }
        }
        state = STATE.missingItem;
      }
      if (state == STATE.missingItem) {
        if (this.inputFluidTank ?
            !this.extractCombinedFilters() :
            !this.inputInventory.extractFilters()) {
          break assembler;
        }
        for (let inputEntity of this.inputEntities) {
          if (inputEntity.state == STATE.outputFull ||
              inputEntity.state == STATE.itemReady) {
            inputEntity.nextUpdate = this.nextUpdate;
          }
        }
        state = STATE.running;
        this.taskStart = this.nextUpdate;
        const sat = this.energySource == ENERGY.electric ?
            this.data.grid?.satisfaction ?? 0 : 1;
        this.taskEnd = nextUpdate =
            sat < MIN_SATISFACTION ? NEVER :
            this.taskStart + this.taskDuration / sat;
        this.animationSpeed = sat < MIN_SATISFACTION ?
            1 / NEVER : sat;
        if (this.data.particle && nextUpdate != NEVER) {
          const {x, y} = this.data.particlePosition;
          gameMap.createParticle(this.data.particle,
              this.data.particleAnimationLength,
              this.x + x, this.y + y,
              this.taskStart, this.taskEnd - this.taskStart);
        }
        break assembler;
      }
    } // break assembler:
    if (this.energySource == ENERGY.electric && this.data.grid) {
      if (this.state != STATE.running && state == STATE.running) {
        this.data.grid.consumerss.get(this.energyDrain).delete(this);
        this.data.grid.consumerss.get(this.energyConsumption).add(this);
      }
      if (this.state == STATE.running && state != STATE.running) {
        this.data.grid.consumerss.get(this.energyConsumption).delete(this);
        this.data.grid.consumerss.get(this.energyDrain).add(this);
      }
    }
    if (this.data.idleAnimation) {
      if (this.state != STATE.running && state == STATE.running) {
        this.sprite = this.data.workingAnimation;
      }
      if (this.state == STATE.running && state != STATE.running) {
        this.sprite = this.data.idleAnimation;
      }
    }
    this.state = state;
    this.nextUpdate = nextUpdate;
  } else if (this.type == TYPE.lab) {
    let state = this.state, nextUpdate = NEVER;
    lab: {
      if (state == STATE.running) {
        if (state == STATE.running) {
          this.animation = Math.floor(this.animation +
              (time - this.taskStart) * this.animationSpeed / 60) %
              this.animationLength;
        }
        if (!gameMap.world.progressTechnology(this.data.tech)) {
          for (let item of this.data.tech.requiredItems) {
            this.inputInventory.insert(item, 1);
          }
        }
        this.data.tech = undefined;
        state = STATE.missingItem;
      }
      if (state == STATE.missingItem ||
          state == STATE.noResearch) {
        if (!gameMap.world.researchQueue.length) {
          state = STATE.noResearch;
          break lab;
        }
        const tech = gameMap.world.researchQueue[0];
        if (!this.inputInventory.extractItems(tech.items)) {
          state = STATE.missingItem;
          break lab;
        }
        this.data.tech = tech;
        for (let inputEntity of this.inputEntities) {
          if (inputEntity.state == STATE.outputFull ||
              inputEntity.state == STATE.itemReady) {
            inputEntity.nextUpdate = this.nextUpdate;
          }
        }
        
        state = STATE.running;
        this.taskDuration = tech.duration;
        this.taskStart = this.nextUpdate;
        const sat = this.data.grid?.satisfaction ?? 0;
        this.taskEnd = nextUpdate =
            sat < MIN_SATISFACTION ? NEVER :
            this.taskStart + this.taskDuration / sat;
        this.animationSpeed = sat < MIN_SATISFACTION ?
            1 / NEVER : sat;
      }
    } // break lab:
    if (this.energySource == ENERGY.electric && this.data.grid) {
      if (this.state != STATE.running && state == STATE.running) {
        this.data.grid.consumerss.get(this.energyDrain).delete(this);
        this.data.grid.consumerss.get(this.energyConsumption).add(this);
      }
      if (this.state == STATE.running && state != STATE.running) {
        this.data.grid.consumerss.get(this.energyConsumption).delete(this);
        this.data.grid.consumerss.get(this.energyDrain).add(this);
      }
    }
    if (state != STATE.running) {
      this.animation = 0;
    }
    this.state = state;
    this.nextUpdate = nextUpdate;
  } else if (this.type == TYPE.offshorePump) {
    this.outputFluidTank.tanklets[0].amount =
        Math.min(this.outputFluidTank.tanklets[0].capacity,
        this.outputFluidTank.tanklets[0].amount + this.data.outputAmount);
    this.nextUpdate = this.nextUpdate + this.taskDuration;
  } else if (this.type == TYPE.boiler) {
    let state = this.state, nextUpdate = NEVER;
    boiler: {
      if (state == STATE.running ||
          state == STATE.itemReady) {
        if (state == STATE.running)
          this.energyStored -= this.taskDuration / 1000 * this.energyConsumption;
        if (state == STATE.running && this.animationLength) {
          this.animation = Math.floor(this.animation +
            (time - this.taskStart) * this.animationSpeed / 60) %
            this.animationLength;
        }
        const outputTanklet = this.outputFluidTank.tanklets[0];
        if (outputTanklet.amount + this.data.outputAmount > outputTanklet.capacity) {
          state = STATE.itemReady;
          break boiler;
        }
        outputTanklet.amount += this.data.outputAmount;
        state = STATE.missingItem;
      }
      if (state == STATE.missingItem ||
          state == STATE.noEnergy) {
        const inputTanklet = this.inputFluidTank.tanklets[0];
        if (inputTanklet.amount < this.data.inputAmount) {
          state = STATE.missingItem;
          break boiler;
        }
        while (this.energyStored < this.taskDuration / 1000 * this.energyConsumption) {
          if (this.energySource == ENERGY.burner) {
            const item = this.fuelInventory.items[0];
            if (!item || !this.fuelInventory.extract(item, 1, true)) {
              state = STATE.noEnergy;
              break boiler;
            }
            this.energyStored += ITEMS.get(item).fuelValue;
            for (let inputEntity of this.inputEntities) {
              if (inputEntity.state == STATE.outputFull ||
                  inputEntity.state == STATE.itemReady) {
                inputEntity.nextUpdate = this.nextUpdate;
              }
            }
          } else {
            state = STATE.noEnergy;
            break boiler;
          }
        }
        inputTanklet.amount -= this.data.inputAmount;
        state = STATE.running;
        this.taskStart = this.nextUpdate;
        nextUpdate = this.taskEnd = this.taskStart + this.taskDuration;
        gameMap.createSmoke(this.data.smokeType,
            this.x + this.data.smokeX,
            this.y + this.data.smokeY, this.taskStart,
            this.taskEnd - this.taskStart);
        break boiler;
      }
    } // break boiler:
    if (this.data.idleAnimation) {
      if (this.state != STATE.running && state == STATE.running) {
        this.extraSpriteUnder = this.data.workingAnimation[0];
        this.sprite = this.data.workingAnimation[1] ?? 0;
      }
      if (this.state == STATE.running && state != STATE.running) {
        this.extraSpriteUnder = this.data.idleAnimation;
        this.sprite = 0;
        this.animation = 0;
      }
    }
    this.state = state;
    this.nextUpdate = nextUpdate;
  } else if (this.type == TYPE.generator) {
    if (this.data.smokeType) {
      gameMap.createSmoke(this.data.smokeType,
          this.x + this.data.smokeX,
          this.y + this.data.smokeY,
          time, 1000);
      this.nextUpdate = time + 1000;
    }
  } else if (this.type == TYPE.rocketSilo) {
    let state = this.state, nextUpdate = NEVER;
    const {recipe, science, rocketParts, deployDuration, launchDuration, closeDuration} = this.data;
    silo: {
      if (state == STATE.rocket) {
        if (this.data.progress == rocketParts + 1) {
          this.data.progress++;
          const [rocket, _, flame, smoke] = this.data.drawing.rocketSprites;
          const rocketPosition = this.data.drawing.rocketPosition;
          const x = this.x + rocketPosition[4] / 32;
          const y = this.y + rocketPosition[5] / 32;
          const fx = x + rocketPosition[6] / 32;
          const fy = y + rocketPosition[7] / 32;
          gameMap.createRocket(flame, 8, fx, fy, 64, this.nextUpdate, 4000);
          gameMap.createRocket(rocket, 1, x, y, 64, this.nextUpdate, 4000);
          const sx = x + rocketPosition[8] / 32;
          const sy = y + rocketPosition[9] / 32;
          gameMap.createRocket(smoke, 24, sx, sy, 64, this.nextUpdate, 4000);
          this.taskStart = this.nextUpdate;
          this.taskEnd = nextUpdate =
            this.taskStart + closeDuration;
          break silo;
        } else if (this.data.progress == rocketParts + 2) {
          this.outputInventory.setItems(science.outputs);
          for (let outputEntity of this.outputEntities) {
            if (outputEntity.state == STATE.missingItem) {
              outputEntity.nextUpdate = this.nextUpdate;
            }
          }
          this.data.progress = 0;
          gameMap.world.game.openVicoryScreen();
        } else {
          for (let i = 0; i < science.inputs.length; i++) {
            this.inputInventory.filters
              [recipe.inputs.length + i].item = science.inputs[i].item;
          }
          for (let inputEntity of this.inputEntities) {
            if (inputEntity.state == STATE.missingItem ||
                inputEntity.state == STATE.outputFull ||
                inputEntity.state == STATE.itemReady) {
              inputEntity.nextUpdate = this.nextUpdate;
            }
          }
        }
        state = STATE.missingItem;
      } else if (state == STATE.running) {
        this.data.progress++;
        if (this.data.progress >= rocketParts) {
          state = STATE.rocket;
          this.taskStart = this.nextUpdate;
          this.taskEnd = nextUpdate =
            this.taskStart + deployDuration;
          break silo;
        } else {
          state = STATE.missingItem;
        }
      }
      if (state == STATE.missingItem) {
        const needs = this.data.progress < rocketParts ?
            recipe.inputs : science.inputs;
        if (!this.inputInventory.extractItems(needs)) {
          break silo;
        }
        
        if (this.data.progress == rocketParts) {
          state = STATE.rocket;
          this.data.progress++;
          for (let i = 0; i < science.inputs.length; i++) {
            this.inputInventory.filters
              [recipe.inputs.length + i].item = 0;
          }
          this.taskStart = this.nextUpdate;
          this.taskEnd = nextUpdate =
            this.taskStart + launchDuration;
          break silo;
        }
        for (let inputEntity of this.inputEntities) {
          if (inputEntity.state == STATE.outputFull ||
              inputEntity.state == STATE.itemReady) {
            inputEntity.nextUpdate = this.nextUpdate;
          }
        }
        state = STATE.running;
        this.taskStart = this.nextUpdate;
        const sat = this.energySource == ENERGY.electric ?
            this.data.grid?.satisfaction ?? 0 : 1;
        this.taskEnd = nextUpdate =
            sat < MIN_SATISFACTION ? NEVER :
            this.taskStart + this.taskDuration / sat;
        this.animationSpeed = sat < MIN_SATISFACTION ?
            1 / NEVER : sat;
        break silo;
      }
    } // break silo:
    if (this.energySource == ENERGY.electric && this.data.grid) {
      if (this.state != STATE.running && state == STATE.running) {
        this.data.grid.consumerss.get(this.energyDrain).delete(this);
        this.data.grid.consumerss.get(this.energyConsumption).add(this);
      }
      if (this.state == STATE.running && state != STATE.running) {
        this.data.grid.consumerss.get(this.energyConsumption).delete(this);
        this.data.grid.consumerss.get(this.energyDrain).add(this);
      }
    }
    this.state = state;
    this.nextUpdate = nextUpdate;
  } else if (this.type == TYPE.reactor) {
    let state = this.state, nextUpdate = NEVER;
    reactor: {
      if (state == STATE.running ||
          state == STATE.itemReady) {
        if (!this.outputInventory.insert(this.data.wasteItem, 1)) {
          state = STATE.itemReady;
          break reactor;
        }
        for (let outputEntity of this.outputEntities) {
          if (outputEntity.state == STATE.missingItem) {
            outputEntity.nextUpdate = this.nextUpdate;
          }
        }
        state = STATE.missingItem;
      }
      if (state == STATE.missingItem) {
        if (!this.inputInventory.extractFilters()) {
          break reactor;
        }
        for (let inputEntity of this.inputEntities) {
          if (inputEntity.state == STATE.outputFull ||
              inputEntity.state == STATE.itemReady) {
            inputEntity.nextUpdate = this.nextUpdate;
          }
        }
        state = STATE.running;
        this.taskStart = this.nextUpdate;
        nextUpdate = this.taskEnd = this.taskStart + this.taskDuration;
        break reactor;
      }
    } // break reactor:
    if (this.state != STATE.running && state == STATE.running) {
      this.sprite = this.data.workingAnimation;
    }
    if (this.state == STATE.running && state != STATE.running) {
      this.sprite = this.data.idleAnimation;
    }
    this.state = state;
    this.nextUpdate = nextUpdate;
  }
};

export {Entity};
