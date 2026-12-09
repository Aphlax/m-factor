import {Grid, MULTI_GRID} from './electric-network-grid.js';
import {TYPE, STATE, NEVER, MIN_SATISFACTION} from './entity-properties.js';
import {SETTINGS} from './storage.js';

function ElectricNetwork() {
  this.grids = [];
  
  this.lastSmoke = 0; // Do generators create smoke particles in update?
}

ElectricNetwork.prototype.addPole = function(entity, poleConnections, time) {
  const reach = entity.data.wireReach;
  const distList = [];
  for (let pole of poleConnections) {
    if (pole == entity) continue;
    const minReach = reach <= pole.data.wireReach ?
        reach : pole.data.wireReach;
    const dx = entity.x + entity.width / 2 -
        (pole.x + pole.width / 2);
    const dy = entity.y + entity.height / 2 -
        (pole.y + pole.height / 2);
    const dist = dx * dx + dy * dy;
    if (dist > minReach * minReach)
      continue;
    let i = 0;
    while (i * 2 < distList.length && dist > distList[i * 2]) i++;
    distList.splice(i* 2, 0, dist, pole);
  }
  let connected = false;
  distLoop:
  for (let i = 0; i < distList.length; i += 2) {
    const pole = distList[i + 1];
    for (let other of pole.data.wires) {
      if (entity.data.wires.has(other))
        continue distLoop;
    }
    entity.data.wires.add(pole);
    pole.data.wires.add(entity);
    if (!entity.isGhost && !pole.isGhost) {
      if (!connected) {
        connected = true;
        pole.data.grid.add(entity);
      } else {
        pole.data.grid.join(entity.data.grid, this, time);
      }
    }
  }
  if (!connected && !entity.isGhost) {
    this.grids.push(Grid.fromPole(entity));
  }
};

ElectricNetwork.prototype.removePole = function(entity, time) {
  for (let pole of entity.data.wires) {
    otherLoop:
    for (let other of entity.data.wires) {
      if (pole == other) continue;
      if (pole.data.wires.has(other))
        continue;
      // Could these two poles be connected?
      const reach = pole.data.wireReach <= other.data.wireReach ?
          pole.data.wireReach : other.data.wireReach;
      const dx = pole.x + pole.width / 2 -
          (other.x + other.width / 2);
      const dy = pole.y + pole.height / 2 -
          (other.y + other.height / 2);
      const dist = dx * dx + dy * dy;
      if (dist > reach * reach)
        continue;
      // Check if there is a common neighbor forming a triangle.
      for (let neighbor of pole.data.wires) {
        if (neighbor != entity &&
            other.data.wires.has(neighbor))
          continue otherLoop;
      }
      pole.data.wires.add(other);
      other.data.wires.add(pole);
      if (entity.isGhost && !other.isGhost && !pole.isGhost) {
        other.data.grid.join(pole.data.grid, this, time);
      }
    }
  }
  for (let pole of entity.data.wires) {
    pole.data.wires.delete(entity);
  }
  if (entity.isGhost) return;
  entity.data.grid.poles.delete(entity);
  
  // split grid.
  const previous = [];
  for (let pole of entity.data.wires) {
    if (pole.isGhost) continue;
    if (previous.length) {
      const segment = pole.data.grid.split(pole, entity, previous, this, time);
      if (segment) {
        this.grids.push(segment);
      }
    }
    previous.push(pole);
  }
};

/** This is called when a generator changes an electricConnection. */
ElectricNetwork.prototype.modifyGenerator = function(entity) {
  let grid = undefined;
  for (let pole of entity.electricConnections) {
    if (grid && grid != pole.data.grid) {
      if (entity.data.grid) {
        entity.data.grid.generators.delete(entity);
      }
      entity.data.grid = MULTI_GRID;
      entity.state = STATE.idle;
      return;
    }
    if (!grid) {
      grid = pole.data.grid;
    }
  }
  if (entity.data.grid == grid) {
    return;
  }
  if (entity.data.grid) {
    entity.data.grid.generators.delete(entity);
  }
  entity.data.grid = grid;
  if (grid) {
    grid.generators.add(entity);
  }
  entity.state = STATE.idle;
};

ElectricNetwork.prototype.modifyConsumer = function(entity, time) {
  let grid = undefined;
  for (let pole of entity.electricConnections) {
    if (grid && grid != pole.data.grid) {
      grid = MULTI_GRID;
      break;
    }
    if (!grid) {
      grid = pole.data.grid;
    }
  }
  if (entity.data.grid == grid) {
    return;
  }
  const el = entity.state == STATE.running ?
      entity.energyConsumption : entity.energyDrain;
  if (entity.data.grid) {
    entity.data.grid.consumerss.get(el).delete(entity);
  }
  entity.data.grid = grid;
  if (grid) {
    grid.consumerss.get(el).add(entity);
  }
  if (entity.state == STATE.running) {
    const edt = time - entity.taskStart;
    const p = edt / (entity.taskEnd - entity.taskStart);
    const d = !grid || grid.satisfaction < MIN_SATISFACTION ? NEVER :
        entity.taskDuration / grid.satisfaction;
    entity.taskStart = time - p * d;
    entity.taskEnd = entity.nextUpdate =
        time + (1 - p) * d;
    if (entity.animationLength) {
      const oldSpeed = entity.animationSpeed;
      entity.animationSpeed = !grid || grid.satisfaction < MIN_SATISFACTION ?
          1 / NEVER : grid.satisfaction;
      const offset = !grid || grid.satisfaction < MIN_SATISFACTION ?
          0 : p * entity.taskDuration / 60;
      entity.animation = (((entity.animation +
          edt * oldSpeed / 60 - offset) % entity.animationLength) +
          entity.animationLength) % entity.animationLength;
    }
  }
};

ElectricNetwork.prototype.update = function(time, dt) {
  if (time - this.lastSmoke > 1000) this.lastSmoke = time;
  let removedGrids = 0;
  for (let i = 0; i < this.grids.length; i++) {
    if (!this.grids[i].poles.size) {
      removedGrids++;
      continue;
    }
    this.grids[i].update(time, dt);
    if (removedGrids) {
      this.grids[i - removedGrids] = this.grids[i];
    }
  }
  if (removedGrids) {
    this.grids.length -= removedGrids;
  }
};

ElectricNetwork.prototype.draw = function(ctx, view) {
  if (!SETTINGS.debugPoles) return;
  ctx.font = "24px Arial";
  for (let i = 0; i < this.grids.length; i++) {
    this.grids[i].draw(ctx, view);
    ctx.fillStyle = this.grids[i].color;
    ctx.fillRect(10, 76 + i * 25, 10, 10);
    ctx.fillText((Math.floor(this.grids[i].satisfaction * 1000) / 10) + "", 25, 90 + i * 25);
  }
};

export {ElectricNetwork};
