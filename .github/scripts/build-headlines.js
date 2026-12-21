// Headlines of the day in "Актуално" on the Bulgarian home page (21 Dec 2026, owner, after news sites' headlines such as
// "Настъпва астрономическата зима: Днес е най-краткият ден в годината"). Not a news page and no new addresses (CLAUDE.md:
// no blog or news, no seasonal pages): each headline is a fact another page of the site already wrote today, in its
// title, its first sentence or a heading, and links to that page. Nothing is computed or requested here, so a headline
// never says more than its page. A source that is not today's (a title of another day, a page the forecast did not
// rewrite) gives no headline; with none at all the block is empty.
//   warning   /vremeto/preduprezhdeniya/  "Оранжев код днес (2 декември) – вятър в …" (title, only with an official code)
//   storm     the storm month pages        the first storm day of the next 10 days (h3 of stormDaysSection)
//   moon      /luna/pylnolunie/            its title while the full moon is at most 10 days ahead, "– ще се вижда ли?" with the cloud line
//   holiday   /praznici/                   the next long weekend's forecast (#upcoming: heading and the Sofia sentence)
//   sky       /nebeto/                     the solstice sentence of #skyAnswer
//   snow      the ski resorts              the most new snow of 7 days in their title, from 5 cm
//   air       /vremeto/kachestvo-na-vazduha/ its title on the days it names the most polluted places
// At most MAX headlines, in that order. Written between <!-- headlines:start --> and <!-- headlines:end --> of index.html,
// inside volatile marks (a new headline is not new content for the sitemap). Bulgarian only: the block is in a bg-only part.
// Run by the forecast workflow (after the pages it reads) and by the storm watch when the storm days change.
// Run from the repository root: node .github/scripts/build-headlines.js
const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const HOME = path.join(ROOT, 'index.html');
const MAX = 5;
const AHEAD = 10; // days
const MONTHS = ['януари', 'февруари', 'март', 'април', 'май', 'юни', 'юли', 'август', 'септември', 'октомври', 'ноември', 'декември'];
const MONTH_SLUG = ['yanuari', 'fevruari', 'mart', 'april', 'may', 'yuni', 'yuli', 'avgust', 'septemvri', 'oktomvri', 'noemvri', 'dekemvri'];
const SKI = ['bansko', 'borovets', 'pamporovo', 'chepelare', 'dobrinishte', 'aleko'];

