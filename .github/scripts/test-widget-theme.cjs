// Contrast checks and browser regression for custom and transparent embed themes.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {hex,contrast,palette}=require('../../widget/theme.js');
const root=path.resolve(__dirname,'../..');
const output=process.env.WIDGET_SCREENSHOTS||'/tmp/widget-review';
fs.mkdirSync(output,{recursive:true});
for(const color of ['#060e20','#fffaf0','#777777','#757575','#f1b200','#1b6844','#ff0000','#8463c1','#ffffff','#000000']){
  const vars=palette(color).vars;
  assert.equal(vars['--panel'],color);
  for(const key of ['--text','--muted','--gold','--calm','--active','--storm']){
    assert.ok(contrast(vars['--panel'],vars[key])>=4.5,color+' '+key+' contrast on panel');
    assert.ok(contrast(vars['--surface'],vars[key])>=4.5,color+' '+key+' contrast on forecast surface');
  }
}
assert.equal(hex('#abc'),'#aabbcc');
assert.equal(hex('red; background:url(https://example.test)'),null);
assert.equal(palette('invalid').vars['--panel'],'#0d1830');
const now=new Date();
const forecast=[4.7,3.7,2.7].map((kp,i)=>({time_tag:new Date(now.getTime()+i*86400000).toISOString().slice(0,19),kp}));
const weather={current:{weather_code:1,temperature_2m:7.1,apparent_temperature:4.3,wind_speed_10m:12},daily:{time:forecast.map(d=>d.time_tag.slice(0,10)),weather_code:[1,3,61],temperature_2m_max:[8,6,5],temperature_2m_min:[-1,0,1]}};
(async()=>{
  const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
  async function makePage(width=520,height=290){
    const page=await browser.newPage({viewport:{width,height},locale:'bg-BG',colorScheme:'dark',serviceWorkers:'block'});
    await page.route('**/*',async route=>{
      const url=new URL(route.request().url());
      if(url.hostname==='weatherpulse.eu'){
        const requested=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname;
        const file=path.resolve(root,'.'+requested);
        if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file});
      }
      if(url.hostname==='services.swpc.noaa.gov'||url.hostname==='api.open-meteo.com'){
        const data=url.hostname==='api.open-meteo.com'?weather:url.pathname.includes('1m')?[{estimated_kp:.3,time_tag:now.toISOString()}]:forecast;
        return route.fulfill({json:data,headers:{'Access-Control-Allow-Origin':'*'}});
      }
      return route.abort();
    });
    return page;
  }
  async function check(target, color, mode){
    const html=target.locator('html[style*="--panel: '+color+'"]');
    await html.waitFor({state:'attached'});
    if(mode==='transparent')await target.locator('.card[style*="transparent"]').waitFor({state:'attached'});
    assert.equal(await html.evaluate(el=>getComputedStyle(el).getPropertyValue('--panel').trim()),color);
    const bg=await target.locator('.card').evaluate(el=>getComputedStyle(el).backgroundColor);
    const expected=mode==='transparent'?'rgba(0, 0, 0, 0)':'rgb('+color.slice(1).match(/../g).map(c=>parseInt(c,16)).join(', ')+')';
    assert.equal(bg,expected,mode+' '+color);
    const geometry=await html.evaluate(el=>({w:el.scrollWidth,h:el.scrollHeight,iw:innerWidth,ih:innerHeight}));
    assert.ok(geometry.w<=geometry.iw&&geometry.h<=geometry.ih,JSON.stringify(geometry));
  }
  for(const kind of ['moon','kp','weather'])for(const [mode,color] of [['custom','#060e20'],['custom','#f4eee3'],['custom','#777777'],['transparent','#183329']]){
    const page=await makePage();
    const extra=kind==='weather'?'&lat=42.6977&lon=23.3219&name=София&page=/vremeto/sofia/':'';
    await page.goto('https://weatherpulse.eu/widget/'+kind+'.html?theme='+mode+'&bg='+color.slice(1)+extra);
    await page.locator(kind==='moon'?'#next div':'#days div').first().waitFor();
    if(kind==='kp')await page.locator('.dial b').waitFor();
    await check(page,color,mode);
    await page.screenshot({path:path.join(output,`theme-${kind}-${mode}-${color.slice(1)}.png`)});
    await page.close();
  }
  const page=await makePage(1440,1000);
  await page.goto('https://weatherpulse.eu/uidzhet/',{waitUntil:'domcontentloaded'});
  for(const [selectId,colorId,previewId,codeId] of [
    ['widgetTheme','widget-color','widgetPreview','widgetCode'],
    ['sky-kp-theme','sky-kp-color','sky-kp-preview','sky-kp'],
    ['sky-luna-theme','sky-luna-color','sky-luna-preview','sky-luna']
  ]){
    const select=page.locator('#'+selectId);
    await select.selectOption('custom');
    await page.locator('#'+colorId).fill('#243b53');
    const preview=page.locator('#'+previewId);
    await preview.scrollIntoViewIfNeeded();
    const code=await page.locator('#'+codeId).inputValue();
    assert.ok(code.includes('theme=custom&amp;bg=243b53'),code.slice(0,300));
    // The preview and generator are same-origin. Check the actual DOM and
    // computed color directly after the lazy/eager frame navigation.
    async function verifyPreview(mode) {
      try {
        await page.waitForFunction(({id,mode})=>{
          const frame=document.getElementById(id);
          const doc=frame.contentDocument;
          if(!doc||!doc.querySelector('.card'))return false;
          const root=doc.documentElement;
          const expected=mode==='transparent'?'rgba(0, 0, 0, 0)':'rgb(36, 59, 83)';
          return root.style.getPropertyValue('--panel').trim()==='#243b53' &&
            frame.contentWindow.getComputedStyle(doc.querySelector('.card')).backgroundColor===expected;
        },{id:previewId,mode},{timeout:10000});
      } catch(error) {
        console.error('Preview diagnostic',previewId,await preview.evaluate(frame=>{
          const doc=frame.contentDocument;
          return {src:frame.src,actual:doc?.URL,htmlStyle:doc?.documentElement?.getAttribute('style'),
            head:doc?.head?.innerHTML?.slice(0,1500),body:doc?.body?.innerText?.slice(0,300),
            computed:doc?.querySelector('.card')?frame.contentWindow.getComputedStyle(doc.querySelector('.card')).backgroundColor:null};
        }));
        throw error;
      }
    }
    await verifyPreview('custom');
    await select.selectOption('transparent');
    assert.ok((await page.locator('#'+codeId).inputValue()).includes('theme=transparent&amp;bg=243b53'));
    await verifyPreview('transparent');
    await select.selectOption('dark');
    assert.ok(!(await page.locator('#'+codeId).inputValue()).includes('bg=243b53'));
    assert.equal(await page.locator('#'+colorId).isVisible(),false);
  }
  await page.close();await browser.close();
  console.log('PASS: theme colors, contrast, all three widgets, transparent mode, generator/previews and legacy options');
})().catch(err=>{console.error(err);process.exit(1)});
