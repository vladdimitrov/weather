// Raises the ?v= of changed CSS/JS files in the generators or in the published pages (the service worker keeps a
// versioned file forever). For a change that waits in a branch: the branch carries the sources, the ~2 900 pages get the
// new numbers on the day of the release, so the daily forecast commits make no conflicts meanwhile.
//   node .github/scripts/bump-assets.js --sources css/theme.css=73 …   generators and scripts (.js)
//   node .github/scripts/bump-assets.js --pages css/theme.css=73 …     the HTML pages
// Running it twice changes nothing.
const fs = require('fs');
const { execFileSync } = require('child_process');
const args = process.argv.slice(2);
const pages = args.includes('--pages');
if (pages === args.includes('--sources')) { console.error('Give --sources or --pages.'); process.exit(1); }
const pairs = args.filter(arg => /^[^=]+=\d+$/.test(arg)).map(arg => arg.split('='));
pairs.forEach(([file]) => { if (!fs.existsSync(file)) { console.error(`No such file: ${file}`); process.exit(1); } });
const rules = pairs.map(([file, v]) => [new RegExp(`(["'\`(]/?${file.replace(/[.\\]/g, '\\$&')}\\?v=)\\d+`, 'g'), `$1${v}`]);
const files = execFileSync('git', pages ? ['ls-files', '*.html'] : ['ls-files', '*.js'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(Boolean);
let changed = 0;
for (const file of files) {
  if (!fs.existsSync(file)) continue;
  const before = fs.readFileSync(file, 'utf8');
  const after = rules.reduce((text, [from, to]) => text.replace(from, to), before);
  if (after !== before) { fs.writeFileSync(file, after); changed++; }
}
console.log(`${changed} ${pages ? 'pages' : 'source files'} with new versions.`);
