import {COLOR, SHORT_VIBRATE} from './ui-properties.js';
import {SPRITES} from './sprite-pool.js';
import {CHOICE} from './ui-choice.js';
import {TYPE, STATE} from './entity-properties.js';

const BUTTON = {
  none: 0,
  assemblerRecipe: 1,
  deleteEntity: 2,
  gameMenu: 3,
  windUp: 4,
  snakeBelt: 5,
  connectUnderground: 6,
  inventory: 7,
  research: 8,
};

function UiButton(parent, x, y) {
  this.parent = parent;
  this.x = x;
  this.y = y;
  
  this.name = 0;
  this.sprite = 0;
  
  this.pressed = false;
}

UiButton.prototype.setButton = function(name, sprite) {
  this.name = name;
  this.sprite = sprite ?? this.sprite;
  return this;
};

UiButton.prototype.draw = function(ctx) {
  if (!this.name) return;
  const x = Math.floor(this.parent.x + this.x),
        y = Math.floor(this.parent.y + this.y);
  
  ctx.fillStyle = this.pressed ?
      COLOR.buttonBackgroundPressed : COLOR.buttonBackground;
  ctx.fillRect(x, y, 40, 40);
  ctx.lineWidth = 1;
  ctx.strokeStyle = COLOR.buttonBorder;
  ctx.strokeRect(x, y, 40, 40);
  window.numberOtherDraws += 2;
  
  const sprite = SPRITES.get(this.sprite);
  ctx.drawImage(sprite.image,
      sprite.x, sprite.y,
      sprite.width, sprite.height,
      x + 4, y + 4, 32, 32)
  window.numberImageDraws++;
};

UiButton.prototype.inBounds = function(t) {
  const x = Math.floor(this.parent.x + this.x),
        y = Math.floor(this.parent.y + this.y);
 
  return !(x > t.clientX || t.clientX > x + 40 ||
      y > t.clientY || t.clientY > y + 40);
};

UiButton.prototype.touchStart = function(e) {
  if (!this.name) return;
  const x = Math.floor(this.parent.x + this.x),
        y = Math.floor(this.parent.y + this.y);
  const t = e.touches[0];
 
  if (x > t.clientX || t.clientX > x + 40 ||
      y > t.clientY || t.clientY > y + 40) return;
  
  this.pressed = true;
};

UiButton.prototype.touchMove = function(e) {
  if (this.pressed) {
    this.pressed = false;
  }
};

UiButton.prototype.touchEnd = function(e) {
  if (!this.name) return;
  const x = Math.floor(this.parent.x + this.x),
        y = Math.floor(this.parent.y + this.y);
  const t = e.changedTouches[0];
 
  if (x > t.clientX || t.clientX > x + 40 ||
      y > t.clientY || t.clientY > y + 40) return;
  
  if (!this.pressed) return;
  this.pressed = false;
  
  if (this.name == BUTTON.assemblerRecipe) {
    this.parent.entityUi.recipeChoice.openChoice(
        CHOICE.assemblerRecipe, this.parent.selectedEntity);
    navigator.vibrate(SHORT_VIBRATE);
  } else if (this.name == BUTTON.deleteEntity) {
    this.parent.ui.world.gameMap.playerDeleteEntity(
        this.parent.selectedEntity);
    this.parent.set();
    navigator.vibrate(SHORT_VIBRATE);
  } else if (this.name == BUTTON.gameMenu) {
    this.parent.ui.game.openMenu();
    navigator.vibrate(SHORT_VIBRATE);
  } else if (this.name == BUTTON.windUp) {
    const entity = this.parent.selectedEntity;
    entity.energyStored += Math.round(1 / entity.energyConsumption);
    const limit = entity.type == TYPE.mine ||
        entity.type == TYPE.inserter ? 150 : 10;
    if (entity.energyStored > limit) {
      entity.energyStored = limit;
    }
    if (entity.state == STATE.noEnergy) {
      entity.nextUpdate = this.parent.ui.game.playTime;
    }
    navigator.vibrate(SHORT_VIBRATE);
  } else if (this.name == BUTTON.snakeBelt) {
    const entity = this.parent.selectedEntity;
    this.parent.ui.gameMapInput.setSnakeBeltMode(entity);
    navigator.vibrate(SHORT_VIBRATE);
  } else if (this.name == BUTTON.connectUnderground) {
    const entity = this.parent.selectedEntity;
    this.parent.ui.gameMapInput.setUndergroundExitMode(entity);
    navigator.vibrate(SHORT_VIBRATE);
  } else if (this.name == BUTTON.inventory) {
    const uiWindow = this.parent.ui.window;
    uiWindow.set(this.parent.ui.world.character);
    const buildMenu = this.parent.ui.buildMenu;
    buildMenu.setSelectedEntry();
    navigator.vibrate(SHORT_VIBRATE);
  } else if (this.name == BUTTON.research) {
    const game = this.parent.ui.game;
    game.openResearchScreen();
    navigator.vibrate(SHORT_VIBRATE);
  }
};

UiButton.prototype.touchLong = function() {
  
};

export {UiButton, BUTTON};
