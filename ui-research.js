import {COLOR, FONT, SHORT_VIBRATE} from './ui-properties.js'
import {SPRITES, S} from './sprite-pool.js'
import {UiButton, BUTTON} from './ui-button.js';
import {Scroller} from './ui-window.js';
import {TECHNOLOGIES, MODE} from './technology-definitions.js';
import {ENTITIES} from './entity-definitions.js';
import {TYPE, STATE} from './entity-properties.js';
import {PROTO_TO_RECIPE} from './recipe-definitions.js';
import {ITEMS, FLUIDS, FLUID_START, FLUID_END} from './item-definitions.js';


function UiResearchHud(ui) {
  this.x = this.y = 0;
  this.ui = ui;
  this.world = undefined;
  this.completedBlink = 0;
  
  this.openButton = new UiButton(this, 10, 10);
  this.openButton.setButton(BUTTON.research, S.researchIcon);
}

UiResearchHud.prototype.set = function(world) {
  this.world = world;
};

UiResearchHud.prototype.draw = function(ctx, time) {
  this.openButton.draw(ctx);
  
  const blink = this.completedBlink > time &&
      Math.floor((this.completedBlink - time) / 300) % 2 == 0;
  if (blink) {
    ctx.strokeStyle = COLOR.progressBar;
    ctx.lineWidth = 2;
    ctx.strokeRect(this.x + 10, this.y + 10, 40, 40);
  }
  
  if (this.world.researchQueue.length) {
    const tech = this.world.researchQueue[0];
    const s = SPRITES.get(tech.sprite ?? S.researchIcon);
    ctx.drawImage(s.image,
        s.x, s.y, s.width, s.height,
        this.x + 60, this.y + 16, 32, 32);
    const progress = (this.world.researchProgress.get(tech.prototypeName) ?? 0) /
        tech.amount;
    ctx.beginPath();
    ctx.moveTo(this.x + 60, this.y + 50);
    ctx.lineTo(this.x + 60 + 32 * progress, this.y + 50);
    ctx.lineWidth = 2;
    ctx.strokeStyle = COLOR.progressBar;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(this.x + 60 + 32 * progress, this.y + 50);
    ctx.lineTo(this.x + 92, this.y + 50);
    ctx.strokeStyle = COLOR.border1;
    ctx.stroke();
  }
};

UiResearchHud.prototype.inBounds = function(t) {
  return this.openButton.inBounds(t);
};

UiResearchHud.prototype.touchStart = function(e) {
  this.openButton.touchStart(e);
};

UiResearchHud.prototype.touchMove = function(e) {
  this.openButton.touchMove(e);
};

UiResearchHud.prototype.touchEnd = function(e) {
  this.openButton.touchEnd(e);
};

const TECH_STATE = {
  researched: 1,
  available: 2,
  notAvailable: 3,
};
const HEIGHT = 56;

function UiResearchScreen(game, canvas) {
  this.game = game;
  this.width = canvas.width;
  this.height = canvas.height;
  this.world = undefined;
  
  this.listScroller = new Scroller(0,
      (TECHNOLOGIES.size - 1) * HEIGHT - this.height + 470);
  this.technologies = undefined;
  this.pressedIndex = 0;
  this.lastUpdate = 0;
  this.selectedTech = undefined;
}

UiResearchScreen.prototype.set = function(world) {
  this.world = world;
  this.technologies = [...TECHNOLOGIES.values()
      .filter(tech => tech.mode != MODE.initial)
      .map(tech => ({
        tech,
        state: world.technologies.has(tech.prototypeName) ?
            TECH_STATE.researched :
            tech.requiredTechnology.every(n => world.technologies.has(n)) ?
            TECH_STATE.available : TECH_STATE.notAvailable,
      }))].sort((a, b) => a.state - b.state);
  const firstAvailable = this.technologies.findIndex(t => t.state != TECH_STATE.researched);
  this.listScroller.pos = firstAvailable >= 0 ? firstAvailable * HEIGHT : 0;
  this.selectedTech = this.technologies.find(t => t.tech == world.researchQueue[0]);
};

