const assert = require('assert');
const { findRoute, searchStations } = require('./src/router');

let r = findRoute('new_isbt', 'bhoothnath');
console.log('ISBT -> Bhoothnath:', JSON.stringify({ ...r, steps: r.steps.map(s => s.name) }));
assert.strictEqual(r.lineChanges, 0);
assert.strictEqual(r.totalStations, 2);

assert.strictEqual(findRoute('new_isbt', 'danapur').error, 'STATION_NOT_OPERATIONAL');

r = findRoute('new_isbt', 'danapur', { includePlanned: true });
console.log('ISBT -> Danapur (planned):', r.lineChanges, 'change(s),', r.estimatedMinutes, 'min, Rs', r.fare);
assert.strictEqual(r.lineChanges, 1);
console.log('  interchange step:', r.steps.find(s => s.interchangeTo));

assert.ok(searchStations('zero').length === 1);
assert.ok(searchStations('जीरो').length === 1);
assert.strictEqual(findRoute('x', 'y').error, 'INVALID_STATION');
console.log('ALL TESTS PASSED');

// complete-network checks
const { data } = require('./src/router');
assert.strictEqual(data.lines.find(l => l.id === 'blue').order.length, 12);
assert.strictEqual(data.lines.find(l => l.id === 'red').order.length, 15);  // includes CNLU
let x = findRoute('danapur', 'new_isbt', { includePlanned: true });
console.log('Danapur -> New ISBT:', x.totalStations, 'stations,', x.lineChanges, 'change,', x.estimatedMinutes, 'min, Rs', x.fare);
console.log('  change at:', x.steps.find(s => s.interchangeTo).name, '->', x.steps.find(s => s.interchangeTo).interchangeTo);
console.log('COMPLETE NETWORK TESTS PASSED');
