import {COLOR, SHORT_VIBRATE} from './ui-properties.js';
import {ITEMS, FLUIDS} from './item-definitions.js';
import {STATE} from './entity-properties.js';
import {SPRITES, S} from './sprite-pool.js';

function UiInventory(parent, x, y) {
  this.parent = parent;
  this.x = x;
  this.y = y;
  this.inventory = undefined;
  this.isOutput = false;
  this.wrap = 100;
  this.start = 0;
  this.end = 100;
  this.barButton = false;
  this.setBarMode = false;
  
  this.pressedSlot = -1;
}

UiInventory.prototype.set = function(inventory) {
  this.inventory = inventory;
  this.setBarMode = false;
  return this;
};

UiInventory.prototype.setIsOutput = function(isOutput) {
  this.isOutput = isOutput;
  return this;
};

UiInventory.prototype.setWrap = function(wrap) {
  this.wrap = wrap;
  return this;
};

UiInventory.prototype.setPart = function(start, end) {
  this.start = start;
  this.end = end ?? 100;
  return this;
};

UiInventory.prototype.setBarButton = function(enabled) {
  this.barButton = enabled;
  return this;
};

UiInventory.prototype.draw = function(ctx) {
  if (!this.inventory) return;
  const x = Math.floor(this.parent.x + this.x),
        y = Math.floor(this.parent.y + this.y);
  ctx.lineWidth = 1;
  ctx.strokeStyle = COLOR.border2;
  ctx.font = "16px monospace";
  ctx.textAlign = "end";
  ctx.textBaseline = "middle";
  const amount = (this.end < this.inventory.capacity ? this.end : this.inventory.capacity) - this.start;
  const rows = Math.ceil(amount / this.wrap);
  const barSprite = this.barButton ? SPRITES.get(S.barIcon) : undefined;
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < this.wrap && i + row * this.wrap < amount; i++) {
      const j = this.start + i + row * this.wrap;
      const isFull = this.inventory.amounts[j] >= this.inventory.filters?.[j]?.amount * 2;
      ctx.fillStyle = isFull && this.isOutput ? COLOR.inventoryFull :
          this.setBarMode && this.pressedSlot == j ? COLOR.inventoryBarPressed :
          this.setBarMode || (j >= this.inventory.capacity - this.inventory.bar)? COLOR.inventoryBar :
          this.pressedSlot == j ? COLOR.backgroundPressed :
          COLOR.background3;
      ctx.fillRect(x + i * 46, y + row * 46, 40, 40);
      ctx.strokeRect(x + i * 46, y + row * 46, 40, 40);
      if (this.setBarMode || (this.inventory.bar &&
          j == this.inventory.capacity - this.inventory.bar)) {
        ctx.globalAlpha = 0.4;
        ctx.drawImage(barSprite.image,
            barSprite.x, barSprite.y,
            barSprite.width, barSprite.height,
            x + i * 46 + 4, y + row * 46 + 4, 32, 32);
        ctx.globalAlpha = 1;
      }
      if (!this.inventory.items[j] && 
          this.inventory.filters?.length != this.inventory.capacity)
        continue;
      const item = this.inventory.items[j] ?? this.inventory.filters[j].item;
      if (item <= 0) continue;
      const itemDef = ITEMS.get(item);
      const sprite = SPRITES.get(itemDef.sprite);
      if (!this.inventory.items[j]) {
        ctx.globalAlpha = 0.4;
      }
      ctx.drawImage(sprite.image,
          sprite.x, sprite.y,
          sprite.width, sprite.height,
          x + i * 46 + 5, y + row * 46 + 5, 32, 32);
      if (!this.inventory.items[j]) {
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = COLOR.primary;
        ctx.fillText(this.inventory.amounts[j],
            x + i * 46 + 37, y + row * 46 + 32);
      }
    }
  }
  if (this.barButton) {
    ctx.fillStyle = this.setBarMode && this.pressedSlot == -2 ? COLOR.inventoryBarPressed :
        this.setBarMode ? COLOR.inventoryBar :
        this.pressedSlot == -2 ? COLOR.buttonBackgroundPressed :
        COLOR.buttonBackground;
    ctx.fillRect(x, y + rows * 46, 40, 40);
    ctx.strokeStyle = COLOR.buttonBorder;
    ctx.strokeRect(x, y + rows * 46, 40, 40);
    ctx.drawImage(barSprite.image,
        barSprite.x, barSprite.y,
        barSprite.width, barSprite.height,
        x + 4, y + rows * 46 + 4, 32, 32);
  }
  ctx.textAlign = "start";
};

