// The sentence "is it a supermoon today?" (supermoon-today.js). Run: node .github/scripts/test-supermoon-today.js
const assert = require('assert');
const { TEXT, supermoonState } = require('./supermoon-today.js');
const early = [{ day: 100, hour: 2, isSuper: true }, { day: 130, hour: 13, isSuper: true }, { day: 160, hour: 20, isSuper: false }];
const kind = day => supermoonState(day, early).kind;
assert.strictEqual(kind(98), 'no');
assert.strictEqual(kind(99), 'tonight');    // full at 02:00: the evening before is the evening to watch
assert.strictEqual(kind(100), 'today');
assert.strictEqual(kind(101), 'yesterday');
assert.strictEqual(kind(102), 'no');
assert.strictEqual(kind(129), 'tomorrow');  // full at 13:00
assert.strictEqual(kind(130), 'today');
assert.strictEqual(kind(160), 'full');      // a full moon that is not a supermoon
assert.strictEqual(supermoonState(105, early).days, 25);
assert.strictEqual(supermoonState(140, early).next, null);
const c = { today: 'T', date: 'D', time: '1:00', days: 3, rise: '17:00', lastDate: 'L', lastTime: '2:00' };
Object.entries(TEXT).forEach(([lang, t]) => ['today', 'tonight', 'tomorrow', 'yesterday', 'full', 'no'].forEach(k => {
  [c, { today: 'T', lastDate: 'L', lastTime: '2:00' }].forEach((v, i) => {
    if (i && ['today', 'tonight', 'tomorrow'].includes(k)) return;   // these always have a date
    assert.ok(!/undefined|null|NaN/.test(t[k](v)), `${lang} ${k}`);
  });
  assert.ok((['today', 'tonight'].includes(k) ? /^(Ja|Sì)\b/ : /^(Nee|No)\b/).test(t[k](c).replace('Sì', 'Ja')), `${lang} ${k}: yes or no`);
}));
console.log('Supermoon today: all checks passed.');