UiResearchScreen.prototype.update = function(time) {
  this.listScroller.update(time - this.lastUpdate);
  this.lastUpdate = time;
};

UiResearchScreen.prototype.draw = function(ctx) {
  ctx.fillStyle = COLOR.background2;
  ctx.fillRect(0, 0, this.width, this.height);
  
  {
    const x = 15, y = 10, w = 63;
    ctx.lineWidth = 2;
    ctx.lineCap = "butt";
    ctx.strokeStyle = COLOR.progressBar;
    for (let i = 0; i < this.world.researchQueue.length; i++) {
      const tech = this.world.researchQueue[i];
      ctx.fillStyle = this.pressedIndex == -i - 6 ?
          COLOR.background3 : COLOR.researchAvailableBackground;
      ctx.fillRect(x + i * w + 5, y, 50, 50);
      const s = SPRITES.get(tech.icon ?? S.researchIcon);
      ctx.drawImage(s.image, s.x, s.y, s.width, s.height,
          x + i * w + 7, y + 2, 46, 46);
      const progress = (this.world.researchProgress.get(tech.prototypeName) ?? 0) /
          tech.amount;
      ctx.beginPath();
      ctx.moveTo(x + i * w + 5, y + 50);
      ctx.lineTo(x + i * w + 5 + 50 * progress, y + 50);
      ctx.stroke();
    }
  }
  
  if (this.selectedTech) {
    const x = 15, y = 80, w = this.width;
    const tech = this.selectedTech.tech;
    const isGather = tech.mode == MODE.obtainItems;
    ctx.fillStyle = this.selectedTech.state == TECH_STATE.available ?
        COLOR.researchAvailableBackground :
        this.selectedTech.state == TECH_STATE.notAvailable ? COLOR.researchNotAvailableBackground :
        COLOR.background1;
    ctx.fillRect(0, y, w, 76);
    
    if (tech.icon) {
      const s = SPRITES.get(tech.icon);
      ctx.drawImage(s.image, s.x, s.y, s.width, s.height,
          x + 10, y + 6, 64, 64);
    } else {
      const s = SPRITES.get(S.researchIcon);
      ctx.drawImage(s.image, s.x, s.y, s.width, s.height,
          x + 18, y + 14, 48, 48);
    }
    
    ctx.font = FONT.mono20;
    ctx.textBaseline = "middle";
    ctx.textAlign = "start";
    ctx.fillStyle = COLOR.primary;
    ctx.fillText(tech.label, x + 90, y + 41);
    
    const progress = (this.world.researchProgress.get(tech.prototypeName) ?? 0) /
        tech.amount;
    ctx.beginPath();
    ctx.moveTo(0, y + 76);
    ctx.lineTo(w * progress, y + 76);
    ctx.lineWidth = 2;
    ctx.strokeStyle = COLOR.progressBar;
    ctx.stroke();
    
    {
      const x = 20, y = 160;
      ctx.fillStyle = COLOR.primary;
      ctx.font = FONT.sans16;
      ctx.fontVariantCaps = FONT.sansVariantCaps;
      ctx.fillText(isGather ? "Gather" : "Research", x, y + 8);
      ctx.fillText("Reward", x, y + 68);
      if (this.selectedTech.state == TECH_STATE.notAvailable) {
        ctx.fillText("Requires", x, y + 128);
      }
      ctx.fontVariantCaps = "normal";
    }
    
    {
      const x = 20, y = 174;
      let dx = 0;
      if (!isGather) {
        ctx.font = FONT.mono20;
        const text = tech.amount + "x " + (tech.duration / 1000) + "s";
        ctx.fillText(text, x, y + 21);
        dx = ctx.measureText(text).width + 10;
      }
      ctx.font = FONT.mono16;
      ctx.textAlign = "end";
      for (let i = 0; i < tech.requiredItems.length; i++) {
        const item = tech.requiredItems[i];
        const spriteId = item >= FLUID_START && item < FLUID_END ?
            FLUIDS.get(item).sprite :
            ITEMS.get(item).sprite;
        const s = SPRITES.get(spriteId);
        ctx.drawImage(s.image, s.x, s.y, s.width, s.height,
            x + i * 38 + dx, y + 6, 32, 32);
        if (isGather) {
          ctx.fillText(tech.amount, x + i * 38 + 32, y + 29);
        }
      }
    }
    
    {
      const y = 234;
      const count = tech.unlockEntities.length + tech.unlockRecipes.length;
      for (let i = 0; i < count; i++) {
        if (i < tech.unlockEntities.length) {
          const def = ENTITIES.get(tech.unlockEntities[i]);
          const s = SPRITES.get(def.icon);
          ctx.drawImage(s.image, s.x, s.y, s.width, s.height,
              x + i * 50 + 10, y + 6, 32, 32);
        } else {
          const recipe = PROTO_TO_RECIPE.get(tech.unlockRecipes[i - tech.unlockEntities.length]);
          const item = recipe.outputs[0].item;
          const spriteId = recipe.sprite ??
              (item >= FLUID_START && item < FLUID_END ?
              FLUIDS.get(item).sprite :
              ITEMS.get(item).sprite);
          const s = SPRITES.get(spriteId);
          ctx.drawImage(s.image, s.x, s.y, s.width, s.height,
              x + i * 50 + 10, y + 6, 32, 32);
        }
      }
    }
      
    if (this.selectedTech.state == TECH_STATE.notAvailable) {
      const x = 14, y = 294;
      for (let i = 0; i < tech.requiredTechnology.length; i++) {
        const other = this.technologies.find(t =>
            t.tech.prototypeName == tech.requiredTechnology[i]);
        if (!other) continue;
        if (other.state != TECH_STATE.researched || this.pressedIndex == -12 - i) {
          ctx.fillStyle = this.pressedIndex == -12 - i ?
              COLOR.background3 :
              other.state == TECH_STATE.available ?
              COLOR.researchAvailableBackground : COLOR.researchNotAvailableBackground;
          ctx.fillRect(x + i * 38 + 8, y + 4, 36, 36);
        }
        const s = SPRITES.get(other.tech.sprite ?? S.researchIcon);
        ctx.drawImage(s.image, s.x, s.y, s.width, s.height,
            x + i * 38 + 10, y + 6, 32, 32);
      }
    } else if (this.selectedTech.state == TECH_STATE.available &&
        !isGather) {
      const x = 20, y = 285;
      ctx.font = FONT.mono20;
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      const pos = this.world.researchQueue.indexOf(tech);
      if (pos != -1) {
        ctx.fillStyle = this.pressedIndex == -3 ?
            COLOR.buttonBackgroundPressed : COLOR.buttonBackground;
        ctx.fillRect(x, y, 40, 40);
        ctx.fillStyle = this.pressedIndex == -4 ?
            COLOR.buttonBackgroundPressed : COLOR.buttonBackground;
        ctx.fillRect(x + 50, y, this.width - 140, 40);
        ctx.fillStyle = this.pressedIndex == -5 ?
            COLOR.buttonBackgroundPressed : COLOR.buttonBackground;
        ctx.fillRect(this.width - 60, y, 40, 40);
        ctx.strokeStyle = COLOR.buttonBorder;
        ctx.strokeRect(x, y, 40, 40);
        ctx.strokeRect(x + 50, y, this.width - 140, 40);
        ctx.strokeRect(this.width - 60, y, 40, 40);
        ctx.fillStyle = pos ?
            COLOR.primary : COLOR.disabled;
        ctx.fillText("<", x + 20, y + 21);
        ctx.fillStyle = COLOR.primary;
        ctx.fillText("Cancel Research", this.width / 2, y + 21);
        ctx.fillStyle = pos < this.world.researchQueue.length - 1 ?
            COLOR.primary : COLOR.disabled;
        ctx.fillText(">", this.width - 40, y + 21);
      } else {
        ctx.fillStyle = this.pressedIndex == -2 ?
            COLOR.buttonBackgroundPressed : COLOR.buttonBackground;
        ctx.fillRect(x, y, this.width - 40, 40);
        ctx.strokeStyle = COLOR.buttonBorder;
        ctx.strokeRect(x, y, this.width - 40, 40);
        ctx.fillStyle = this.world.researchQueue.length < 6 ?
            COLOR.primary : COLOR.disabled;
        ctx.fillText("Research", this.width / 2, y + 21);
      }
    }
  }
  
  {
    const x = 20, y = 350, w = this.width- 40,
        h = this.height - 470, pos = this.listScroller.pos;
    ctx.font = FONT.mono20;
    ctx.textBaseline = "middle";
    ctx.textAlign = "start";
    ctx.strokeStyle = COLOR.border2;
    ctx.lineWidth = 1;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 5);
    ctx.clip();
    for (let i = 0; i < this.technologies.length; i++) {
      const dy = i * HEIGHT - pos;
      if (dy < -HEIGHT || dy > h) continue;
      const t = this.technologies[i];
      ctx.fillStyle = i == this.pressedIndex - 1 ?
          COLOR.background3 : 
          t.state == TECH_STATE.available ?
           COLOR.researchAvailableBackground :
          t.state == TECH_STATE.notAvailable ? COLOR.researchNotAvailableBackground :
          COLOR.background1;
      ctx.fillRect(x, y + dy, w, HEIGHT);
      
      if (t.tech.icon) {
        const s = SPRITES.get(t.tech.icon);
        ctx.drawImage(s.image, s.x, s.y, s.width, s.height,
            x + 18, y + dy + 4, 48, 48);
      } else {
        const s = SPRITES.get(S.researchIcon);
        ctx.drawImage(s.image, s.x, s.y, s.width, s.height,
            x + 18, y + dy + 4, 48, 48);
      }
      
      ctx.fillStyle = COLOR.primary;
      ctx.fillText(t.tech.label, x + 82, y + dy + HEIGHT / 2 + 1);
      
      ctx.strokeRect(x, y + dy, w, HEIGHT);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 5);
    ctx.stroke();
  }
  
  {
    const x = 20, y = this.height - 100;
    ctx.fillStyle = this.pressedIndex == -1 ?
        COLOR.buttonBackgroundPressed : COLOR.buttonBackground;
    ctx.fillRect(x, y, this.width - 40, 80);
    ctx.strokeStyle = COLOR.buttonBorder;
    ctx.strokeRect(x, y, this.width - 40, 80);
    ctx.fillStyle = COLOR.primary;
    ctx.font = FONT.mono32;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText("Continue", this.width / 2, y + 41);
  }
};