UiInventory.prototype.touchStart = function(e, doubleTap) {
  if (!this.inventory) return;
  const x = Math.floor(this.parent.x + this.x),
        y = Math.floor(this.parent.y + this.y);
  const t = e.touches[0];
  const dx = t.clientX - x, dy = t.clientY - y;
  const amount = (this.end < this.inventory.capacity ? this.end : this.inventory.capacity) - this.start;
  const rows = Math.ceil(amount / this.wrap);
  if (this.barButton && dx >= 0 && dx <= 40 &&
      dy >= rows * 46 && dy <= rows * 46 + 40) {
    this.pressedSlot = -2;
    return;
  }
  if (dx < 0 || dx > 46 * Math.min(this.warp, amount) ||
      dy < 0 || dy > 46 * rows) return;
  if (dx % 46 > 40 || dy % 46 > 40) return;
  const slot = this.start + Math.floor(dx / 46) +
      this.wrap * Math.floor(dy / 46);
  if (slot >= this.end || slot >= this.inventory.capacity) return;
  this.pressedSlot = slot;
};

UiInventory.prototype.touchMove = function(e, longTouch, doubleTap) {
  if (this.pressedSlot == -1) return;
  this.pressedSlot = -1;
};

UiInventory.prototype.touchEnd = function(e, shortTouch, doubleTap) {
  if (this.pressedSlot == -1) return;
  action: {
    if (this.setBarMode) {
      this.inventory.bar = this.pressedSlot == -2 ? 0 :
          this.inventory.capacity - this.pressedSlot;
      this.setBarMode = false;
      const world = this.parent.ui.world;
      const entity = this.parent.selectedEntity;
      for (let inputEntity of entity.inputEntities) {
        if (inputEntity.state == STATE.outputFull ||
            inputEntity.state == STATE.itemReady) {
          inputEntity.nextUpdate = world.playTime;
        }
      }
      break action;
    }
    if (this.pressedSlot == -2) {
      this.setBarMode = true;
      break action;
    }
    if (doubleTap) {
      const item = this.inventory.items[this.pressedSlot];
      const amount = this.inventory.amounts[this.pressedSlot];
      if (!item || !amount) break action;
      const world = this.parent.ui.world;
      const entity = this.parent.selectedEntity;
      if (entity.isGhost || entity == world.character) break action;
      if (this.inventory == world.character.inventory) {
        const count = entity.insert(item, amount, world.playTime);
        this.inventory.extract(item, count);
      } else {
        const count = world.character.inventory.insert(item, amount);
        this.inventory.extract(item, count);
        for (let inputEntity of entity.inputEntities) {
          if (inputEntity.state == STATE.outputFull ||
              inputEntity.state == STATE.itemReady) {
            inputEntity.nextUpdate = world.playTime;
          }
        }
      }
      navigator.vibrate(SHORT_VIBRATE);
    }
  }
  this.pressedSlot = -1;
};

UiInventory.prototype.touchLong = function(e, doubleTap) {
  if (this.pressedSlot == -1) return;
  const item = this.inventory.items[this.pressedSlot];
  const amount = this.inventory.amounts[this.pressedSlot];
  if (!doubleTap) {
    this.parent.ui.dragStart(item, amount);
  } else {
    
  }
};

function UiFluidInventory(parent, x, y) {
  this.parent = parent;
  this.x = x;
  this.y = y;
  this.tank = undefined;
}

UiFluidInventory.prototype.set = function(tank) {
  this.tank = tank;
};

UiFluidInventory.prototype.draw = function(ctx) {
  if (!this.tank) return;
  const x = Math.floor(this.parent.x + this.x),
        y = Math.floor(this.parent.y + this.y);
  ctx.lineWidth = 1;
  ctx.strokeStyle = COLOR.border2;
  ctx.font = "16px monospace";
  ctx.textAlign = "end";
  ctx.textBaseline = "middle";
  for (let i = 0; i < this.tank.tanklets.length; i++) {
    const tanklet = this.tank.tanklets[i];
    ctx.fillStyle = COLOR.background3;
    ctx.fillRect(x + i * 46, y, 40, 40);
    ctx.strokeRect(x + i * 46, y, 40, 40);
    const itemDef = FLUIDS.get(tanklet.fluid);
    const sprite = SPRITES.get(itemDef.sprite);
    ctx.drawImage(sprite.image,
        sprite.x, sprite.y,
        sprite.width, sprite.height,
        x + i * 46 + 5, y + 5, 32, 32);
    window.numberImageDraws++;
    ctx.fillStyle = COLOR.primary;
    ctx.fillText(Math.floor(tanklet.amount),
        x + i * 46 + 37, y + 32);
    window.numberOtherDraws += 3;
  }
  ctx.textAlign = "start";
};

export {UiInventory, UiFluidInventory};
