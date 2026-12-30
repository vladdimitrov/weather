// The city widget (widget/city.html) in a browser, framed by another site: sizes, themes, the menu, remembering, no data.
// node .github/scripts/test-city-widget-browser.cjs   (from the repository root, with Playwright installed)
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '../..');
const output = process.env.WIDGET_SCREENSHOTS || '/tmp/widget-review';
fs.mkdirSync(output, { recursive: true });
const { sofiaDay } = require('../../widget/city.js');
const data = JSON.parse(fs.readFileSync(path.join(root, 'data/widget-bg.json'), 'utf8'));
// the file of the repository, moved to the day of the test
const day = i => sofiaDay(new Date(Date.now() + i * 86400000));
for (const days of Object.values(data.days)) days.forEach((item, i) => { item[0] = day(i); });
if (!data.air) data.air = { aqi: {} };
data.air.day = day(0);
data.air.aqi.sofia = 68; data.air.aqi.bansko = 25; delete data.air.aqi.uzana;
data.kp = { [day(0)]: 4.3, [day(1)]: 5.7 };
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp' };

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  const errors = [], outside = new Set();
  async function context(answer = data, options = {}) {
    const c = await browser.newContext({ viewport: { width: 700, height: 700 }, deviceScaleFactor: 2, ...options });
    await c.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.hostname === 'hotel.test') {
        const q = url.searchParams;
        return route.fulfill({ contentType: 'text/html', body: `<!doctype html><body style="margin:0;background:${q.get('back') || '#fff'}"><iframe width="${q.get('w')}" height="${q.get('h')}" style="border:0;color-scheme:${/theme=light/.test(q.get('q')) ? 'light' : 'dark'}" src="https://weatherpulse.eu/widget/city.html?${q.get('q')}"></iframe>` });
      }
      if (url.hostname !== 'weatherpulse.eu') { outside.add(url.hostname); return route.abort(); }
      if (url.pathname === '/data/widget-bg.json') return answer ? route.fulfill({ json: answer }) : route.fulfill({ status: 503, body: '' });
      const file = path.join(root, url.pathname);
      return fs.existsSync(file) ? route.fulfill({ path: file, contentType: TYPES[path.extname(file)] }) : route.fulfill({ status: 404, body: '' });
    });
    return c;
  }
  async function open(c, q, w = 320, h = 270, back = '') {
    const page = await c.newPage();
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto('https://hotel.test/?' + new URLSearchParams({ q, w, h, back }));
    const frame = page.frames()[1];
    await frame.waitForFunction(() => !document.querySelector('.wp-pulse'));
    return { page, frame };
  }
  const fit = async (frame, label) => {
    const g = await frame.evaluate(() => ({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight, footer: document.getElementById('footer').getBoundingClientRect().bottom,
      wide: [...document.querySelectorAll('.card *')].filter(e => e.getBoundingClientRect().right > innerWidth - 5).map(e => e.id || e.className) }));
    assert.ok(g.w <= g.iw && g.h <= g.ih && g.footer <= g.ih && !g.wide.length, label + ' ' + JSON.stringify(g));
  };
  const c = await context();
  for (const [w, h] of [[320, 270], [250, 290], [240, 300], [500, 270]]) for (const theme of ['dark', 'light', 'transparent&bg=183329', 'custom&bg=777777']) {
    const { page, frame } = await open(c, `city=sofia&theme=${theme}`, w, h, theme.startsWith('trans') ? '#183329' : '');
    await fit(frame, `${w} ${theme}`);
    await page.locator('iframe').screenshot({ path: path.join(output, `city-${w}-${theme.split('&')[0]}.png`) });
    await page.close();
  }
  // every place fits in both sizes and languages (the longest names on two lines)
  for (const [w, h] of [[320, 270], [250, 290]]) for (const lang of ['bg', 'en']) {
    const { page, frame } = await open(c, `city=sofia&lang=${lang}`, w, h);
    for (const slug of Object.keys(data.names)) {
      await frame.selectOption('#city', slug);
      await fit(frame, `${slug} ${lang} ${w}`);
      assert.equal(await frame.getAttribute('#footer', 'href'), `https://weatherpulse.eu${lang === 'en' ? '/en' : ''}/vremeto/${slug}/`);
      assert.ok(fs.existsSync(path.join(root, lang === 'en' ? 'en' : '', 'vremeto', slug, 'index.html')), slug);
    }
    await page.close();
  }
  // the choice is remembered for the city of the owner only
  let { page, frame } = await open(await context(), 'city=bansko');
  assert.equal(await frame.innerText('#title'), 'Времето в Банско');
  assert.match(await frame.innerText('#facts'), /задоволителен[\s\S]*Kp 4,3 · повишено/);
  await frame.selectOption('#city', 'varna');
  assert.equal(await frame.innerText('#title'), 'Времето във Варна');
  const same = page.context();
  assert.equal(await (await open(same, 'city=bansko')).frame.innerText('#title'), 'Времето във Варна');
  assert.equal(await (await open(same, 'city=sofia')).frame.innerText('#title'), 'Времето в София');
  // menu=off: the city of the owner, no menu, whatever was chosen before
  ({ page, frame } = await open(same, 'city=bansko&menu=off'));
  assert.equal(await frame.innerText('#title'), 'Времето в Банско');
  assert.equal(await frame.isVisible('#menu'), false);
  // the keyboard reaches the menu
  ({ page, frame } = await open(same, 'city=sofia'));
  await frame.focus('#title'); await page.keyboard.press('Tab');
  assert.equal(await frame.evaluate(() => document.activeElement.id), 'city');
  // no air for a place, an unknown city, a browser without storage
  const fresh = await context();
  assert.equal(await (await open(fresh, 'city=uzana')).frame.isVisible('#air'), false);
  for (const wrong of ['city=nyama', 'city=constructor', 'city=%3Cimg%3E', '']) assert.equal(await (await open(fresh, wrong)).frame.innerText('#title'), 'Времето в София');
  const closed = await context();
  await closed.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } }));
  ({ frame } = await open(closed, 'city=bansko'));
  await frame.selectOption('#city', 'ruse');
  assert.equal(await frame.innerText('#title'), 'Времето в Русе');
  // no data and old data: said plainly, with the links
  const old = structuredClone(data);
  for (const days of Object.values(old.days)) days.forEach((item, i) => { item[0] = day(i - 9); });
  old.air.day = day(-9); old.kp = {};
  for (const answer of [null, old]) {
    ({ frame } = await open(await context(answer), 'city=bansko'));
    assert.equal(await frame.innerText('#now'), 'Няма данни в момента');
    assert.equal(await frame.isVisible('#facts'), false);
    await fit(frame, 'no data');
  }
  await browser.close();
  assert.deepEqual(errors, []);
  assert.deepEqual([...outside], [], 'the widget asks no other server');
  console.log('PASS: the city widget in four sizes and four themes, 55 places in two languages, the menu, no data.');
})().catch(error => { console.error(error); process.exit(1); });
