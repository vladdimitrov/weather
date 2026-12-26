// One current Kp source and refresh policy for the storm pages and public embeds.
(function (root) {
  'use strict';
  const URL = 'https://services.swpc.noaa.gov/json/planetary_k_index_1m.json';
  const REFRESH_MS = 60 * 1000;

  // NOAA's 1-minute estimate covers the current 3-hour interval (00–03, 03–06 … UTC): at its first minute it falls back
  // to 0 and grows again as the interval fills (26 Dec 2026: 1.33 at 08:59, 0.00 at 09:00). In a storm that would read
  // "0.0, calm" every three hours, so in the first CARRY_MS of an interval the value is not lower than the last one of
  // the interval that has just ended.
  const SLOT_MS = 3 * 3600 * 1000;
  const CARRY_MS = 90 * 60 * 1000;
  // Older than this is not "now": the pages say that there are no data, never an old number as the current one
  const STALE_MS = 60 * 60 * 1000;

  function parseLatest(rows) {
    if (!Array.isArray(rows)) throw new Error('Invalid NOAA Kp response');
    let latest = null, before = null;
    const samples = [];
    for (const row of rows) {
      if (!row || typeof row.time_tag !== 'string') continue;
      const raw = row.estimated_kp ?? row.kp_index;
      if (raw === null || raw === undefined || String(raw).trim() === '') continue;
      const kp = Number(raw);
      const stamp = row.time_tag.replace(' ', 'T');
      const time = new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(stamp) ? stamp : stamp + 'Z');
      if (!Number.isFinite(kp) || kp < 0 || kp > 9 || !Number.isFinite(time.getTime())) continue;
      samples.push({ kp, time });
      if (!latest || time >= latest.time) latest = { kp, time };
    }
    if (!latest) throw new Error('No valid NOAA Kp measurements');
    const slot = Math.floor(latest.time.getTime() / SLOT_MS) * SLOT_MS;
    if (latest.time.getTime() - slot < CARRY_MS) {
      for (const item of samples) {
        const at = item.time.getTime();
        if (at < slot && at >= slot - SLOT_MS && (!before || item.time >= before.time)) before = item;
      }
    }
    return { kp: Math.round(Math.max(latest.kp, before ? before.kp : 0) * 10) / 10, time: latest.time };
  }

  // The value to show as "now"; throws when NOAA has stopped updating its file
  function current(rows, now = Date.now()) {
    const sample = parseLatest(rows);
    if (now - sample.time.getTime() > STALE_MS) throw new Error('Old NOAA Kp measurement');
    return sample;
  }

  async function read(fetcher = root.fetch.bind(root), now = Date.now()) {
    const response = await fetcher(URL, { cache: 'no-store' });
    if (!response.ok) throw new Error('NOAA Kp HTTP ' + response.status);
    return current(await response.json(), now);
  }

  function poll(onData, onError) {
    let pending = false, stopped = false, latest = null;
    async function refresh() {
      if (pending || stopped) return;
      pending = true;
      try {
        const sample = await read();
        if (stopped) return;
        // A transient CDN/cache response must never move the observation backwards.
        if (latest && sample.time < latest.time) throw new Error('Older NOAA Kp measurement');
        latest = sample;
        onData(sample);
      } catch (error) {
        if (!stopped) onError(error);
      } finally { pending = false; }
    }
    const timer = root.setInterval(refresh, REFRESH_MS);
    const visible = () => { if (!root.document.hidden) refresh(); };
    root.document.addEventListener('visibilitychange', visible);
    refresh();
    return { refresh, stop() {
      stopped = true;
      root.clearInterval(timer);
      root.document.removeEventListener('visibilitychange', visible);
    } };
  }

  const api = { URL, REFRESH_MS, STALE_MS, parseLatest, current, read, poll };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KpCurrent = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
