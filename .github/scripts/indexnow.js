// Tells the search engines that use IndexNow (Bing, Yandex, Seznam, Naver…;
// Bing also serves DuckDuckGo, Yahoo and ChatGPT search) about the pages of
// sitemap.xml that are new or changed, so they crawl them sooner.
// Only those: IndexNow is for changed pages, and sending all ~780 on every push
// (several a day, 105 000 in 17 days in Nov 2026) left Bing with 13 indexed pages.
// "Changed" = new in sitemap.xml or a new <lastmod> since the commit before the push
// (BEFORE_SHA from the workflow); the numbers of the day are volatile and do not move
// lastmod. Without BEFORE_SHA (run by hand) or with ALL=1 every page is sent.
// The key file /<KEY>.txt at the site root proves the site is ours.
// Run from the repository root: node .github/scripts/indexnow.js
// (the "IndexNow" workflow runs it after every push to main).
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const HOST = 'weatherpulse.eu';
const KEY = 'fd0de53b5adf000adbdcd0dff74d4364';
const ENDPOINT = 'https://api.indexnow.org/indexnow';

// url -> lastmod of a sitemap
function entries(xml) {
  const map = new Map();
  for (const [, block] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = (block.match(/<loc>([^<]+)<\/loc>/) || [])[1];
    if (loc) map.set(loc.trim(), ((block.match(/<lastmod>([^<]+)<\/lastmod>/) || [])[1] || '').trim());
  }
  return map;
}

// The sitemap of the commit before the push, or null (send everything)
function previous() {
  const sha = process.env.BEFORE_SHA || '';
  if (process.env.ALL === '1' || !/^[0-9a-f]{40}$/.test(sha) || /^0+$/.test(sha)) return null;
  try {
    return entries(execFileSync('git', ['show', `${sha}:sitemap.xml`], { encoding: 'utf8', maxBuffer: 64 << 20 }));
  } catch (error) {
    console.log(`No sitemap.xml at ${sha.slice(0, 7)} (${error.message.split('\n')[0]}): sending all.`);
    return null;
  }
}

(async function main() {
  const keyFile = path.join(process.cwd(), `${KEY}.txt`);
  if (!fs.existsSync(keyFile) || fs.readFileSync(keyFile, 'utf8').trim() !== KEY) {
    throw new Error(`Key file ${KEY}.txt is missing or does not contain the key`);
  }

  const now = entries(fs.readFileSync(path.join(process.cwd(), 'sitemap.xml'), 'utf8'));
  if (!now.size) throw new Error('No URLs in sitemap.xml');
  const before = previous();
  const urlList = [...now].filter(([url, lastmod]) => !before || before.get(url) !== lastmod).map(([url]) => url);
  console.log(before ? `${urlList.length} of ${now.size} URLs new or changed since ${process.env.BEFORE_SHA.slice(0, 7)}.` : `Sending all ${now.size} URLs.`);
  if (!urlList.length) return;

  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: `https://${HOST}/${KEY}.txt`,
      urlList
    })
  });
  // 200 OK and 202 Accepted (key not checked yet) both mean the list was taken
  console.log(`IndexNow: ${response.status} ${response.statusText} for ${urlList.length} URLs`);
  if (!response.ok) {
    console.log(await response.text());
    process.exit(1);
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
