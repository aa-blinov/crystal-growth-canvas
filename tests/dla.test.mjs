import assert from 'node:assert/strict';
import { DlaLattice } from '../src/lib/dla.js';
import { ReiterSnowflake } from '../src/lib/reiter.js';

const reiter = new ReiterSnowflake(60);
const rSeed = reiter.seedAt(30, 30);
assert.equal(rSeed.length, 1, 'Reiter seed should freeze 1 center cell');
const rGrown = reiter.step(35);
assert.ok(rGrown.length > 0, 'Reiter vapor-diffusion PDE should freeze neighboring hex cells');
assert.ok(reiter.crystalCount > 1);

const hexDla = new DlaLattice(80);
const hexSeed = hexDla.seedAt(40, 40, 'hex');
assert.equal(hexSeed.length, 1, 'Hex real seed should freeze 1 cell');

let hexGrown = 0;
for (let i = 0; i < 60; i += 1) {
  hexGrown += hexDla.stepBatch({ walkers: 40, symmetry: 'hex', stickiness: 1 }).length;
}
assert.ok(hexGrown > 0, 'Hexagonal DLA lattice should freeze independent walkers');

const dla = new DlaLattice(80);
dla.seedAt(40, 40, 'snowflake');
const offCenter = dla.seedAt(50, 40, 'snowflake');
assert.equal(offCenter.length, 6, 'Off-center seed in snowflake mode should mirror 6-fold');

dla.reset();
assert.equal(dla.crystalCount, 0);
console.log('dla.test.mjs passed');
