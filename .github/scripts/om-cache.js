// A day's cache of the Open-Meteo answers for the workflow "Daily forecast in the city pages".
//
// The free Open-Meteo API allows fewer than 10 000 calls a day (a call with many places, variables,
// models or days counts as several). The workflow runs every morning and again each time the city
// pages change on main: on busy days 10 or more runs asked for the same forecast. Now only the first
// run of the day (UTC) asks Open-Meteo; the others of the same day take its answers from the cache.
//
// The workflow keeps the folder OM_CACHE_DIR between runs (actions/cache, key with the date).
// OM_CACHE_FRESH=1 (the scheduled runs, and cron-job.org's with fresh=1) asks Open-Meteo again and
// refreshes the cache, unless another run did so less than FRESH_HOURS ago: cron-job.org starts the
// morning and evening runs on time and GitHub's late scheduled run then reuses their answers.
// Without OM_CACHE_DIR (a run by hand on a computer) nothing is cached.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DIR = process.env.OM_CACHE_DIR || '';
const FRESH_HOURS = 8;
const RUN = process.env.GITHUB_RUN_ID || 'local';
const STAMP = DIR && path.join(DIR, 'fresh-run.json');
// A fresh run writes its id and time; the scripts of the same run stay fresh, other runs within FRESH_HOURS do not
function freshRun() {
  if (process.env.OM_CACHE_FRESH !== '1') return false;
  if (!DIR) return true;
  try {
    const last = JSON.parse(fs.readFileSync(STAMP, 'utf8'));
    if (last.run !== RUN && Date.now() - Date.parse(last.at) < FRESH_HOURS * 3600e3) {
      console.log(`om-cache: a fresh run (${last.run}) asked Open-Meteo at ${last.at}; reusing its answers.`);
      return false;
    }
    if (last.run === RUN) return true;
  } catch (e) { /* no fresh run yet */ }
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(STAMP, JSON.stringify({ run: RUN, at: new Date().toISOString() }));
  return true;
}
const FRESH = freshRun();
const today = () => new Date().toISOString().slice(0, 10);
const fileOf = url => path.join(DIR, crypto.createHash('sha1').update(url).digest('hex') + '.json');
let hits = 0;
let misses = 0;

// The answer (parsed JSON) of a URL: from today's cache, else from load() (which asks Open-Meteo)
async function json(url, load) {
  if (DIR && !FRESH) {
    try {
      const saved = JSON.parse(fs.readFileSync(fileOf(url), 'utf8'));
      if (saved.day === today()) { hits++; return saved.json; }
    } catch (e) { /* not cached yet */ }
  }
  const answer = await load();
  misses++;
  if (DIR) {
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(fileOf(url), JSON.stringify({ day: today(), json: answer }));
  }
  return answer;
}

const report = name => { if (DIR) console.log(`${name}: ${misses} Open-Meteo request(s), ${hits} from today's cache${FRESH ? ' (fresh run)' : ''}.`); };

module.exports = { json, report };
