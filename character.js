import {Inventory} from './inventory.js'


function Character() {
  this.inventory = new Inventory(80);
  
  this.chestIndex = new Map();
}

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

Character.prototype.extractItem = function(item) {
  if (this.inventory.getItemCount(item)) {
    return this.inventory.extract(item, 1);
  }
  const chests = this.chestIndex.get(item);
  if (!chests) return 0;
  for (let chest of chests) {
    if (!chest.outputInventory.getItemCount(item)) continue;
    return chest.outputInventory.extract(item, 1);
  }
  return 0;
};

Character.prototype.insertItem = function(item) {
  return this.inventory.insert(item, 1);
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
