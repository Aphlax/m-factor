import {COLOR, SHORT_VIBRATE} from './ui-properties.js';
import {RECIPE_GROUPS} from './recipe-definitions.js';
import {ITEM_GROUPS, ITEMS, FLUIDS, FLUID_START, FLUID_END} from './item-definitions.js';
import {SPRITES, S} from './sprite-pool.js';
import {STATE} from './entity-properties.js';

const CHOICE = {
  assemblerRecipe: 1,
  splitterItemFilter: 2,
  inserterItemFilter: 3,
};

function UiChoice(parent, x, y) {
  this.parent = parent;
  this.x = x;
  this.y = y;
  
  this.mode = 0;
  this.entity = undefined;
  this.data = undefined;
  this.choices = undefined;
  this.wrap = 10000;
  this.catalog = new Map();
  
  this.pressedGroup = -1;
  this.pressedIndex = -1;
  this.mainHeight = 0;
  this.mainPos = 0;
}

UiChoice.prototype.openChoice = function(choice, entity, data) {
  this.mode = choice;
  this.data = data;
  if (!this.catalog.has(entity.name)) {
    this.catalog.set(entity.name,
        UiChoice.createChoice(choice, entity.name));
  }
  this.choices = this.catalog.get(entity.name);
  this.entity = entity;
  let height = 0;
  for (let group of this.choices) {
    height += Math.ceil(group.length / this.wrap);
  }
  
  this.mainHeight = this.parent.scroller.max;
  this.mainPos = Math.max(this.parent.scroller.pos, 136);
  this.parent.scrollX(-this.parent.canvasWidth);
  this.parent.scrollY(Math.max(150,
      Math.min(this.parent.canvasHeight - 220,
      height * 46 + 44)),
      /*max*/ height * 46 + 44);
  return this;
};

UiChoice.prototype.setWidth = function(width) {
  this.wrap = Math.floor((width + 6) / 46);
  return this;
};

UiChoice.prototype.draw = function(ctx) {
  if (!this.choices) return;
  const x = Math.floor(this.parent.x + this.x),
        y = Math.floor(this.parent.y + this.y);
  
  ctx.lineWidth = 1;
  ctx.strokeStyle = COLOR.buttonBorder;
  let row = 0;
  for (let group of this.choices) {
    const rows = Math.ceil(group.length / this.wrap);
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < this.wrap; j++) {
        const index = i * this.wrap + j;
        if (index >= group.length) break;
        ctx.fillStyle = this.choices[this.pressedGroup] == group &&
            index == this.pressedIndex ?
            COLOR.buttonBackgroundPressed : COLOR.buttonBackground;
        ctx.fillRect(x + j * 46, y + row * 46, 40, 40);
        ctx.strokeRect(x + j * 46, y + row * 46, 40, 40);
        window.numberOtherDraws += 2;
        const sprite = group[index].sprite;
        ctx.drawImage(sprite.image,
            sprite.x, sprite.y,
            sprite.width, sprite.height,
            x + j * 46 + 5, y + row * 46 + 5, 32, 32);
        window.numberImageDraws++;
      }
      row++;
    }
  }
};

UiChoice.prototype.touchStart = function(e) {
  if (!this.choices) return;
  const x = Math.floor(this.parent.x + this.x),
        y = Math.floor(this.parent.y + this.y);
  const t = e.touches[0];
  
  if (x > t.clientX || t.clientX > x + 46 * this.wrap - 6 ||
      y > t.clientY) return;
  if ((t.clientX - x) % 46 > 40 ||
      (t.clientY - y) % 46 > 40) return;
  
  let row = 0, i;
  for (i = 0; i < this.choices.length; i++) {
    const size = Math.ceil(this.choices[i].length / this.wrap);
    if (t.clientY - y < (row + size) * 46) break;
    row += size;
  }
  if (i == this.choices.length) return;
  
  const column = Math.floor((t.clientX - x) / 46);
  row = Math.floor((t.clientY - y) / 46) - row;
  if (row * this.wrap + column >= this.choices[i].length) return;
  this.pressedGroup = i;
  this.pressedIndex = row * this.wrap + column;
};

UiChoice.prototype.touchMove = function(e) {
  if (this.pressedGroup == -1) return;
  this.pressedGroup = -1;
  this.pressedIndex = -1;
};

UiChoice.prototype.touchEnd = function(e) {
  if (this.pressedGroup == -1) return;
  
  actions: {
    if (this.mode == CHOICE.assemblerRecipe) {
      this.entity.setRecipe(
          this.choices[this.pressedGroup][this.pressedIndex].value,
          this.parent.ui.game.playTime);
      const x = this.parent.scrollerX.pos;
      this.parent.set(this.entity);
      this.parent.scrollerX.pos = x;
    } else if (this.mode == CHOICE.splitterItemFilter) {
      this.entity.data.itemFilter = 
          this.choices[this.pressedGroup][this.pressedIndex].value;
      if (this.entity.data.itemFilter &&
          !this.entity.data.outputPriority) {
        this.entity.data.outputPriority = -1;
      }
    } else if (this.mode == CHOICE.inserterItemFilter) {
      const sel = this.choices[this.pressedGroup][this.pressedIndex].value;
      const filters = this.entity.data.itemFilters;
      if (!sel) {
        if (!filters) break actions;
        this.entity.data.itemFilters[this.data] = undefined;
        for (let i = 0; i < 5; i++) {
          if (filters[i]) break actions;
        }
        this.entity.data.itemFilters = undefined;
        break actions;
      }
      if (!filters) {
        this.entity.data.itemFilters = [];
      } else {
        for (let i = 0; i < 5; i++) {
          if (filters[i] == sel) break actions;
        }
      }
      this.entity.data.itemFilters[this.data] = sel;
      if (this.entity.state == STATE.missingItem) {
        this.entity.nextUpdate =
            this.parent.ui.world.playTime;
      }
    }
  } // break actions:
  
  this.parent.scrollY(this.mainPos, this.mainHeight);
  this.parent.scrollX(0);
  
  this.pressedGroup = -1;
  this.pressedIndex = -1;
  navigator.vibrate(SHORT_VIBRATE);
};

UiChoice.prototype.touchLong = function(e) {
  if (this.pressedIndex != -1) {
    this.pressedIndex = -1;
  }
};

UiChoice.createChoice = function(choice, name) {
  const groups = [];
  if (choice == CHOICE.assemblerRecipe) {
    for (let g of RECIPE_GROUPS) {
      const group = [];
      for (let recipe of g) {
        if (recipe.entities.includes(name)) {
          const item = recipe.outputs[0].item;
          const spriteId = recipe.sprite ??
              (item >= FLUID_START && item < FLUID_END ?
              FLUIDS.get(item).sprite :
              ITEMS.get(item).sprite);
          const sprite = SPRITES.get(spriteId);
          group.push({sprite, value: recipe});
        }
      }
      if (!group.length) continue;
      groups.push(group);
    }
  } else if (choice == CHOICE.splitterItemFilter ||
      choice == CHOICE.inserterItemFilter) {
    groups.push([{sprite: SPRITES.get(S.crossIcon)}]);
    for (let g of ITEM_GROUPS) {
      const group = [];
      for (let item of g) {
        const sprite = SPRITES.get(item.sprite);
        group.push({sprite, value: item.name});
      }
      if (!group.length) continue;
      groups.push(group);
    }
  }
  return groups;
};


export {UiChoice, CHOICE};