const sofiaDay = (date = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sofia' }).format(date);
const addDays = (iso, n) => new Date(Date.parse(iso + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000);
const dayWords = iso => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
// "24 декември" (+ the year of `near`, or the next one for a month already past) → ISO
function isoOf(words, near) {
  const m = words.match(/^(\d{1,2}) ([а-я]+)(?: (\d{4}))?/);
  const month = m ? MONTHS.indexOf(m[2]) : -1;
  if (month < 0) return null;
  let year = m[3] ? Number(m[3]) : Number(near.slice(0, 4));
  if (!m[3] && month + 1 < Number(near.slice(5, 7))) year++;
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(Number(m[1])).padStart(2, '0')}`;
}

const decode = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = s => decode(s.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
const read = url => { try { return fs.readFileSync(path.join(ROOT, url, 'index.html'), 'utf8'); } catch { return null; } };
const titleOf = html => { const m = html && html.match(/<title[^>]*>([^<]*)<\/title>/); return m ? decode(m[1]).replace(/ \| Weather Pulse$/, '') : null; };
const descriptionOf = html => { const m = html && html.match(/<meta name="description" content="([^"]*)"/); return m ? decode(m[1]) : ''; };
const upper = s => s.charAt(0).toLocaleUpperCase('bg-BG') + s.slice(1);

// "Оранжев код днес (2 декември) – вятър в Кърджали и Смолян"
function warning(today) {
  const url = '/vremeto/preduprezhdeniya/';
  const m = (titleOf(read(url)) || '').match(/^((?:Жълт|Оранжев|Червен) код) днес \((\d{1,2} [а-я]+)\)(.*)$/);
  if (!m || isoOf(m[2], today) !== today) return null;
  return { url, text: `${m[1]} днес (${m[2]})${m[3].replace(/^ – /, ': ')}` };
}

// The first storm day (rounded Kp 5+) of the next AHEAD days on this month's or the next month's page
function storm(today) {
  const months = [today, addDays(today.slice(0, 8) + '01', 32)].map(iso => ({ iso, url: `/magnitni-buri/${MONTH_SLUG[Number(iso.slice(5, 7)) - 1]}-${iso.slice(0, 4)}/` }));
  for (const { iso, url } of months) {
    const html = read(url);
    if (!html) continue;
    for (const h of html.matchAll(/<h3 id="(buria-(\d{1,2})-([a-z]+))">([^<]*)<\/h3>/g)) {
      const month = MONTH_SLUG.indexOf(h[3]);
      if (month < 0) continue;
      const day = `${iso.slice(0, 4)}-${String(month + 1).padStart(2, '0')}-${h[2].padStart(2, '0')}`;
      const ahead = daysBetween(today, day);
      if (ahead < 0 || ahead > AHEAD) continue;
      // "Магнитна буря на 21 декември 2026 г. – Kp 5, слаба буря (G1)" / "Възможна магнитна буря на 25 декември 2026 г. – Kp 5"
      const words = strip(h[4]).match(/^(Възможна магнитна буря|Магнитна буря) на \d{1,2} [а-я]+ \d{4} г\. – (.+)$/);
      if (!words) continue;
      const when = ahead === 0 ? `днес (${dayWords(day)})` : ahead === 1 ? `утре (${dayWords(day)})` : `на ${dayWords(day)}`;
      const possible = words[1].startsWith('Възможна');
      return { url: `${url}#${h[1]}`, text: `${possible ? 'Възможна магнитна буря' : 'Магнитна буря'} ${when}: ${words[2]}${possible ? ' по прогнозата на NOAA' : ''}` };
    }
  }
  return null;
}

// /luna/pylnolunie/ while the next full moon is at most AHEAD days away (its description: "следващото пълнолуние е <ден>, 24 декември 2026 г.")
function moon(today) {
  const url = '/luna/pylnolunie/';
  const html = read(url);
  const title = titleOf(html);
  const next = descriptionOf(html).match(/следващото пълнолуние е [а-я]+, (\d{1,2} [а-я]+ \d{4})/);
  const day = next && isoOf(next[1], today);
  if (!title || !day) return null;
  const ahead = daysBetween(today, day);
  if (ahead < 0 || ahead > AHEAD) return null;
  // "Пълнолуние декември 2026 – суперлуна на 24 декември, 03:28 ч." → "Суперлуна на 24 декември, 03:28 ч."
  const head = title.replace(/ \| .*$/, '').match(/^Пълнолуние [а-я]+ \d{4} – (.+)$/);
  const text = head ? (/^суперлуна/.test(head[1]) ? upper(head[1]) : `Пълнолуние на ${head[1]}`) : title;
  return { url, text: /Ще се вижда ли\?/.test(descriptionOf(html)) ? `${text} – ще се вижда ли?` : text };
}

// The forecast of the next long weekend on /praznici/ (written there only when it starts within 10 days)
function holiday(today) {
  const url = '/praznici/';
  const html = read(url);
  const block = html && html.match(/<section class="info-card holiday-upcoming" id="upcoming" data-from="(\d{4}-\d{2}-\d{2})" data-to="(\d{4}-\d{2}-\d{2})">\s*<h2>([^<]*)<\/h2>\s*<p>([^<]*)<\/p>/);
  if (!block || block[2] < today) return null;
  // "Времето за Коледа (24 декември – 28 декември)" → "Времето за Коледа (24 – 28 декември)"
  const heading = strip(block[3]).replace(/\((\d{1,2}) ([а-я]+) – (\d{1,2}) \2\)/, '($1 – $3 $2)');
  const sofia = strip(block[4]).match(/В София: (от [^.]+)\./);
  return { url: `${url}#upcoming`, text: sofia ? `${heading}: в София ${sofia[1]}` : heading };
}

