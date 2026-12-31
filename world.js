import {Random} from './utils.js';
import {GameMap, MAP} from './game-map.js';
import {Character} from './character.js';
import {scenario} from './scenario.js';
import {NAME_TO_RECIPE_NAME} from './entity-definitions.js';
import {TECHNOLOGIES, MODE} from './technology-definitions.js';


function World() {
  this.game = undefined;
  this.seed = 0;
  
  this.gameMap = undefined;
  this.character = undefined;
  
  this.playTime = 0;
  this.setupScenario = false;
  this.achievedVictory = false;
  
  this.researchQueue = [];
  this.progress = 0;
  this.technologies = new Set();
  this.unlockedEntities = new Set();
  this.unlockedRecipes = new Set();
  this.startedTechnologies = new Map();
  
  this.productionRandom = undefined;
}

World.create = function(seed, canvas) {
  const world = new World();
  world.seed = seed;
  world.gameMap = new GameMap(seed, MAP.nauvis)
      .setViewFromCanvas(canvas);
  world.character = new Character();
  world.playTime = 0;
  world.setupScenario = true;
  world.achievedVictory = false;
  
  world.productionRandom = new Random(seed, 86, 14, 666);
  for (let tech of TECHNOLOGIES.values()) {
    if (tech.mode != MODE.initial) continue;
    world.addTechnology(tech);
  }
  return world;
}

World.prototype.initialize = function(game) {
  this.game = game; // Only used for victory screen.
  this.gameMap.initialize(this);
  return this;
};

World.prototype.update = function(dt) {
  this.playTime += dt;
  
  this.gameMap.update(this.playTime, dt);
  this.character.update(this.playTime, this.gameMap);
  
  if (this.setupScenario) {
    scenario(this.gameMap, this.playTime);
    this.setupScenario = false;
  }
  
  if (!this.researchQueue.length) return;
  if (this.progress >= this.researchQueue[0].amount) {
    const tech = this.researchQueue.shift();
    this.addTechnology(tech);
  }
};

World.prototype.addTechnology = function(tech) {
  this.technologies.add(tech.prototypeName);
  for (let entityName of tech.unlockEntities) {
    this.unlockedEntities.add(entityName);
    const recipe = NAME_TO_RECIPE_NAME.get(entityName);
    this.unlockedRecipes.add(recipe);
  }
  for (let recipe of tech.unlockRecipes) {
    this.unlockedRecipes.add(recipe);
  }
};

World.prototype.drawGround = function(ctx) {
  this.gameMap.drawGround(ctx, this.playTime);
};

World.prototype.draw = function(ctx) {
  this.gameMap.draw(ctx, this.playTime);
};

World.prototype.drawMap = function(ctx) {
  this.gameMap.drawMap(ctx, this.playTime);
};

export {World};
