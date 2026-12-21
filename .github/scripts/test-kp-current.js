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
  const sample=await KpCurrent.read(async (url,options)=>{
    assert.equal(url,KpCurrent.URL);
    assert.deepEqual(options,{cache:'no-store'});
    return {ok:true,json:async()=>[{time_tag:'2026-12-21T14:22:00Z',estimated_kp:0.3}]};
  });
  assert.equal(sample.kp,0.3);
  await assert.rejects(KpCurrent.read(async()=>({ok:false,status:503})));
});
