import {COLOR} from './ui-properties.js'
import {SPRITES} from './sprite-pool.js'
import {UiButton, BUTTON} from './ui-button.js'
import {S} from './sprite-pool.js'

function UiCharacter(ui, canvas) {
  this.ui = ui;
  this.canvasHeight = canvas.height;
  this.character = undefined;
  
  this.mode = 0;
  this.inventoryButton = new UiButton({x: 0, y: 0, ui}, 5, canvas.height - 120);
  this.inventoryButton.setButton(BUTTON.inventory, S.inventoryIcon);
}

UiCharacter.prototype.set = function(character) {
  this.character = character;
};

UiCharacter.prototype.draw = function(ctx, playTime) {
  const {craftingQueue, autoPlaceCount, craftingUpdate} = this.character;
  ctx.fillStyle = COLOR.primary;
  ctx.textBaseline = "middle";
  ctx.lineWidth = 1;
  {
    const x = 12, y = this.canvasHeight - 124;
    for (let i = 0; i < 5 && i < craftingQueue.length; i++) {
      const entry = craftingQueue[i];
      
      if (entry.autoPlace) {
        ctx.strokeStyle = COLOR.autoPlaceBorder;
        ctx.beginPath();
        ctx.arc(x + 12, y - i * 32 - 20, 13, 0, 7.4);
        for (let j = 0; j < 8; j++) {
          const ax = Math.cos(j / 8 * 2 * Math.PI);
          const ay = Math.sin(j / 8 * 2 * Math.PI);
          ctx.moveTo(x + 12 + 15 * ax, y - i * 32 - 20 + 15 * ay);
          ctx.lineTo(x + 12 + 18 * ax, y - i * 32 - 20 + 18 * ay);
        }
        ctx.stroke();
      }
      
      if (i == 0) {
        ctx.strokeStyle = COLOR.craftingBorder;
        ctx.beginPath();
        if (!entry.autoPlace) {
          ctx.arc(x + 12, y - 20, 13, -0.5 * Math.PI, 1.5 * Math.PI);
        }
        const progress = 1 - (craftingUpdate - playTime) / entry.duration;
        ctx.arc(x + 12, y - 20, 14, -0.5 * Math.PI, (2 * progress - 0.5) * Math.PI);
        ctx.stroke();
      }
      
      const s = SPRITES.get(entry.sprite);
      ctx.drawImage(s.image, s.x, s.y, s.width, s.height,
          x, y - 32 - i * 32, 24, 24);
      ctx.font = "14px monospace";
      ctx.textAlign = "end";
      ctx.fillText(entry.amount, x + 22, y - 12 - i * 32);
    }
    if (craftingQueue.length > 5) {
      ctx.strokeStyle = COLOR.craftingBorder;
      ctx.beginPath();
      ctx.arc(x + 12, y - 180, 12, 0, 2 * Math.PI)
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillText("+" + (craftingQueue.length - 5), x + 12, y - 179);
    }
    ctx.textAlign = "start";
  }
  this.inventoryButton.draw(ctx);
};

UiCharacter.prototype.inBounds = function(t) {
  return this.inventoryButton.inBounds(t);
};

UiCharacter.prototype.touchStart = function(e) {
  if (this.inventoryButton.inBounds(e.touches[0])) {
    this.mode = 1;
    this.inventoryButton.touchStart(e);
  }
};

UiCharacter.prototype.touchMove = function(e) {
  if (this.mode == 1) {
    this.inventoryButton.touchMove(e);
  }
};

UiCharacter.prototype.touchEnd = function(e) {
  if (this.mode == 1) {
    this.inventoryButton.touchEnd(e);
  }
  this.mode = 0;
};

export {UiCharacter};
