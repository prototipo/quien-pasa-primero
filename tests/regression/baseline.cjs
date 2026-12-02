const assert = require('node:assert/strict');
const snapshot = require('./snapshot.cjs');
const baseline = require('./v0.4-baseline.json');
assert.deepEqual(snapshot(require('../../.build/index.js')), baseline);
console.log('Exact v0.4 baseline: 59 classics and 22,000 seeded scenarios (inputs, results, routes and transitions): OK');
