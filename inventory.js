import {ITEMS} from './item-definitions.js';

function Inventory(capacity) {
  this.capacity = capacity;
  this.items = [];
  this.amounts = [];
  this.filters = undefined;
  this.isFilteredSlots = false;
  this.bar = 0;
}

Inventory.prototype.setFilters = function(filters) {
  if (this.isFilteredSlots && (filters?.length ?? 0) != this.capacity) {
    throw new Error("Invalid filters");
  }
  this.filters = filters;
  return this;
};

Inventory.prototype.setIsFilteredSlots = function(value) {
  if ((this.filters?.length ?? 0) != this.capacity && value) {
    throw new Error("Invalid isFilteredSlots");
  }
  this.isFilteredSlots = value;
  return this;
};

/**
 * Returns the itemId of an allowed item,
 * otherwise returns -1 if the inventory
 * is full or 0 if none of the items can be
 * inserted.
 */
Inventory.prototype.allowsItems = function(a, b, c) {
  if (this.filters && this.isFilteredSlots) {
    let full = false;
    for (let i = 0; i < this.filters.length; i++) {
      const filter = this.filters[i].item;
      if (!filter) continue;
      if (a != filter && b != filter &&
          c != filter)
        continue;
      if (!this.items[i] ||
          this.amounts[i] < this.filters[i].amount * 2) {
        if (filter == a) return a;
        if (filter == b) return b;
        if (filter == c) return c;
      } else {
        full = true;
      }
    }
    return full ? -1 : 0;
  }
  if (this.filters) {
    if (this.items.length < this.capacity - this.bar) {
      for (let filter of this.filters) {
        if (!filter.item) continue;
        if (a == filter.item) return a;
        if (b == filter.item) return b;
        if (c == filter.item) return c;
      }
      return 0;
    }
    // All slots occupied, e.g. fuel slot with one present.
    let full = true;
    const len = Math.min(this.items.length, this.capacity - this.bar);
    for (let i = 0; i < len; i++) {
      const item = this.items[i];
      for (let filter of this.filters) {
        if (!filter.item) continue;
        if (item == filter.item) {
          if (this.amounts[i] < filter.amount * 2) {
            if (item == a || item == b || item == c) {
              return item;
            }
            full = false;
          }
          break;
        }
      }
    }
    return full ? -1 : 0;
  }
  if (this.items.length < this.capacity - this.bar) {
    return a;
  }
  // Each spot is full, ckeck if a stack is incomplete.
  let stackSize = 0, full = true;
  const len = Math.min(this.items.length, this.capacity - this.bar);
  for (let i = 0; i < len; i++) {
    const item = this.items[i];
    if (!i || item != this.items[i - 1]) {
      stackSize = ITEMS.get(item).stackSize;
    }
    if (this.amounts[i] < stackSize) {
      if (item == a) return a;
      if (item == b) return b;
      if (item == c) return c;
      full = false;
    }
  }
  return full ? -1 : 0;
};

Inventory.prototype.insert = function(item, amount) {
  if (this.filters && this.isFilteredSlots) {
    for (let i = 0; i < this.filters.length; i++) {
      if (this.filters[i].item != item) continue;
      const stackSize = ITEMS.get(item).stackSize;
      const limit = Math.max(stackSize,
          Math.floor((this.filters[i].amount ?? 0) * 2.2));
      if (!this.items[i]) {
        this.items[i] = item;
        this.amounts[i] = Math.min(amount, limit);
        return this.amounts[i];
      }
      if (this.amounts[i] >= limit) return 0;
      const transfer = Math.min(amount, limit - this.amounts[i]);
      this.amounts[i] += transfer;
      return transfer;
    }
    return 0;
  }
  if (this.filters) {
    let included = false;
    for (let i = 0; i < this.filters.length; i++) {
      if (this.filters[i].item != item){
        included = true
        break;
      }
    }
    if (!included) return 0;
  }
  let count = 0, insertIndex = this.items.length;
  const stackSize = ITEMS.get(item).stackSize;
  const len = Math.min(this.items.length, this.capacity - this.bar);
  for (let i = 0; i < len; i++) {
    if (this.items[i] == item && this.amounts[i] < stackSize) {
      const transfer = Math.min(amount - count, stackSize - this.amounts[i]);
      this.amounts[i] += transfer;
      count += transfer;
      if (count == amount) break;
    }
    if (this.items[i] > item && i < insertIndex) {
      insertIndex = i;
    }
  }
  while (count != amount && this.items.length < this.capacity - this.bar) {
    this.items.splice(insertIndex, 0, item);
    const transfer = Math.min(amount - count, stackSize);
    this.amounts.splice(insertIndex, 0, transfer);
    count += transfer;
    insertIndex++;
  }
  return count;
};

