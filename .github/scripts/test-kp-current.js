const assert = require('node:assert/strict');
const { test } = require('node:test');
const KpCurrent = require('../../js/kp-current.js');
test('one-minute UTC Kp observations: most recent valid sample, sorted or unsorted', () => {
  const sample = KpCurrent.parseLatest([
    {time_tag:'2026-12-21T14:22:00Z',estimated_kp:0.3333},
    {time_tag:'2026-12-21 14:21:00',estimated_kp:1},
    {time_tag:'2026-12-21T14:23:00',estimated_kp:null},
    {time_tag:'bad',estimated_kp:2},
    {time_tag:'2026-12-21T14:24:00',estimated_kp:99}
  ]);
  assert.equal(sample.kp,0.3);
  assert.equal(sample.time.toISOString(),'2026-12-21T14:22:00.000Z');
  assert.equal(KpCurrent.parseLatest([{time_tag:'2026-12-21T16:22:00+02:00',kp_index:'1.0'}]).kp,1);
  assert.throws(()=>KpCurrent.parseLatest([]));
  assert.throws(()=>KpCurrent.parseLatest([{time_tag:'2026-12-21T14:24:00Z',estimated_kp:''}]));
});
test('read bypasses browser cache and handles HTTP errors', async () => {
  assert.equal(KpCurrent.REFRESH_MS,60000);
  const now=Date.parse('2026-12-21T14:23:00Z');
  const sample=await KpCurrent.read(async (url,options)=>{
    assert.equal(url,KpCurrent.URL);
    assert.deepEqual(options,{cache:'no-store'});
    return {ok:true,json:async()=>[{time_tag:'2026-12-21T14:22:00Z',estimated_kp:0.3}]};
  },now);
  assert.equal(sample.kp,0.3);
  await assert.rejects(KpCurrent.read(async()=>({ok:false,status:503})));
});
// NOAA's estimate restarts from 0 with every 3-hour interval: a storm must not read "0.0, calm" every three hours
const minutes=(from,count,kp)=>Array.from({length:count},(_,i)=>({time_tag:new Date(Date.parse(from)+i*60000).toISOString().slice(0,19),estimated_kp:kp}));
test('the start of a 3-hour interval keeps the value of the one that has just ended', () => {
  const storm=minutes('2026-12-24T18:00:00Z',180,5.67);
  assert.equal(KpCurrent.parseLatest([...storm,...minutes('2026-12-24T21:00:00Z',1,0)]).kp,5.7);
  assert.equal(KpCurrent.parseLatest([...storm,...minutes('2026-12-24T21:00:00Z',90,1)]).kp,5.7);
  // after 90 minutes the new interval speaks for itself
  assert.equal(KpCurrent.parseLatest([...storm,...minutes('2026-12-24T21:00:00Z',91,1)]).kp,1);
  // a rising storm is shown at once
  assert.equal(KpCurrent.parseLatest([...minutes('2026-12-24T18:00:00Z',180,2),...minutes('2026-12-24T21:00:00Z',10,6)]).kp,6);
  // the last value of the old interval, not its highest; the time is that of the newest sample
  const eased=KpCurrent.parseLatest([...minutes('2026-12-24T18:00:00Z',90,6),...minutes('2026-12-24T19:30:00Z',90,4),...minutes('2026-12-24T21:00:00Z',5,0)]);
  assert.equal(eased.kp,4);
  assert.equal(eased.time.toISOString(),'2026-12-24T21:04:00.000Z');
  // nothing older than the interval just before
  assert.equal(KpCurrent.parseLatest([...minutes('2026-12-24T15:00:00Z',180,7),...minutes('2026-12-24T21:00:00Z',5,0)]).kp,0);
});
test('a value older than an hour is not "now"', () => {
  const rows=minutes('2026-12-24T10:00:00Z',1,3);
  assert.equal(KpCurrent.current(rows,Date.parse('2026-12-24T10:59:00Z')).kp,3);
  assert.throws(()=>KpCurrent.current(rows,Date.parse('2026-12-24T11:01:00Z')));
});
