import {Inventory} from './inventory.js'
import {CHARACTER_CRAFTING} from './recipe-definitions.js'
import {ITEMS} from './item-definitions.js'

function Character() {
  this.inventory = new Inventory(80);
  
  this.chestIndex = new Map();
  
  this.craftingQueue = [];
  this.craftingUpdate = 0;
  this.craftingItems = [];
  this.unableToCraftItem = 0;
  this.autoPlaceCount = 0;
}

Character.prototype.update = function(time, gameMap) {
  if (!this.craftingUpdate && this.craftingQueue.length) {
    const entry = this.craftingQueue[0];
    this.craftingUpdate = time + entry.duration;
  }
  if (time < this.craftingUpdate || !this.craftingQueue.length) return;
  const entry = this.craftingQueue[0];
  if (entry.autoPlace?.length) {
    const entity = entry.autoPlace.shift();
    this.autoPlaceCount--;
    if (!gameMap.replaceGhost(entity, time)) {
      this.insertItem(entry.item, 1);
    }
  }
  if (!--entry.amount) {
    if (entry.output) {
      this.insertItem(entry.item, entry.output);
    }
    this.craftingQueue.shift();
  }
  if (this.craftingQueue.length) {
    const entry = this.craftingQueue[0];
    this.craftingUpdate = time + entry.duration;
  } else {
    this.craftingUpdate = 0;
  }
};

Character.prototype.getItemCount = function(item) {
  const chests = this.chestIndex.get(item);
  let count = 0;
  if (chests) {
    for (let chest of chests) {
      count += chest.outputInventory.getItemCount(item);
    }
  }
  return count + this.inventory.getItemCount(item);
};

Character.prototype.extractItem = function(item, amount = 1) {
  if (this.inventory.getItemCount(item) >= 1) {
    amount -= this.inventory.extract(item, amount);
  }
  if (!amount) return true;
  const chests = this.chestIndex.get(item);
  if (!chests) return false;
  for (let chest of chests) {
    if (!chest.outputInventory.getItemCount(item)) continue;
    amount -= chest.outputInventory.extract(item, amount);
    if (!amount) return true;
  }
  return false;
};

Character.prototype.insertItem = function(item, amount = 1) {
  return this.inventory.insert(item, amount);
};

Character.prototype.canCraftItem = function(item) {
  this.craftingItems.fill(0);
  return this.canCraftHelper(item);
};

/** If amount is undefined we don't consider available items. */
Character.prototype.canCraftHelper = function(item, amount) {
  if (amount) {
    const available = this.getItemCount(item);
    let used = 0, i = 0;
    if (available) {
      for (; i < this.craftingItems.length; i += 2) {
        if (!this.craftingItems[i]) break;
        if (this.craftingItems[i] == item) {
          used = this.craftingItems[i + 1];
          break;
        }
      }
    }
    if (available - used >= 1) {
      const take = Math.min(available - used, amount);
      if (!this.craftingItems[i]) {
        this.craftingItems[i] = item;
        this.craftingItems[i + 1] = take;
      } else {
        this.craftingItems[i + 1] += take;
      }
      amount -= take;
    }
    if (!amount) return true;
  } else {
    amount = 1;
  }
  const recipe = CHARACTER_CRAFTING.get(item);
  if (!recipe) return false;
  const outAmount = recipe.outputs.find(el => el.item == item).amount;
  for (let ing of recipe.inputs) {
    const ingAmount = Math.ceil(amount / outAmount) * ing.amount;
    if (!ingAmount) continue;
    if (!this.canCraftHelper(ing.item, ingAmount))
      return false;
  }
  return true;
};

/** entity is the ghost entity that should be replaced upon completion. */
Character.prototype.craftItem = function(item, entity) {
  if (this.canCraftItem(item)) {
    const i = this.craftItemHelper(item);
    const entry = this.craftingQueue[i];
    if (!entry.autoPlace) entry.autoPlace = [entity];
    else entry.autoPlace.push(entity);
    this.autoPlaceCount++;
  } else {
    this.unableToCraftItem = item;
  }
};

function CraftingEntry(item, amount, recipe) {
  this.item = item;
  this.amount = amount;
  this.duration = recipe.duration;
  this.autoPlace = undefined;
  this.output = 0; // Output going into the player inventory.
  this.sprite = recipe.sprite ?? ITEMS.get(item).sprite;
}

/**
 * If amount is undefined we don't consider available items.
 */
Character.prototype.craftItemHelper = function(item, amount) {
  if (amount) {
    const available = Math.min(amount, this.getItemCount(item));
    if (available) {
      this.extractItem(item, available);
    }
    amount -= available;
    if (amount <= 0) return 0;
  } else {
    amount = 1;
  }
  const recipe = CHARACTER_CRAFTING.get(item);
  if (!recipe) return false;
  const outAmount = recipe.outputs.find(el => el.item == item).amount;
  let result = 0;
  for (let ing of recipe.inputs) {
    const ingAmount = Math.ceil(amount / outAmount) * ing.amount;
    const i = this.craftItemHelper(ing.item, ingAmount);
    result = Math.max(result, i);
  }
  const crafts = Math.ceil(amount / outAmount);
  for (let i = result; i < this.craftingQueue.length; i++) {
    const entry = this.craftingQueue[i];
    if (entry.item == item) {
      entry.amount += crafts;
      entry.output += crafts * outAmount - amount;
      return i;
    }
  }
  const entry = new CraftingEntry(item, crafts, recipe);
  if (amount < crafts * outAmount) {
    entry.output += crafts * outAmount - amount;
  }
  this.craftingQueue.push(entry);
  return this.craftingQueue.length - 1;
};

Character.prototype.addChest = function(entity) {
  const inventory = entity.outputInventory;
  let changed = false;
  for (let i = 0; i < inventory.capacity; i++) {
    const item = inventory.items[i];
    if (!item) continue;
    if (!this.chestIndex.has(item)) {
      this.chestIndex.set(item, []);
    }
    const chests = this.chestIndex.get(item);
    if (chests.includes(entity)) continue;
    chests.push(entity);
    changed = true;
  }
  return changed;
};

Character.prototype.removeChest = function(entity) {
  for (let chests of this.chestIndex.values()) {
    if (!chests.includes(entity)) continue;
    chests.splice(chests.indexOf(entity), 1);
  }
};


export {Character};
