// Explicit background matching for cross-origin embeds. No access to the host page.
(function (root) {
  'use strict';
  function hex(value) {
    const raw = String(value || '').trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(raw)) return '#' + raw.split('').map(c => c+c).join('').toLowerCase();
    return /^[0-9a-f]{6}$/i.test(raw) ? '#' + raw.toLowerCase() : null;
  }
  function rgb(value) { return value.slice(1).match(/../g).map(c => parseInt(c,16)); }
  function mix(a,b,amount) {
    const x=rgb(a), y=rgb(b);
    return '#' + x.map((n,i)=>Math.round(n+(y[i]-n)*amount).toString(16).padStart(2,'0')).join('');
  }
  function luminance(value) {
    return rgb(value).map(v=>{ const n=v/255; return n<=.04045?n/12.92:((n+.055)/1.055)**2.4; })
      .reduce((sum,n,i)=>sum+n*[.2126,.7152,.0722][i],0);
  }
  function contrast(a,b) { const x=luminance(a),y=luminance(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
  function palette(chosen) {
    const panel=hex(chosen)||'#0d1830';
    const dark=contrast(panel,'#ffffff')>=contrast(panel,'#000000');
    const ink=dark?'#ffffff':'#000000';
    const opposite=dark?'#000000':'#ffffff';
    let surface=mix(panel,ink,.07);
    if(contrast(surface,ink)<4.5) surface=mix(panel,opposite,.07);
    const readable=seed=>{
      for(let i=0;i<=100;i+=1){
        const color=mix(seed,ink,i/100);
        if(contrast(panel,color)>=4.5&&contrast(surface,color)>=4.5)return color;
      }
      return ink;
    };
    return {
      dark, vars:{
        '--panel':panel,'--surface':surface,'--text':readable(dark?'#f7f2e9':'#302a28'),
        '--muted':readable(dark?'#bec8d8':'#625b53'),'--gold':readable(dark?'#eac76b':'#7d5c1f'),
        '--calm':readable(dark?'#80cbb2':'#246754'),'--active':readable(dark?'#eac76b':'#7d5c1f'),
        '--storm':readable(dark?'#f0a29b':'#a53d39'),'--border':mix(panel,ink,.26),
        '--track':mix(panel,ink,.18),'--art-opacity':dark?'.70':'.45','--art-compact-opacity':dark?'.35':'.22'
      }
    };
  }
  function apply(doc,query) {
    const params=new URLSearchParams(query),theme=params.get('theme');
    if(theme!=='custom'&&theme!=='transparent')return;
    const {dark,vars}=palette(params.get('bg'));
    const html=doc.documentElement;
    html.style.colorScheme=dark?'dark':'light';
    for(const [key,value] of Object.entries(vars))html.style.setProperty(key,value);
    if(theme==='transparent'){
      const card=doc.querySelector('.card');
      if(card)card.style.backgroundColor='transparent';
    }
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={hex,contrast,palette,apply};
  else apply(root.document,root.location.search);
})(typeof globalThis!=='undefined'?globalThis:this);