// The solstice sentence of /nebeto/ ("Към 21 декември 2026 г.: Зимното слънцестоене е днес – най-краткият ден в годината (в София 9 ч 02 мин); …")
function sky(today) {
  const url = '/nebeto/';
  const p = (read(url) || '').match(/<p class="storm-intro" id="skyAnswer">([^<]*)<\/p>/);
  const text = p ? strip(p[1]) : '';
  const asOf = text.match(/^Към (\d{1,2} [а-я]+ \d{4}) г\.:/);
  if (!asOf || isoOf(asOf[1], today) !== today) return null;
  const m = text.match(/(Зимното|Лятното) слънцестоене е (днес|на \d{1,2} [а-я]+)(?: \d{4} г\.)? – (най-[а-я]+ ден в годината) \(в София ([^)]+)\)/);
  if (!m) return null;
  return { url, text: m[2] === 'днес' ? `Днес е ${m[1].toLowerCase()} слънцестоене – ${m[3]}: ${m[4]} в София`
    : `${m[1]} слънцестоене ${m[2]} – ${m[3]} (${m[4]} в София)` };
}

// The most new snow of 7 days in the titles of the ski resorts ("Времето в Банско – до 40 см нов сняг за 7 дни, днес 2°/9°")
function snow() {
  let best = null;
  for (const slug of SKI) {
    const url = `/vremeto/${slug}/`;
    const m = (titleOf(read(url)) || '').match(/^Времето ((?:във|в|на) .+?) – до (\d+) см нов сняг за 7 дни/);
    if (m && Number(m[2]) >= 5 && (!best || Number(m[2]) > best.cm)) best = { url, cm: Number(m[2]), where: m[1] };
  }
  return best && { url: best.url, text: `До ${best.cm} см нов сняг ${best.where} за 7 дни` };
}

// "Качество на въздуха днес (21 декември) – най-замърсено в София и Пловдив, ФПЧ до 104 µg/m³"
function air(today) {
  const url = '/vremeto/kachestvo-na-vazduha/';
  const m = (titleOf(read(url)) || '').match(/^Качество на въздуха днес \((\d{1,2} [а-я]+)\) – (най-замърсено .+)$/);
  if (!m || isoOf(m[1], today) !== today) return null;
  return { url, text: `Въздухът днес (${m[1]}): ${m[2]}` };
}

function headlines(today) {
  const list = [];
  for (const make of [warning, storm, moon, holiday, sky, snow, air]) {
    try {
      const item = make(today);
      if (item && list.length < MAX) list.push(item);
    } catch (error) {
      console.log(`build-headlines.js: ${make.name}: ${error.message}`); // one source never stops the others
    }
  }
  return list;
}

const MARKS = /(<!-- headlines:start[^>]*-->)[\s\S]*?(<!-- headlines:end -->)/;
function block(list) {
  if (!list.length) return '';
  return '<!-- volatile --><p class="city-actions home-headlines">' +
    list.map(item => `<a class="btn" href="${esc(item.url)}">${esc(item.text)} →</a>`).join('') + '</p><!-- /volatile -->';
}

if (require.main === module) {
  const today = process.env.HEADLINES_DAY || sofiaDay();
  const html = fs.readFileSync(HOME, 'utf8');
  if (!MARKS.test(html)) throw new Error('build-headlines.js: the headlines marks were not found in index.html');
  const list = headlines(today);
  const next = html.replace(MARKS, (m, start, end) => start + block(list) + end);
  if (next !== html) fs.writeFileSync(HOME, next);
  console.log(`Headlines of ${today}: ${list.length ? list.map(item => item.text).join(' | ') : 'none'}`);
}

module.exports = { headlines, block };
