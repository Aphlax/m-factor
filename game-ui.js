import {Entity} from './entity.js';
import {GameMapInput} from './game-map-input.js';
import {UiWindow} from './ui-window.js';
import {UiBuildMenu} from './ui-build-menu.js';
import {UiRotateButton} from './ui-rotate-button.js';
import {UiCharacter} from './ui-character.js';
import {UiResearchHud} from './ui-research.js';
import {UiButton, BUTTON} from './ui-button.js';
import {TYPE, RESOURCE_LABELS} from './entity-properties.js';
import {SPRITES} from './sprite-pool.js';
import {ITEMS} from './item-definitions.js';
import {COLOR} from './ui-properties.js';
import {S} from './sprite-pool.js';
import {GameMap, MAP} from './game-map.js';

const MODE = {
  none: 0,
  map: 1,
  window: 2,
  buildMenu: 3,
  rotateButton: 4,
  menuButton: 5,
  uiCharacter: 6,
  research: 7,
};
const LONG_TOUCH_DURATION = 400;
const DOUBLE_TAP_INTERVAL = 400;

function GameUi(game, canvas) {
  this.game = game;
  this.world = undefined;
  this.gameMapInput = new GameMapInput(this);
  this.window = new UiWindow(this, canvas);
  this.window.initialize();
  this.buildMenu = new UiBuildMenu(this, canvas);
  this.rotateButton = new UiRotateButton(this, canvas);
  this.uiCharacter = new UiCharacter(this, canvas);
  this.research = new UiResearchHud(this);
  this.menuButton = new UiButton({x: 0, y: 0, ui: this}, canvas.width - 50, 10);
  this.menuButton.setButton(BUTTON.gameMenu, S.menuIcon);
  
  this.mode = MODE.none;
  this.lastUpdate = 0;
  this.dragItem = 0;
  this.dragAmount = 0;
  
  this.shortTouch = false;
  this.longTouchEnd = 0;
  this.longTouch = false;
  this.longTouchIndicator = 0;
  this.longTouchEvent = {touches: [{}]};
  this.longTouchEvent.changedTouches = this.longTouchEvent.touches;
  this.doubleTapStart = 0;
  this.doubleTap = false;
}

GameUi.prototype.setWorld = function(world) {
  this.world = world;
  this.gameMapInput.set(world.gameMap);
  this.buildMenu.reset();
  this.window.set();
  this.uiCharacter.set(world.character);
  this.research.set(world);
};

GameUi.prototype.update = function(time) {
  if (this.longTouchEnd && time >= this.longTouchEnd) {
    this.longTouchEnd = 0;
    this.longTouch = true;
    this.shortTouch = false;
    navigator.vibrate(20);
    this.longTouchIndicator = time + 200;
    
    if (this.mode == MODE.window) {
      this.window.touchLong(this.longTouchEvent, this.doubleTap);
    } else if (this.mode == MODE.map) {
      this.gameMapInput.touchLong(this.longTouchEvent, this.doubleTap);
    } else if (this.mode == MODE.buildMenu) {
      this.buildMenu.touchLong(this.longTouchEvent, this.doubleTap);
    } else if (this.mode == MODE.rotateButton) {
      this.rotateButton.touchLong(this.longTouchEvent, this.doubleTap);
    }
  }
  
  const dt = time - this.lastUpdate;
  this.lastUpdate = time;
  this.window.update(dt);
  this.buildMenu.update(time, dt);
  const viewHeight = this.window.canvasHeight - this.window.height;
  if (this.world.gameMap.view.height != viewHeight) {
    this.world.gameMap.view.height = viewHeight;
  }
};

GameUi.prototype.drawGroundIndicators = function(ctx) {
  const entity = this.window.selectedEntity;
  if (entity && entity.type == TYPE.electricPole) {
    entity.drawPowerSupplyArea(ctx, this.gameMapInput.view);
  } else if (entity && entity.type == TYPE.mine) {
    entity.drawMineDrillArea(ctx, this.gameMapInput.view);
  }
}

GameUi.prototype.draw = function(ctx, time) {
  if (this.window.selectedEntity) {
    // Resources do not have drawSelection, but this still works...
    Entity.prototype.drawSelection.call(
        this.window.selectedEntity, ctx, this.gameMapInput.view);
    if (this.window.selectedEntity.type) {
      this.window.selectedEntity.drawIO(ctx, this.gameMapInput.view);
    }
  }
  
  this.gameMapInput.draw(ctx);
  this.buildMenu.draw(ctx, time);
  this.rotateButton.draw(ctx);
  this.uiCharacter.draw(ctx, this.world.playTime);
  this.research.draw(ctx, this.world.playTime); 
  this.window.draw(ctx, this.world.playTime);
  this.menuButton.draw(ctx);
  
  if (time < this.longTouchIndicator) {
    const intensity = 1 -  Math.abs((this.longTouchIndicator - time) - 100) / 100;
    ctx.globalAlpha = 0.2;
    ctx.strokeStyle = COLOR.longTouchIndicator;
    ctx.lineWidth = Math.floor(intensity * 10) * 2;
    ctx.strokeRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.lineWidth = Math.floor(intensity * 10);
    ctx.strokeRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.globalAlpha = 1;
    window.numberOtherDraws += 2;
  }
};