Inventory.prototype.getItemCount = function(item) {
  let count = 0;
  for (let i = 0; i < this.capacity; i++) {
    if (this.items[i] == item) {
      count += this.amounts[i];
    } else if (count) break;
  }
  return count;
};

Inventory.prototype.extract = function(item, amount, onlyFullAmount) {
  let count = 0;
  for (let i = this.items.length - 1; i >= 0; i--) {
    if (this.items[i] != item) continue;
    if (onlyFullAmount && this.amounts[i] < amount) {
      return 0;
    }
    const transfer = Math.min(amount - count, this.amounts[i]);
    if (transfer == this.amounts[i]) {
      if (!this.filters || !this.isFilteredSlots) {
        this.items.splice(i, 1);
        this.amounts.splice(i, 1);
      } else {
        this.items[i] = undefined;
        this.amounts[i] = 0;
      }
    } else {
      this.amounts[i] -= transfer;
    }
    count += transfer;
    if (count >= amount) return count;
  }
  return count;
}

/** Extracts exactly the items from this inventory. Slow. */
Inventory.prototype.extractItems = function(items) {
  item: for (let i = 0; i < items.length; i++) {
    for (let j = 0; j < this.capacity; j++) {
      if (items[i].item == this.items[j]) {
        if (items[i].amount > this.amounts[j]) {
          return false;
        } else {
          continue item;
        }
      }
    }
    return false;
  }
  for (let i = 0; i < items.length; i++) {
    const {item, amount} = items[i];
    this.extract(item, amount);
  }
  return true;
};

/** Extracts exactly the filters from this inventory. */
Inventory.prototype.extractFilters = function() {
  if (!this.isFilteredSlots) return false;
  for (let i = 0; i < this.filters.length; i++) {
    if ((this.amounts[i] ?? 0) < this.filters[i].amount) {
      return false;
    }
  }
  for (let i = 0; i < this.filters.length; i++) {
    this.amounts[i] -= this.filters[i].amount;
    if (!this.amounts[i]) {
      this.items[i] = undefined;
      this.amounts[i] = undefined;
    }
  }
  return true;
};

/** Inserts exactly the filters into this inventory. */
Inventory.prototype.insertFilters = function() {
  if (!this.isFilteredSlots) return false;
  for (let i = 0; i < this.filters.length; i++) {
    const stackSize = ITEMS.get(this.filters[i].item).stackSize;
    if ((this.amounts[i] ?? 0) + this.filters[i].amount > stackSize) {
      return false;
    }
  }
  for (let i = 0; i < this.filters.length; i++) {
    if (!this.items[i]) {
      this.items[i] = this.filters[i].item;
    }
    this.amounts[i] = (this.amounts[i] ?? 0) + this.filters[i].amount;
  }
  return true;
};

Inventory.prototype.setItems = function(items) {
  for (let i = 0; i < items.length; i++) {
    this.items[i] = items[i].item;
    this.amounts[i] = items[i].amount;
  }
}


export {Inventory};