UiResearchScreen.prototype.touchStart = function(e, doubleTap) {
  const w = this.width, h = this.height;
  const {clientX: px, clientY: py} = e.touches[0];
  
  const w2 = (w - 40) / 6;
  if (px > 20 && px < w - 40 &&
      py > 20 && py < 20 + w2 - 10) {
    const i = (px - 15) % 63;
    if (i < 5 || i > 55) return;
    this.pressedIndex = -6 - Math.floor((px - 15) / 63);
    return;
  }
  if (px > 20 && px < w - 40 &&
      py > h - 100 && py < h - 20) {
    this.pressedIndex = -1;
    return;
  }
  if (this.selectedTech?.state == TECH_STATE.notAvailable &&
      px > 22 && py > 298 && py < 334) {
    if ((px - 22) % 38 >= 36) return;
    const i = Math.floor((px - 22) / 38);
    if (i >= this.selectedTech.tech.requiredTechnology.length) return;
    this.pressedIndex = -12 - i;
  }
  if (px > 20 && px < w - 40 &&
      py > 350 && py < h - 120) {
    this.pressedIndex = 1 + Math.floor(
        (py - 350 + this.listScroller.pos) / HEIGHT);
  }
  const tech = this.selectedTech?.tech;
  if (this.selectedTech?.state == TECH_STATE.available &&
      tech.mode != MODE.obtainItems) {
    const pos = this.world.researchQueue.indexOf(tech)
    if (pos != -1) {
      if (px > 20 && px < 60 &&
          py > 285 && py < 325) {
        if (pos) {
          this.pressedIndex = -3;
        }
      }
      if (px > 70 && px < w - 70 &&
          py > 285 && py < 325) {
        this.pressedIndex = -4;
      }
      if (px > w - 60 && px < w - 20 &&
          py > 285 && py < 325) {
        if (pos < this.world.researchQueue.length - 1) {
          this.pressedIndex = -5;
        }
      }
    } else {
      if (px > 20 && px < w - 20 &&
          py > 285 && py < 325) {
        if (this.world.researchQueue.length < 6) {
          this.pressedIndex = -2;
        }
      }
    }
  }
  if (this.pressedIndex > 0) {
    if (e.touches.length == 1 && !doubleTap) {
      this.listScroller.startDrag(py);
    }
  }
};