GameUi.prototype.dragStart = function(item, amount) {
  this.dragItem = item;
  this.dragAmount = amount;
};

GameUi.prototype.touchStart = function(e) {
  if (e.touches.length == 1) {
    this.longTouchEnd = this.lastUpdate + LONG_TOUCH_DURATION;
    this.longTouchEvent.touches[0].clientX =
        e.touches[0].clientX;
    this.longTouchEvent.touches[0].clientY =
        e.touches[0].clientY;
    this.shortTouch = true;
    if (this.doubleTapStart > this.lastUpdate) {
      this.doubleTap = true;
    }
  } else {
    this.shortTouch = false;
    if (this.longTouchEnd) {
      this.longTouchEnd = 0;
    }
  }
  if (this.mode == MODE.none) {
    if (this.window.inBounds(e.touches[0])) {
      this.mode = MODE.window;
    } else if (this.buildMenu.inBounds(e.touches[0])) {
      this.mode = MODE.buildMenu;
    } else if (this.rotateButton.inBounds(e.touches[0])) {
      this.mode = MODE.rotateButton;
    } else if (this.menuButton.inBounds(e.touches[0])) {
      this.mode = MODE.menuButton;
    } else if (this.uiCharacter.inBounds(e.touches[0])) {
      this.mode = MODE.uiCharacter;
    } else if (this.research.inBounds(e.touches[0])) {
      this.mode = MODE.research;
    } else {
      this.mode = MODE.map;
    }
  }
  if (this.mode == MODE.window) {
    this.window.touchStart(e, this.doubleTap);
  } else if (this.mode == MODE.map) {
    this.gameMapInput.touchStart(e, this.doubleTap);
  } else if (this.mode == MODE.buildMenu) {
    this.buildMenu.touchStart(e, this.doubleTap);
  } else if (this.mode == MODE.rotateButton) {
    this.rotateButton.touchStart(e, this.doubleTap);
  } else if (this.mode == MODE.menuButton) {
    this.menuButton.touchStart(e);
  } else if (this.mode == MODE.uiCharacter) {
    this.uiCharacter.touchStart(e);
  } else if (this.mode == MODE.research) {
    this.research.touchStart(e);
  }
};

GameUi.prototype.touchMove = function(e) {
  if (this.shortTouch) {
    this.shortTouch = false;
  }
  if (this.longTouchEnd) {
    this.longTouchEnd = 0;
  }
  if (this.mode == MODE.window) {
    this.window.touchMove(e, this.longTouch, this.doubleTap);
  } else if (this.mode == MODE.map) {
    this.gameMapInput.touchMove(e, this.longTouch, this.doubleTap);
  } else if (this.mode == MODE.buildMenu) {
    this.buildMenu.touchMove(e, this.longTouch, this.doubleTap);
  } else if (this.mode == MODE.rotateButton) {
    this.rotateButton.touchMove(e, this.longTouch, this.doubleTap);
  } else if (this.mode == MODE.menuButton) {
    this.menuButton.touchMove(e, this.longTouch, this.doubleTap);
  } else if (this.mode == MODE.uiCharacter) {
    this.uiCharacter.touchMove(e, this.longTouch, this.doubleTap);
  } else if (this.mode == MODE.research) {
    this.research.touchMove(e, this.longTouch, this.doubleTap);
  }
};

GameUi.prototype.touchEnd = function(e) {
  if (this.mode == MODE.window) {
    this.window.touchEnd(e, this.shortTouch, this.doubleTap);
  } else if (this.mode == MODE.map) {
    this.gameMapInput.touchEnd(e, this.shortTouch, this.doubleTap);
  } else if (this.mode == MODE.buildMenu) {
    this.buildMenu.touchEnd(e, this.shortTouch, this.doubleTap);
  } else if (this.mode == MODE.rotateButton) {
    this.rotateButton.touchEnd(e, this.shortTouch, this.doubleTap);
  } else if (this.mode == MODE.menuButton) {
    this.menuButton.touchEnd(e, this.shortTouch, this.doubleTap);
  } else if (this.mode == MODE.uiCharacter) {
    this.uiCharacter.touchEnd(e, this.shortTouch, this.doubleTap);
  } else if (this.mode == MODE.research) {
    this.research.touchEnd(e, this.shortTouch, this.doubleTap);
  }
  if (this.longTouchEnd) {
    this.longTouchEnd = 0;
  }
  if (this.shortTouch) {
    this.shortTouch = false;
    this.doubleTapStart = this.lastUpdate + DOUBLE_TAP_INTERVAL;
  }
  if (!e.touches.length) {
    if (this.longTouch) {
      this.longTouch = false;
    }
    if (this.doubleTap) {
      this.doubleTap = false;
    }
    this.mode = MODE.none;
  }
};

GameUi.prototype.mouseWheel = function(e) {
  this.gameMapInput.mouseWheel(e);
};

export {GameUi};
