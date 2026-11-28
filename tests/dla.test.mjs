import assert from 'node:assert/strict';
import { DlaLattice } from '../src/lib/dla.js';

const dla = new DlaLattice(80);
const seeded = dla.seedAt(40, 40, 'snowflake');
assert.equal(seeded.length, 1, 'Center seed should freeze 1 cell');
assert.equal(dla.crystalCount, 1);

const offCenter = dla.seedAt(50, 40, 'snowflake');
assert.equal(offCenter.length, 6, 'Off-center seed in snowflake mode should mirror 6-fold');

let grown = 0;
for (let i = 0; i < 40; i += 1) {
  grown += dla.stepBatch({ walkers: 30, symmetry: 'snowflake', stickiness: 1 }).length;
}
assert.ok(grown > 0, 'DLA lattice should freeze additional walkers');

dla.reset();
assert.equal(dla.crystalCount, 0);
console.log('dla.test.mjs passed');