UiResearchScreen.prototype.touchMove = function(e) {
  if (this.listScroller.isDragging) {
    this.listScroller.moveDrag(e.touches[0].clientY);
  }
  if (this.pressedIndex) {
    this.pressedIndex = 0;
  }
};

UiResearchScreen.prototype.touchEnd = function(e) {
  if (this.listScroller.isDragging) {
    this.listScroller.endDrag();
  }
  const queue = this.world.researchQueue;
  if (this.pressedIndex == -1) {
    this.game.continuePlay();
    navigator.vibrate(SHORT_VIBRATE);
  } else if (this.pressedIndex > 0) {
    this.selectedTech = this.technologies[this.pressedIndex - 1];
    navigator.vibrate(SHORT_VIBRATE);
  } else if (this.pressedIndex == -2) {
    queue.push(this.selectedTech.tech);
    if (queue.length == 1) {
      this.world.gameMap.touchEntities(TYPE.lab, STATE.noResearch, this.world.playTime);
    }
    navigator.vibrate(SHORT_VIBRATE);
  } else if (this.pressedIndex == -3) {
    const pos = queue.indexOf(this.selectedTech.tech);
    queue.splice(pos, 1);
    queue.splice(pos - 1, 0, this.selectedTech.tech);
    navigator.vibrate(SHORT_VIBRATE);
  } else if (this.pressedIndex == -4) {
    const pos = queue.indexOf(this.selectedTech.tech);
    queue.splice(pos, 1);
    navigator.vibrate(SHORT_VIBRATE);
  } else if (this.pressedIndex == -5) {
    const pos = queue.indexOf(this.selectedTech.tech);
    queue.splice(pos, 1);
    queue.splice(pos + 1, 0, this.selectedTech.tech);
    navigator.vibrate(SHORT_VIBRATE);
  } else if (this.pressedIndex <= -6 && this.pressedIndex > -12) {
    const tech = queue[-6 - this.pressedIndex]
    this.selectedTech = this.technologies.find(t => t.tech == tech);
    navigator.vibrate(SHORT_VIBRATE);
  } else if (this.pressedIndex <= -12) {
    const name = this.selectedTech.tech.requiredTechnology[-12 - this.pressedIndex];
    this.selectedTech = this.technologies.find(t => t.tech.prototypeName == name);
    navigator.vibrate(SHORT_VIBRATE);
  }
  this.pressedIndex = 0;
};

export {UiResearchHud, UiResearchScreen};
