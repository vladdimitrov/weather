// One current Kp source and refresh policy for the storm pages and public embeds.
(function (root) {
  'use strict';
  const URL = 'https://services.swpc.noaa.gov/json/planetary_k_index_1m.json';
  const REFRESH_MS = 60 * 1000;

  function parseLatest(rows) {
    if (!Array.isArray(rows)) throw new Error('Invalid NOAA Kp response');
    let latest = null;
    for (const row of rows) {
      if (!row || typeof row.time_tag !== 'string') continue;
      const raw = row.estimated_kp ?? row.kp_index;
      if (raw === null || raw === undefined || String(raw).trim() === '') continue;
      const kp = Number(raw);
      const stamp = row.time_tag.replace(' ', 'T');
      const time = new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(stamp) ? stamp : stamp + 'Z');
      if (!Number.isFinite(kp) || kp < 0 || kp > 9 || !Number.isFinite(time.getTime())) continue;
      if (!latest || time >= latest.time) latest = { kp: Math.round(kp * 10) / 10, time };
    }
    if (!latest) throw new Error('No valid NOAA Kp measurements');
    return latest;
  }

  async function read(fetcher = root.fetch.bind(root)) {
    const response = await fetcher(URL, { cache: 'no-store' });
    if (!response.ok) throw new Error('NOAA Kp HTTP ' + response.status);
    return parseLatest(await response.json());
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

  const api = { URL, REFRESH_MS, parseLatest, read, poll };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KpCurrent = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
