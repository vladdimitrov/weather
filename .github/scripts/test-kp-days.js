// node --test .github/scripts/test-kp-days.js
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { kpDays } = require('./kp-days.js');

// 3-hour slots from 20 Dec 2026 00:00 UTC: measured until `measured`, one estimate, then the forecast
const list = (measured, estimate, values) => values.map((kp, i) => ({
  time_tag: new Date(Date.UTC(2026, 11, 20, i * 3)).toISOString().slice(0, 19), kp,
  observed: i < measured ? 'observed' : i < measured + estimate ? 'estimated' : 'predicted'
}));
const calm = [3, 2, 2, 1, 2, 2, 3];
const next = Array(16).fill(2);

test('00:23 Sofia: the estimate of the last slot of yesterday is not a measured storm', () => {
  const { days, past } = kpDays(list(7, 1, [...calm, 5, ...next]), new Date('2026-12-20T22:23:00Z'));
  assert.equal(past.get('2026-12-20'), 3);
  assert.equal(days[0].day, '2026-12-21');
});
test('a storm in the last slot counts once it is measured', () => {
  const { past } = kpDays(list(8, 1, [...calm, 5, ...next]), new Date('2026-12-21T00:23:00Z'));
  assert.equal(past.get('2026-12-20'), 5);
});
test('today keeps the highest of the measured, estimated and predicted values', () => {
  const { days } = kpDays(list(3, 1, [...calm, 5, ...next]), new Date('2026-12-20T10:00:00Z'));
  assert.equal(days[0].kp, 5);
  assert.deepEqual(days[0].slots[7], ['23:00', '02:00', 5]);
});
test('a list that does not start today is refused', () => {
  assert.throws(() => kpDays(list(8, 0, [...calm, 5]), new Date('2026-12-25T10:00:00Z')));
});
