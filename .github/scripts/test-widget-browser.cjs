// Run from the repository root with Playwright installed. Public data requests are
// intercepted with fixtures so review images and assertions never depend on live APIs.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '../..');
const output = process.env.WIDGET_SCREENSHOTS || '/tmp/widget-review';
fs.mkdirSync(output, { recursive: true });
const date = new Date();
const forecast = [4.7, 3.7, 2.7].map((kp, i) => ({
  time_tag: new Date(date.getTime() + i * 86400000).toISOString().slice(0, 19), kp
}));
const weather = {
  current: { weather_code: 1, temperature_2m: 7.1, apparent_temperature: 4.3, wind_speed_10m: 12 },
  daily: { time: forecast.map(d => d.time_tag.slice(0, 10)), weather_code: [1, 3, 61],
    temperature_2m_max: [8, 6, 5], temperature_2m_min: [-1, 0, 1] }
};
const art = {moon:'/images/home/tile-moon.webp',kp:'/images/home/tile-aurora.webp',weather:'/images/home/sky-cloud-m.webp'};
const gallery = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>:root{color-scheme:dark;background:#060e20;color:#f7f2e9;font:16px system-ui}
main{max-width:1080px;margin:32px auto;text-align:center;padding:0 12px}
h1{font:36px Georgia;margin-bottom:12px}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px}
iframe{width:100%;height:290px;border:0;border-radius:20px;color-scheme:inherit;display:block}
small{display:block;color:#eac76b;margin-top:8px}
@media(max-width:720px){.grid{grid-template-columns:1fr}iframe{height:305px}}
@media(max-width:360px){iframe{height:250px}}</style>
<main><h1>Небето днес</h1><p>Фазата на Луната и магнитната активност</p>
<div class="grid"><div><iframe title="Луната днес" src="https://weatherpulse.eu/widget/moon.html?theme=auto"></iframe><small>Лунен календар: WeatherPulse</small></div>
<div><iframe title="Магнитни бури" src="https://weatherpulse.eu/widget/kp.html?theme=auto"></iframe><small>Магнитни бури: WeatherPulse</small></div></div></main>`;
(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  const errors = [];
  async function makePage(width, height, failed = false) {
    const page = await browser.newPage({ viewport: { width, height }, locale: 'bg-BG', timezoneId:'Europe/Sofia', colorScheme:'dark' });
    page.on('pageerror', e => errors.push(String(e)));
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.hostname === 'weatherpulse.eu' && (/^\/(?:widget|js)\/[a-z0-9.-]+$/.test(url.pathname) || Object.values(art).includes(url.pathname))) {
        const file = path.join(root, url.pathname);
        if (fs.existsSync(file)) return route.fulfill({ path: file });
      }
      if (url.hostname === 'services.swpc.noaa.gov' || url.hostname === 'api.open-meteo.com') {
        if (failed) return route.fulfill({status:503,headers:{'Access-Control-Allow-Origin':'*'},body:''});
        const data = url.hostname === 'api.open-meteo.com' ? weather : url.pathname.includes('1m') ? [{ estimated_kp: 0.3, time_tag: date.toISOString() }] : forecast;
        return route.fulfill({json:data, headers:{'Access-Control-Allow-Origin':'*'}});
      }
      if (url.hostname === 'preview.astropulse.test') return route.fulfill({contentType:'text/html',body:gallery});
      return route.abort();
    });
    return page;
  }
  async function fit(target, label) {
    const geometry = await target.locator('html').evaluate(el => ({
      w:el.scrollWidth,h:el.scrollHeight,iw:innerWidth,ih:innerHeight,
      footer:document.querySelector('.footer').getBoundingClientRect().bottom
    }));
    assert.ok(geometry.w<=geometry.iw && geometry.h<=geometry.ih && geometry.footer<=geometry.ih, label+' '+JSON.stringify(geometry));
  }
  for (const kind of ['moon','kp','weather']) {
    const dimensions = [[320,kind==='weather'?230:190],[250,kind==='moon'?225:kind==='kp'?215:230],[520,290]];
    for (const [width,height] of dimensions) for (const theme of ['dark','light']) {
      const page = await makePage(width,height);
      const extra = kind==='weather' ? '&lat=42.6977&lon=23.3219&name=София&page=/vremeto/sofia/' : '';
      const artwork = page.waitForResponse(response => new URL(response.url()).pathname === art[kind] && response.ok());
      await page.goto('https://weatherpulse.eu/widget/'+kind+'.html?theme='+theme+extra);
      await artwork;
      assert.ok(await page.locator('.card').evaluate((el, expected) => getComputedStyle(el,'::before').backgroundImage.includes(expected), art[kind]), 'first-party art is rendered');
      await page.locator(kind==='moon'?'#next div':'#days div').first().waitFor();
      if(kind==='kp') await page.locator('.dial b').waitFor();
      await fit(page,kind+' '+width+' '+theme);
      if(kind==='kp') assert.equal(await page.locator('.dial b').innerText(),'0.3');
      if(kind==='moon') assert.ok((await page.locator('#lit').innerText()).includes('%'));
      if(kind==='weather') assert.equal(await page.locator('#now b').innerText(),'7°');
      if(width===320 || width===520) await page.screenshot({path:path.join(output,`${kind}-${width===320?'compact':'wide'}-${theme}.png`)});
      await page.close();
    }
  }
  for (const lang of ['en','de','it','es','fr','nl','ro','pl']) {
    const page=await makePage(250,215);
    await page.goto('https://weatherpulse.eu/widget/kp.html?lang='+lang);
    await page.locator('#days div').first().waitFor();
    await page.locator('.dial b').waitFor();
    await fit(page,'kp narrow '+lang); await page.close();
  }
  for (const kind of ['kp','weather']) {
    const page=await makePage(320,kind==='kp'?190:230,true);
    await page.goto('https://weatherpulse.eu/widget/'+kind+'.html?lat=42&lon=23&name=София');
    await page.getByText('Няма данни в момента',{exact:true}).waitFor(); await fit(page,'error '+kind);
    await page.close();
  }
  for(const [width,height] of [[1440,900],[390,844],[320,820]]) {
    const page=await makePage(width,height);
    await page.goto('https://preview.astropulse.test/');
    for(const kind of ['moon','kp']) {
      const frame=page.frameLocator('iframe[src*="/'+kind+'.html"]');
      await frame.locator(kind==='moon'?'#next div':'#days div').first().waitFor();
      if(kind==='kp') await frame.locator('.dial b').waitFor();
      await fit(frame,'gallery '+kind+' '+width);
    }
    await page.screenshot({path:path.join(output,'sky-'+width+'.png'),fullPage:true});
    await page.close();
  }
  // Match the reported regression: a widget left open changes from 1.0 to
  // 0.3 within a minute without a reload, showing NOAA's actual timestamp.
  const changing = await makePage(320,190);
  let sampleCount=0;
  await changing.route('**/planetary_k_index_1m.json', async route=>{
    sampleCount++;
    if(sampleCount>=3) return route.fulfill({status:503,headers:{'Access-Control-Allow-Origin':'*'},body:''});
    const measurement=new Date(date.getTime()+(sampleCount-1)*60000).toISOString();
    return route.fulfill({json:[{estimated_kp:sampleCount===1?1.0:0.3,time_tag:measurement}],headers:{'Access-Control-Allow-Origin':'*'}});
  });
  await changing.clock.install({time:date});
  await changing.goto('https://weatherpulse.eu/widget/kp.html');
  await changing.locator('.dial b').filter({hasText:/^1\.0$/}).waitFor();
  assert.equal(await changing.locator('.kp-updated time').getAttribute('datetime'),date.toISOString());
  await changing.clock.fastForward(61000);
  await changing.locator('.dial b').filter({hasText:/^0\.3$/}).waitFor();
  const updated=await changing.locator('.kp-updated time').getAttribute('datetime');
  assert.equal(updated,new Date(date.getTime()+60000).toISOString());
  await changing.clock.fastForward(61000);
  await changing.getByText('Няма данни в момента',{exact:true}).waitFor();
  assert.equal(await changing.locator('.dial b').innerText(),'0.3');
  assert.equal(await changing.locator('.kp-updated time').getAttribute('datetime'),updated);
  await fit(changing,'last known value on error'); await changing.close();
  const onlyNow = await makePage(320,190);
  await onlyNow.route('**/noaa-planetary-k-index-forecast.json',route=>route.fulfill({status:503,headers:{'Access-Control-Allow-Origin':'*'},body:''}));
  await onlyNow.goto('https://weatherpulse.eu/widget/kp.html');
  await onlyNow.locator('.dial b').waitFor();
  assert.equal(await onlyNow.locator('.dial b').innerText(),'0.3');
  await onlyNow.close();
  // Auto theme uses the browser preference. Host sites with an explicit theme
  // switch can set theme=dark or theme=light directly on the frame URL.
  const auto=await makePage(320,190);
  await auto.goto('https://weatherpulse.eu/widget/moon.html?theme=auto');
  assert.equal(await auto.locator('html').evaluate(el=>getComputedStyle(el).getPropertyValue('--panel').trim()),'#0d1830');
  await auto.emulateMedia({colorScheme:'light'});
  assert.equal(await auto.locator('html').evaluate(el=>getComputedStyle(el).getPropertyValue('--panel').trim()),'#fffaf0');
  await auto.close();
  await browser.close(); assert.deepEqual(errors,[]);
  console.log('PASS: premium widgets in compatible sizes, both themes, translated Kp, data failure, responsive embedding.');
})().catch(err=>{console.error(err);process.exit(1)});
