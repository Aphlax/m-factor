import React from 'react';
import {createRoot} from 'react-dom/client';
import {GameMap, MAP} from '../game-map.js';
import {World} from '../world.js';
import {Character} from '../character.js';
import {ENTITIES} from '../entity-definitions.js';

const style = document.createElement('style');
style.textContent = `
body {font-family: Calibri, sans-serif;}
div, details {margin: 0; overflow: auto;}
.success {color: green;}
.success::before {content: '✓ ';}
.failure {color: red;}
.failure::before {content: '✘ ';}
.failure summary {display: inline;}
.failure pre, .skipped, .timing {color: darkgray;}
.skipped::before {content: '// ';}
`;
document.head.appendChild(style);
const tests = [];

function Test(obj) {Object.assign(this, obj);}

export function it(desc, fn) {
  tests.push(new Test({desc, it: fn}));
}
export function sit(desc, fn) {
  tests.push(new Test({sit: 1, desc, it: fn}));
}
export function fit(desc, fn) {
  tests.push(new Test({fit: 1, desc, it: fn}));
}

let assertNr = 0, permutation = undefined, rotation = 0;
const el = React.createElement;
export const test = output =>
    createRoot(output).render(el(TestSuite));
function TestSuite() {
  const ts = performance.now();
  const results = [];
  const force = tests.some(t => t.fit);
  for (let test of tests) {
    if ((force && !test.fit) || test.sit) {
      results.push(el('div',
          {className: "skipped"}, test.desc));
    } else {
      try {
        assertNr = 0;
        permutation = undefined;
        rotation = 0;
        test.it();
        results.push(el('div',
            {className: "success"}, test.desc));
      } catch (error) {
        console.error(error);
        if (window.MDev) {
          MDev.reportError(error.message, ...getSource(error))
        }
        results.push(el('details',
            {className: "failure"},
            el('summary', null, test.desc + " -" +
            (rotation ? " ↺" + rotation : "") +
            (permutation ? " [" + permutation + "]" : "") +
            (assertNr ? " #" + assertNr : "") + " " + error),
            el('pre', null, error.stack.replace(
            /(^(?:(?!Test\.it).|\n)*Test\.it[^\n]*).*/s, '$1'))));
      }
    }
  }
  results.push(el('p', {className: "timing"},
      Math.floor(performance.now() - ts) + ' ms'));
  return results;
}

function getSource(error) {
  const lines = error.stack.split("\n");
  for (const line of lines) {
    const match = line.match(/^\s*at\s+(?:.*\s+\()?(?:file:\/\/)?(.*?):(\d+):(\d+)\)?$/);
    if (match) {
      return [match[1], parseInt(match[2]), parseInt(match[3])];
    }
  }
  return ["", 0, 0];
}

export function assertEqual(x, y) {
  assertNr++;
  if (x === y) return;
  const err = new Error(`${pp(x)} != ${pp(y)}`);
  Error.captureStackTrace(err, assertEqual);
  throw err;
}

export function assertNotEqual(x, y) {
  assertNr++;
  if (x !== y) return;
  const err = new Error(`${pp(x)} == ${pp(y)} (they should be different)`);
  Error.captureStackTrace(err, assertNotEqual);
  throw err;
}

export function assertMatch(x, template, qualifier = '') {
  if (!qualifier) assertNr++;
  if (typeof x == 'object' &&
      typeof template == 'object' &&
      x != template) {
    for (let key of Object.keys(template)) {
      assertMatch(x[key], template[key], qualifier + '.' + key);
    }
    return;
  }
  if (x != template) {
    const err = new Error(`${pp(x)} != ${pp(template)}` + (qualifier ? ` (in x${qualifier})` : ''));
    Error.captureStackTrace(err, assertMatch);
    if (err.stack) {
      err.stack = err.stack.split('\n')
        .filter(line => !line.includes("assertMatch"))
        .join('\n');
    }
    throw err;
  }
}

export function assertExists(x) {
  assertNr++;
  if (x !== undefined && x !== null) return;
  const err = new Error("did not exist!");
  Error.captureStackTrace(err, assertExists);
  throw err;
}

export function assertNotExists(x) {
  assertNr++;
  if (x === undefined || x === null) return;
  const err = new Error(pp(x) + " did exist! (should not)");
  Error.captureStackTrace(err, assertNotExists);
  throw err;
}

function pp(x) {
  if (typeof x != "object")
    return x;
  if (x.constructor == Array)
    return "[" + x.map(pp).join(",") + "]";
  return "[" + x.constructor.name + "]";
}

/** Tests a blueprint. */
export function blueprint(blueprint, check) {
  const world = new World();
  world.gameMap = new GameMap(0, MAP.test);
  world.character = new Character();
  world.initialize();
  const entities = blueprint.map(bp =>
      world.gameMap.createEntity(bp, 0));
  check(entities, world.gameMap, x => x);
}

/** Tests a blueprint with all possible creation orders and rotations. */
export function blueprintScrambled(blueprint, check, startPerm, rotations) {
  const permutations = createPermutations(blueprint.length);
  if (startPerm) permutations.unshift(startPerm);
  rotations = rotations ?? [0, 1, 2, 3];
  for (let perm of permutations) {
    permutation = perm;
    for (let rot of rotations) {
      assertNr = 0;
      rotation = rot;
      const rotFn = createRotation(rot);
      const world = new World();
      world.gameMap = new GameMap(0, MAP.test);
      world.character = new Character();
      world.initialize();
      const entities = new Array(perm.length);
      for (let i = 0; i < perm.length; i++) {
        entities[perm[i]] =
            world.gameMap.createEntity(
            rotFn(blueprint[perm[i]]), 0);
      }
      check(entities, world.gameMap, rotFn);
    }
  }
}

const DUMMY_SET = {add: () => {}, delete: () => {}},
    GOD_GRID = {
      satisfaction: 1,
      consumerss: {
        get: () => DUMMY_SET,
      },
      generators: DUMMY_SET,
    };
/** Powers an entity. */
export function power(entity) {
  entity.data.grid = GOD_GRID;
}

/** Runs time. */
export function elapse(map, seconds = 0.1) {
  let startTime = map.world.playTime;
  while (map.world.playTime - startTime < seconds * 1000) {
    map.world.update(100);
  }
}

function createPermutations(n) {
  const factorials = [1];
  for (let i = 1; i <= n; i++) {
    factorials[i] = factorials[i - 1] * i;
  }
  
  const result = [];
  for (let i = 0; i < factorials[n]; i++) {
    let code = i;
    const all = new Array(n).fill(0).map((_, i) => i);
    const perm = [];
    for (let j = n; j > 0; j--) {
      let index = Math.floor(code / factorials[j - 1]);
      perm.push(...all.splice(index, 1));
      code = code % factorials[j - 1];
    }
    result.push(perm);
  }
  return result;
}

function createRotation(r) {
  return def => {
    const e = ENTITIES.get(def.name);
    for (let i = 0; i < r; i++) {
      const direction = (def.direction + 1) % 4;
      const width = (e.size ? e.size[direction] : e).width;
      def = {
          ...def,
          direction,
          x: -def.y - width + 1,
          y: def.x,
        };
    }
    return def;
  };
}
