// Mountain passes of Bulgaria with a page /prohodi/<slug>/ (Bulgarian only): build-extra.js writes
// the pages, /js/passes.js fills the forecast. The height, coordinates, road and the facts of the
// texts come from Wikipedia (checked November 2026); write only what a source says.
//   name       as people search it ("Петрохан")
//   title      the full name for the title ("проход Петрохан"); of: the form after "на"/"за" ("Шипченския проход")
//   elevation  of the highest point of the road, m (the forecast is made for this height)
//   warn       the provinces on both sides (official warnings of NIMH, bg-provinces.js)
//   road       the road number, when the source gives it
//   text       what the pass is and why the weather there matters
// The pass pages are paused for good (November 2026, owner's decision): whether a road is passable is
// high-responsibility information we cannot guarantee (CLAUDE.md). With false there are no /prohodi/ pages,
// no links to them and no pass chip on the home page; the old addresses are redirects (build-redirects.js).
const ENABLED = false;

const PASSES = [
  {
    slug: 'petrohan', name: 'Петрохан', title: 'проход Петрохан', of: 'проход Петрохан', lat: 43.1225, lon: 23.1253, elevation: 1444,
    mountain: 'Западна Стара планина', connects: 'София и Монтана', road: 'път 81', warn: ['montana', 'sofia-province'],
    text: 'Петрохан е най-краткият път от София към Северозападна България, Видин и моста Видин – Калафат към Румъния. Проходът е на 1444 м, затова времето горе често е много по-сурово, отколкото в София и Монтана: по-студено, с повече сняг и по-силен вятър по откритото било.'
  },
  {
    slug: 'shipka', name: 'Шипка', title: 'Шипченски проход', of: 'Шипченския проход', lat: 42.7550, lon: 25.3189, elevation: 1190,
    mountain: 'Централна Стара планина', connects: 'Габрово и Казанлък', road: 'път I-5', warn: ['gabrovo', 'stara-zagora'],
    text: 'Шипченският проход свързва Габрово и Казанлък и е част от път I-5 от Русе до границата с Гърция при Маказа. До него е паметникът на връх Столетов, а оттук тръгва пътят към Бузлуджа. На 1190 м зимата идва по-рано, отколкото в долините от двете страни.'
  },
  {
    slug: 'beklemeto', name: 'Беклемето (Троянски проход)', title: 'Троянски проход (Беклемето)', of: 'Троянския проход (Беклемето)', lat: 42.7806, lon: 24.6058, elevation: 1520,
    mountain: 'Централна Стара планина', connects: 'Троян и Кърнаре', road: 'път 35', warn: ['lovech', 'plovdiv'],
    text: 'Троянският проход, наричан и Беклемето, е един от най-високите пътища през Стара планина – около 1520 м. Свързва Троян с Кърнаре и Карловското поле. Горната част на пътя минава по открито, незалесено било, където вятърът и снегът се усещат най-силно.'
  },
  {
    slug: 'vitinya', name: 'Витиня', title: 'проход Витиня', of: 'проход Витиня', lat: 42.7814, lon: 23.7994, elevation: 970,
    mountain: 'Стара планина', connects: 'София и Ботевград', road: null, warn: ['sofia-province'],
    text: 'През Витиня минава пътят от София за Ботевград и Северна България. Под билото магистрала „Хемус“ минава през тунел, но подходите към него са на около 1000 м и там снегът и поледицата идват по-рано, отколкото в Софийското поле.'
  },
  {
    slug: 'predela', name: 'Предела', title: 'проход Предела', of: 'проход Предела', lat: 41.8814, lon: 23.3486, elevation: 1140,
    mountain: 'между Рила и Пирин', connects: 'Симитли и Разлог', road: 'път II-19', warn: ['blagoevgrad'],
    text: 'Предела е седловината между Рила и Пирин, през която минава пътят Симитли – Разлог – Банско. Проходът е дълъг около 20 км, с най-висока точка 1140 м. През зимата е основният път към ски курорта Банско, затова снегът тук засяга много пътуващи.'
  },
  {
    slug: 'yundola', name: 'Юндола', title: 'проход Юндола', of: 'проход Юндола', lat: 42.0631, lon: 23.8548, elevation: 1370,
    mountain: 'между Рила и Родопите', connects: 'Велинград и Якоруда', road: null, warn: ['pazardzhik', 'blagoevgrad'],
    text: 'Юндола е между Рила и Западните Родопи, на пътя от Велинград към Якоруда, Разлог и Банско. Пътят минава на около 1370 м, много по-високо от Велинград, затова тук често вали сняг, когато в града вали дъжд.'
  },
  {
    slug: 'rozhen', name: 'Рожен', title: 'проход Рожен', of: 'проход Рожен', lat: 41.6736, lon: 24.7350, elevation: 1430,
    mountain: 'Западни Родопи', connects: 'Пловдив и Смолян (през Чепеларе)', road: 'път II-86', warn: ['smolyan'],
    text: 'Проходът Рожен е на пътя Пловдив – Смолян, между Чепеларе и Смолян, на около 1430 м. Пътят се поддържа целогодишно, защото е главната връзка на Смолян с Пловдив. Северно от седловината е Националната астрономическа обсерватория Рожен.'
  },
  {
    slug: 'republikata', name: 'Хаинбоаз (Проход на Републиката)', title: 'Проход на Републиката (Хаинбоаз)', of: 'Прохода на Републиката (Хаинбоаз)', lat: 42.7972, lon: 25.6750, elevation: 700,
    mountain: 'Стара планина', connects: 'Велико Търново и Гурково', road: 'път II-55', warn: ['veliko-tarnovo', 'stara-zagora'],
    text: 'Проходът на Републиката, известен като Хаинбоаз, свързва Велико Търново (през Килифарево) с Гурково. По него минават много тежкотоварни камиони между Северна и Южна България, затова снегът и поледицата тук бързо затрудняват движението.'
  },
  {
    slug: 'kotlenski', name: 'Котленски проход', title: 'Котленски проход', of: 'Котленския проход', lat: 42.9175, lon: 26.4506, elevation: 650,
    mountain: 'Източна Стара планина', connects: 'Котел и разклона Петолъчката', road: 'път 48', warn: ['sliven'],
    text: 'Котленският проход е на път 48 и свързва Котел с разклона Петолъчката край Сливен. Той е един от главните пътища между Северна и Южна България в източната част на Стара планина и обходен път, когато Хаинбоаз е затворен.'
  },
  {
    slug: 'varbishki', name: 'Върбишки проход', title: 'Върбишки проход', of: 'Върбишкия проход', lat: 42.9275, lon: 26.6683, elevation: 900,
    mountain: 'Източна Стара планина', connects: 'Шумен и разклона Петолъчката (през Върбица)', road: null, warn: ['shumen', 'sliven'],
    text: 'Върбишкият проход свързва Шумен през Върбица с разклона Петолъчката. Пътят е с много завои и се изкачва до около 900 м. Тук през 811 г. хан Крум разбива армията на византийския император Никифор I.'
  },
  {
    slug: 'rishki', name: 'Ришки проход', title: 'Ришки проход', of: 'Ришкия проход', lat: 42.9372, lon: 26.9394, elevation: 400,
    mountain: 'Източна Стара планина', connects: 'Шумен и Карнобат', road: null, warn: ['shumen', 'burgas'],
    text: 'Ришкият проход свързва Шумен и Карнобат през село Риш. Висок е около 400 м – най-ниският от проходите тук, – но и тук през зимата може да има сняг и поледица. През 759 г. в прохода българите побеждават византийската армия.'
  }
];

module.exports = ENABLED ? PASSES : [];
