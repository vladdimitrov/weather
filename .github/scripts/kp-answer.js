// "Има ли магнитна буря в момента?": the first block of the Bulgarian /magnitni-buri/ (27 Dec 2026, owner), written by
// build-storms.js between the kp-now marks. The HTML carries the last measured Kp with its hour and never says "Да/Не":
// it is read hours later. js/storm-page.js (renderAnswer) gives the answer while the measurement is at most 3 hours old.
const { kpColor } = require('./kp-colors.js');
const MARKS = /[ \t]*<!-- kp-now:start -->[\s\S]*?<!-- kp-now:end -->\n\n?/;
const kpText = kp => (Math.round(kp * 10) / 10).toFixed(1);
const dayText = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('bg-BG', { timeZone: 'UTC', day: 'numeric', month: 'long' });
const timeText = iso => {
  const at = options => new Intl.DateTimeFormat('bg-BG', { timeZone: 'Europe/Sofia', ...options }).format(new Date(iso));
  return `${at({ day: 'numeric', month: 'long' })}, ${new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Sofia', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso))} ч.`;
};

// days: the 3-day forecast (kp-days.js); now: { kp, time } of the last measurement, or null
// month: { url, title } of the month page to show: this month, in its last 5 days the next one (29 Dec 2026, owner:
// "магнитни бури в момента" grew from 14 to 165 clicks a week while the searches of the old month end with it)
function block(days, now, month) {
  const top = (label, d) => `<span>${label} (${dayText(d.day)}) <strong style="color:${kpColor(d.kp)}">${kpText(d.kp)}</strong></span>`;
  return `    <!-- kp-now:start --><!-- volatile -->
    <style>#stormNow.kp-answer{min-height:0;padding:14px 12px;background:rgba(6,12,30,.8)!important}.kp-answer h2{margin:0 0 6px}.kp-answer p{margin:4px 0}.kp-answer .kp-answer-word{font-size:1.5rem;font-weight:600;line-height:1.25;min-height:1.25em}.kp-answer .kp-answer-kp{font-size:1.15rem}#kpAnswerTop{font-size:.92rem}#kpAnswerTop span{white-space:nowrap}</style>
    <div class="kp-forecast storm-now kp-answer" id="stormNow"${now ? ` data-kp="${kpText(now.kp)}" data-time="${now.time}"` : ''}>
      <h2>Има ли магнитна буря в момента?</h2>
      <div data-nosnippet>
        <p class="kp-answer-word" id="kpAnswerWord">${now ? 'Последно измерване' : 'Няма скорошно измерване'}</p>
        <p class="kp-answer-kp" id="kpAnswerKp">${now ? `Kp <strong style="color:${kpColor(now.kp)}">${kpText(now.kp)}</strong> · ${timeText(now.time)}` : 'Буря има при Kp 5 и повече.'}</p>
        <p id="kpAnswerTop">Най-висок очакван Kp:<br>${top('днес', days[0])}${days[1] ? ` · ${top('утре', days[1])}` : ''}</p>
      </div>
      <p><a href="/magnitni-buri/dnes/">Магнитни бури днес по часове →</a></p>${month ? `
      <p><a href="${month.url}">Магнитни бури ${month.title} по дни →</a></p>` : ''}
    </div>
    <!-- /volatile --><!-- kp-now:end -->

`;
}
module.exports = { MARKS, block };
