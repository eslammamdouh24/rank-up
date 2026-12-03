/* RANK UP: simple offline gym tracker with a game layer. All data stays on this phone (localStorage + IndexedDB). */
'use strict';
const { EX, WORKOUTS, UPPER, LOWER, FOCUS } = DATA;
const KEY = 'gymApp.v1';
const DAYS = ['الحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
const LABEL = { A: 'Workout A', B: 'Workout B', U: 'Upper Day', L: 'Lower Day', FL: 'Legs Focus', FB: 'Back & Posture Focus', FC: 'Chest & Arms Focus' };
const UPPER_KEYS = ['chestpress', 'row', 'machinerow', 'facepull', 'pulldown', 'vbar', 'dbbench', 'revfly', 'triceps', 'triext', 'curl', 'dbcurl', 'dbrow', 'inclinedb', 'pecfly', 'hammer', 'sapull',
  'onearmcable', 'assistpull', 'rearcable', 'inclinerow', 'underpull', 'crossover', 'pushup', 'inclinemach', 'dbfly', 'dipmach', 'preacher', 'ezcurl', 'revpush'];
const BODYWEIGHT = ['deadbug', 'plank', 'bridge', 'pushup', 'sideplank', 'revcrunch'];
// The alternative for each exercise (tap "بديل" to swap it for today).
const ALT = {
  legpress: 'goblet', goblet: 'legpress', chestpress: 'dbbench', dbbench: 'chestpress', row: 'machinerow', machinerow: 'row',
  legcurl: 'lyingcurl', lyingcurl: 'legcurl', facepull: 'revfly', revfly: 'facepull', deadbug: 'plank', plank: 'deadbug',
  pulldown: 'vbar', vbar: 'pulldown', backext: 'bridge', bridge: 'backext', triceps: 'triext', triext: 'triceps',
  curl: 'dbcurl', dbcurl: 'curl', legext: 'legpress',
  calfpress: 'legpress', splitsquat: 'goblet', dbrow: 'machinerow', inclinedb: 'chestpress', pecfly: 'dbbench', hammer: 'dbcurl', sapull: 'vbar',
  hack: 'legpress', rdl: 'backext', stepup: 'splitsquat', abductor: 'bridge', adductor: 'abductor', seatcalf: 'calfpress', onearmcable: 'row',
  assistpull: 'pulldown', rearcable: 'revfly', inclinerow: 'machinerow', underpull: 'pulldown', crossover: 'pecfly', pushup: 'chestpress', inclinemach: 'chestpress',
  dbfly: 'pecfly', dipmach: 'triext', preacher: 'curl', ezcurl: 'dbcurl', revpush: 'triceps', pallof: 'deadbug', sideplank: 'plank', revcrunch: 'deadbug',
};
// variety: from week 3, every second week uses a variant for the same muscle (same sets and reps); days before this update keep their original plan
const VARIANT = { legpress: 'hack', legcurl: 'lyingcurl', splitsquat: 'stepup', calfpress: 'seatcalf', chestpress: 'inclinemach', pecfly: 'crossover', row: 'onearmcable',
  machinerow: 'inclinerow', pulldown: 'underpull', revfly: 'rearcable', triceps: 'revpush', curl: 'preacher', plank: 'sideplank', deadbug: 'pallof', backext: 'rdl', dbcurl: 'ezcurl', triext: 'dipmach' };
const VARIANT_FROM = '2026-12-03';

// Warm-up and cool-down moves, each with a start and an end picture.
// Warm-up (~10 min): get warm, move every joint gently, then wake up the legs and hips. Neck-safe.
const WARM = [
  ['Bicycling_Stationary', 'عجلة أو مشي', 'Bike / Treadmill', '5 دقايق، مجهود خفيف لحد ما تعرق شوية'],
  ['Arm_Circles', 'لف الدراعات', 'Arm Circles', '10 لقدام و10 لورا • دواير صغيرة وبعدين أكبر'],
  ['Shoulder_Circles', 'لف الكتف لورا', 'Shoulder Rolls', '10 مرات: ارفع كتافك ولفّهم لورا ولتحت'],
  ['chin_tuck', 'شد الدقن لورا', 'Chin Tucks', '8 مرات: رجّع دقنك لورا بخط مستقيم واثبت 3 ثواني، من غير ألم'],
  ['Cat_Stretch', 'القطة والجمل', 'Cat-Cow', '8 مرات ببطء: قوّس ضهرك لفوق، وبعدين نزّله لتحت'],
  ['Standing_Hip_Circles', 'لف الحوض', 'Hip Circles', '8 لكل اتجاه • إيديك على وسطك'],
  ['Torso_Rotation', 'لف الجذع', 'Torso Rotation', '10 لكل ناحية ببطء • دراعاتك قدامك وراسك تلف مع صدرك (الكورة مش لازم)'],
  ['Bodyweight_Squat', 'سكوات من غير وزن', 'Bodyweight Squat', '10 ببطء • ممكن تنزل لحد ما تلمس بنش'],
  ['Butt_Lift_Bridge', 'رفع الحوض', 'Glute Bridge', '10 مرات واثبت ثانيتين فوق • راسك على الأرض'],
];
// Stretches after the workout (~8 min): hold each one 30 seconds, breathe slowly, never bounce.
const COOL = [
  ['Kneeling_Hip_Flexor', 'مقدمة الحوض', 'Kneeling Hip Flexor', 'ركبة على الأرض وادفع الحوض لقدام بهدوء • 30 ثانية لكل رجل'],
  ['Hamstring_Stretch', 'الفخذ الخلفي', 'Hamstring Stretch', 'ضهرك مفرود وميل من الحوض لحد ما تحس شد خفيف • 30 ثانية'],
  ['On_Your_Side_Quad_Stretch', 'الفخذ الأمامي', 'Side Quad Stretch', 'نام على جنبك واسحب كعبك ناحية مؤخرتك • راسك على دراعك • 30 ثانية لكل رجل'],
  ['Calf_Stretch_Hands_Against_Wall', 'السمانة', 'Calf Stretch', 'إيديك على الحيطة ورجل لورا والكعب على الأرض • 30 ثانية لكل رجل'],
  ['One_Knee_To_Chest', 'المؤخرة وأسفل الضهر', 'Knee to Chest', 'نام على ضهرك واحضن ركبة ناحية صدرك • راسك على الأرض • 30 ثانية لكل رجل'],
  ['Childs_Pose', 'وضع الطفل', "Child's Pose", 'اقعد على كعبك ومد دراعاتك لقدام على الأرض • 30–45 ثانية'],
  ['Dynamic_Chest_Stretch', 'فتح الصدر', 'Chest Opener', 'افتح دراعاتك لورا بهدوء وارجع • 10 مرات'],
  ['Upper_Back_Stretch', 'أعلى الضهر', 'Upper Back Stretch', 'شبّك إيديك قدامك وزقّهم لقدام ودوّر ضهرك • 20–30 ثانية'],
  ['Side_Neck_Stretch', 'جانب الرقبة', 'Side Neck Stretch', 'ميّل راسك للجنب بهدوء، إيدك بتسند بس • 20 ثانية كل ناحية. لو بتوجع ← وقّف'],
];
// Activities you can log on any day, with minutes.
const ACTS = [['walk', 'مشي', 'walk'], ['run', 'جري', 'bolt'], ['football', 'كورة', 'target'], ['swim', 'سباحة', 'swim'], ['bike', 'عجلة', 'bike'], ['other', 'تاني', 'plus']];
const actName = a => a.type === 'other' ? (a.name || 'نشاط') : (ACTS.find(x => x[0] === a.type) || ACTS[5])[1];

// ------------------------------------------------------------------ icons (inline SVG)
const P = {
  dumbbell: '<path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"/>',
  nToday: '<g class="nd-l"><path d="M6.5 6.5v11M3.5 9v6"/></g><path class="nd-b" d="M6.5 12h11"/><g class="nd-r"><path d="M17.5 6.5v11M20.5 9v6"/></g>',
  nProg: '<path d="M4 20h16"/><path class="nb1" d="M7 16v-4"/><path class="nb2" d="M12 16V7"/><path class="nb3" d="M17 16v-6"/>',
  nJour: '<circle class="nr1" cx="12" cy="12" r="9"/><circle class="nr2" cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  nMe: '<circle class="nh" cx="12" cy="8" r="4"/><path class="nbody" d="M4 21a8 8 0 0 1 16 0"/>',
  chart: '<path d="M4 20h16"/><path d="M7 16v-4M12 16V7M17 16v-6"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M9 6l6 6-6 6"/>',
  chev: '<path d="M15 6l-6 6 6 6"/>',
  flame: '<path d="M12 2.5c.8 3.2 5.5 5.3 5.5 10.5a5.5 5.5 0 0 1-11 0c0-2.4 1.2-4 2.4-5 .1 2 1 3.2 2.3 3.4-.4-3.2.2-6.2.8-8.9z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 7.6-1.8"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  bolt: '<path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z"/>',
  scale: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8 10a4 4 0 0 1 8 0M12 10l1.8-2"/>',
  ruler: '<path d="M3 16.5L16.5 3 21 7.5 7.5 21z"/><path d="M7.5 12.5l2 2M10.5 9.5l2 2M13.5 6.5l2 2"/>',
  msg: '<path d="M4 5h16v11H9l-5 4z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  walk: '<circle cx="13" cy="4.5" r="2"/><path d="M9.5 21l2-6.5 3 2.5v4M8 12.5l2.2-4 3.8 1 2 3.2M11.5 14.5L10.6 10"/>',
  moon: '<path d="M20.5 13.5A8.5 8.5 0 1 1 10.5 3.5a6.6 6.6 0 0 0 10 10z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor"/>',
  down: '<path d="M12 3.5v12M7 10.5l5 5 5-5M5 20.5h14"/>',
  up: '<path d="M12 20.5v-12M7 13.5l5-5 5 5M5 3.5h14"/>',
  book: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/>',
  shield: '<path d="M12 3l7.5 3v6c0 4.8-3.3 7.8-7.5 9-4.2-1.2-7.5-4.2-7.5-9V6z"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  edit: '<path d="M4 20h4L19.5 8.5l-4-4L4 16z"/>',
  swap: '<path d="M7 7h13M17 4l3 3-3 3M17 17H4M7 14l-3 3 3 3"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  food: '<path d="M7 3v7.5a2 2 0 0 0 4 0V3M9 12.5V21M17 21V3c-2.2 0-3.5 2.6-3.5 6s1.3 4.5 3.5 4.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5v.5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  copy: '<rect x="8" y="8" width="12.5" height="12.5" rx="3"/><path d="M16 8V5.5A2 2 0 0 0 14 3.5H5.5a2 2 0 0 0-2 2V14a2 2 0 0 0 2 2H8"/>',
  share: '<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8"/><path d="M5 12v7.5h14V12"/>',
  rules: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  save: '<path d="M5 3.5h11l3.5 3.5v13.5h-14.5z"/><path d="M8 3.5V8h7M8 20.5V14h8v6.5"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11.5H4z"/><circle cx="12" cy="13.5" r="3.5"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  skip: '<path d="M6 5l9 7-9 7z"/><path d="M18 5v14"/>',
  bike: '<circle cx="6" cy="16.5" r="3.5"/><circle cx="18" cy="16.5" r="3.5"/><path d="M6 16.5l4-8h5l3 8M10 8.5h-2M13 8.5l-3 8"/>',
  swim: '<path d="M2.5 18c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 3-1.5"/><path d="M7 14l4-6 3 3 3-2"/><circle cx="17" cy="6" r="1.8"/>',
  drop: '<path d="M12 3.5c3 4 6 7.2 6 10.5a6 6 0 0 1-12 0c0-3.3 3-6.5 6-10.5z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
};
const ic = (n, cls = '') => `<svg class="i ${cls}${n === 'back' || n === 'chev' ? ' flipx' : ''}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;

// Profile fields. The values are NOT in the code (the code is public): they come from the
// personal file imported once ("استرجاع نسخة"), or are typed in "تعديل".
const PROFILE = [
  ['بياناتي', [['age', 'السن'], ['sex', 'النوع'], ['height', 'الطول'], ['startW', 'وزن البداية'], ['bmi', 'BMI'], ['goal12', 'هدف 12 أسبوع'], ['goalFar', 'الهدف البعيد']]],
  ['الصحة', [['neck', 'الرقبة'], ['meds', 'أدوية'], ['allergy', 'حساسية أكل']]],
  ['حياتي', [['job', 'الشغل'], ['activity', 'النشاط'], ['sleep', 'النوم'], ['exp', 'الخبرة'], ['challenge', 'أكبر تحدي']]],
  ['أكلي', [['kcal', 'السعرات'], ['protein', 'البروتين'], ['fat', 'الدهون'], ['carbs', 'الكربوهيدرات'], ['water', 'المية'], ['bmr', 'BMR'], ['tdee', 'TDEE'], ['usual', 'أكلي المعتاد']]],
  ['تمريني', [['days', 'الأيام'], ['split', 'النظام'], ['session', 'مدة الجلسة'], ['gym', 'الجيم']]],
];

// ------------------------------------------------------------------ storage
let saveN = 0;   // goes up on every save, so slow results are recomputed
function load() {
  saveN++;
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* ignore */ }
  s = Object.assign({ start: '2026-11-28', logs: {}, weights: {}, weekly: {}, profile: {}, meas: [], walks: {}, acts: [], custom: {}, theme: 'dark' }, s || {});
  // older versions stored walks as {date: 1}; turn them into activities (45 min)
  Object.entries(s.walks || {}).forEach(([d, v]) => { if (v) s.acts.push({ id: 'w' + d, d, type: 'walk', min: v === 1 ? 45 : +v }); });
  s.walks = {};
  return s;
}
let S = load();
function save() { saveN++; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('مش قادر أحفظ'); } }
function applyTheme() {
  document.documentElement.setAttribute('data-theme', S.theme || 'dark');
  const dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#05070d' : '#f0f4fb';
}
applyTheme();

// ------------------------------------------------------------------ language: Arabic, or English (texts come from i18n.js)
// The screens are written in Arabic. In English mode every text that appears on screen is swapped for its English version.
const LANG = S.lang === 'en' && self.EN_MAP ? 'en' : 'ar';
const AR_RX = /[؀-ۿ]/;
const SEG_RX = /[؀-ۿݐ-ݿ«»](?:[؀-ۿݐ-ݿ«»  ]*[؀-ۿݐ-ݿ«»])?/g;
const EN_RXS = LANG === 'en' ? (self.EN_RX || []).map(([p, r]) => [new RegExp(p, 'g'), r]) : [];
function T(t) {
  if (LANG !== 'en' || t == null) return t;
  t = String(t); if (!AR_RX.test(t)) return t;
  const k = t.trim(); if (self.EN_FULL[k]) return t.replace(k, self.EN_FULL[k]);
  EN_RXS.forEach(([re, r]) => { t = t.replace(re, r); });
  t = t.replace(SEG_RX, m => {
    const x = m.trim(); if (self.EN_MAP[x] != null) return m.replace(x, self.EN_MAP[x]);
    const q = x.replace(/^«|»$/g, ''); if (q !== x && self.EN_MAP[q] != null) return m.replace(x, '“' + self.EN_MAP[q] + '”');
    const ws = x.split(/\s+/); return ws.every(w => self.EN_MAP[w] != null) ? m.replace(x, ws.map(w => self.EN_MAP[w]).join(' ')) : m;
  });
  return t.replace(/←/g, '→').replace(/؟/g, '?').replace(/،/g, ',').replace(/؛/g, ';');
}
const TR_ATTRS = ['placeholder', 'aria-label', 'title'];
function trTree(root) {
  if (root.nodeType === 3) { if (AR_RX.test(root.data) && !(root.parentElement && root.parentElement.closest('[lang="ar"]'))) { const v = T(root.data); if (v !== root.data) root.data = v; } return; }
  if (root.nodeType !== 1 || root.tagName === 'SCRIPT' || root.tagName === 'STYLE') return;
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n = root; n; n = tw.nextNode()) {
    if (n.nodeType === 3) { if (AR_RX.test(n.data) && !n.parentElement.closest('[lang="ar"]')) { const v = T(n.data); if (v !== n.data) n.data = v; } }
    else TR_ATTRS.forEach(a => { const v = n.getAttribute(a); if (v && AR_RX.test(v)) n.setAttribute(a, T(v)); });
  }
}
if (LANG === 'en') {
  document.documentElement.lang = 'en'; document.documentElement.dir = 'ltr';
  new MutationObserver(ms => ms.forEach(m => {
    if (m.type === 'childList') m.addedNodes.forEach(trTree);
    else if (m.type === 'characterData') trTree(m.target);
    else { const v = m.target.getAttribute(m.attributeName); if (v && AR_RX.test(v)) m.target.setAttribute(m.attributeName, T(v)); }
  })).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: TR_ATTRS });
  trTree(document.body);
}

// ------------------------------------------------------------------ helpers
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return iso(d); };
const diffDays = (a, b) => Math.round((parseD(a) - parseD(b)) / 864e5);
const today = () => iso(new Date());
const nice = s => { const d = parseD(s); return DAYS[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1); };
const short = s => { const d = parseD(s); return d.getDate() + '/' + (d.getMonth() + 1); };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NUM = /(\d[\d.,]*%?(?:\s*[×–]\s*\d[\d.,]*%?)+)/g;
const nr = s => String(s).split(/(<[^>]+>)/).map(p => p.startsWith('<') ? p : p.replace(NUM, '<span class="nr">$1</span>')).join('');
const en = s => `<span class="en">${s}</span>`;
const num = v => { const x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isNaN(x) ? null : x; };
const fmt = x => (Math.round(x * 10) / 10).toString();
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const img = (name, n = 0) => name === 'chin_tuck' || name === 'wall_angel' ? `img/${name}_${n}.svg` : `img/${name}_${n}.webp`;
// a picture that switches between the start and the end position
const media = (name, title = '', sub = '', cls = '') => name
  ? `<div class="media flipper ${cls}"><span class="chip glass cap">البداية</span><img class="a" decoding="async" src="${img(name)}" alt=""><img class="b" loading="lazy" decoding="async" src="${img(name, 1)}" alt="">
     ${title ? `<div class="ttl">${sub ? `<div class="s">${sub}</div>` : ''}<div class="n">${title}</div></div>` : ''}</div>`
  : `<div class="media noimg ${cls}">${ic('dumbbell')}${title ? `<div class="ttl"><div class="n">${title}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>` : ''}</div>`;
function startFlip() {
  clearInterval(animInt);
  if (!$('.flipper')) return;
  animInt = setInterval(() => $$('.flipper').forEach(m => {
    m.classList.toggle('flip'); const c = m.querySelector('.cap'); if (c) c.textContent = m.classList.contains('flip') ? 'النهاية' : 'البداية';
  }), 1700);
}
// library exercise, or one you added by name
function exInfo(k) {
  return EX[k] || { name: (S.custom && S.custom[k]) || 'تمرين', ar: 'تمرين من عندك', img: null, machine: '', muscles: '', sets: '3 × 10–12', rest: '60 ث', steps: [], avoid: [], neck: '', alt: '' };
}
function actXP(d) {   // ~2 XP for every 3 minutes, max 100 a day
  const mins = (S.acts || []).filter(a => a.d === d).reduce((t, a) => t + (+a.min || 0), 0);
  return Math.min(100, Math.round(mins * 2 / 3));
}
const xpT = n => `<span class="ltr" style="font-weight:800">+${n} XP</span>`;

function startWeight() {   // number in the profile's start weight, otherwise the first weight recorded
  const p = num(String(S.profile && S.profile.startW || '').replace(/[^\d.,]/g, ''));
  if (p != null) return p;
  const ds = Object.keys(S.weights).sort();
  return ds.length ? S.weights[ds[0]] : null;
}
// calWeek = calendar week since the start (for weekly reports, averages, streaks).
// weekOf  = program week (which workouts/sets): it stays behind when you repeat a week.
function calWeek(d) { return Math.floor(diffDays(d, S.start) / 7) + 1; }
function weekOf(d) {
  let n = diffDays(d, S.start);
  (S.shifts || []).forEach(s => { if (d >= s.from) n -= s.days; });
  return Math.floor(n / 7) + 1;
}
const totalShiftWeeks = () => (S.shifts || []).reduce((t, s) => t + s.days, 0) / 7;
const programEnd = () => addDays(S.start, (12 + totalShiftWeeks()) * 7 - 1);
function progWeek(d) { return Math.min(12, Math.max(1, weekOf(d))); }
function rotation(w) { if (S.split === 'focus') return ['FL', 'FB', 'FC']; return w <= 8 ? (w % 2 ? ['A', 'B', 'A'] : ['B', 'A', 'B']) : (w % 2 ? ['U', 'L', 'U'] : ['L', 'U', 'L']); }
function cardioFor(w) { return w <= 2 ? [15, '3–4%'] : w <= 4 ? [20, '4–5%'] : w <= 8 ? [25, '5–7%'] : [30, '6–8%']; }
function parseSets(s) {
  const m = s.match(/^(\d+)\s*×\s*(.+)$/);
  const nums = m[2].match(/\d+/g) || [];
  return { n: +m[1], reps: m[2], top: +nums[nums.length - 1], time: /ث/.test(m[2]) };
}
function planFor(type, w, d) {
  const vary = d && d >= VARIANT_FROM && w >= 3 && w % 2 === 0;
  let items;
  if (type === 'U' || type === 'L') items = (type === 'U' ? UPPER : LOWER).map(([k, s]) => ({ k, s }));
  else if (FOCUS[type]) items = FOCUS[type].map(([k, s]) => ({ k, s }));
  else {
    const keys = WORKOUTS[type].slice();
    if (w >= 5) keys.push(type === 'A' ? 'triceps' : 'curl');
    items = keys.map(k => ({ k, s: EX[k].sets }));
  }
  return items.map(({ k, s }) => {
    const p = parseSets(s);
    if (w <= 2 && type !== 'U' && type !== 'L') p.n = Math.min(2, p.n);
    const kv = vary && VARIANT[k] ? VARIANT[k] : k;
    return Object.assign({ k: kv, orig: kv, s: p.n + ' × ' + p.reps, bw: BODYWEIGHT.includes(kv) }, p);
  });
}
// today's plan with any swaps applied (the swapped exercise keeps the same sets and reps)
function sessionPlan(d, type) {
  const l = S.logs[d] || {}, sw = l.swap || {};
  const plan = planFor(type || l.w || currentType(d) || 'A', progWeek(d), d).map(it => sw[it.k] ? Object.assign({}, it, { k: sw[it.k], bw: BODYWEIGHT.includes(sw[it.k]) }) : it);
  // exercises you added yourself today
  (l.extra || []).forEach(x => {
    const p = parseSets(x.n + ' × ' + x.reps);
    plan.push(Object.assign({ k: x.k, orig: x.k, s: x.n + ' × ' + x.reps, bw: BODYWEIGHT.includes(x.k), extra: true }, p));
  });
  return plan;
}
function hasDone(d) { const l = S.logs[d]; return !!(l && l.ex && Object.values(l.ex).some(a => a.some(x => x.d))); }
function scheduled(d) {
  const w = progWeek(d), rot = rotation(w), wd = parseD(d).getDay();
  if (wd === 6) return { type: rot[0] };
  if (wd === 1) return { type: rot[1] };
  if (wd === 3) return { type: rot[2] };
  // a red-neck walking day also counts, so it isn't offered again as a makeup
  if (weekOf(d) >= 1 && wd === 0 && !isWorkout(addDays(d, -1))) return { type: rot[0], note: 'تعويض السبت' };
  if (weekOf(d) >= 1 && wd === 2 && !isWorkout(addDays(d, -1))) return { type: rot[1], note: 'تعويض الاتنين' };
  return null;
}
function currentType(d) { const l = S.logs[d]; if (l && l.w) return l.w; const s = scheduled(d); return s ? s.type : null; }
function getLog(d) { if (!S.logs[d]) S.logs[d] = { ex: {} }; if (!S.logs[d].ex) S.logs[d].ex = {}; return S.logs[d]; }
function setsFor(log, it) { const a = log.ex[it.k] || (log.ex[it.k] = []); while (a.length < it.n) a.push({ d: 0, kg: '', r: '' }); return a; }
function lastFor(k, before) {
  const ds = Object.keys(S.logs).filter(d => d < before).sort().reverse();
  for (const d of ds) { const a = S.logs[d].ex && S.logs[d].ex[k]; if (a && a.some(x => x.d)) return a.filter(x => x.d); }
  return null;
}
function lastKg(k, before) {
  const last = lastFor(k, before);
  const kgs = last ? last.map(x => num(x.kg)).filter(x => x != null) : [];
  return kgs.length ? Math.max(...kgs) : null;
}
function lastMap() {   // the last time you did each exercise: {k: {d, kg, reps}}
  const key = saveN + ':' + today();
  if (lastMap.k === key) return lastMap.v;
  const m = {};
  Object.keys(S.logs).sort().reverse().forEach(d => {
    const ex = (S.logs[d] || {}).ex || {};
    Object.keys(ex).forEach(k => {
      if (m[k]) return;
      const a = (ex[k] || []).filter(x => x.d); if (!a.length) return;
      const kgs = a.map(x => num(x.kg)).filter(x => x != null);
      m[k] = { d, kg: kgs.length ? Math.max(...kgs) : null, reps: a.map(x => x.r || '—').join(' / ') };
    });
  });
  lastMap.k = key; lastMap.v = m; return m;
}
const lastPill = k => { const l = lastMap()[k]; return l ? `<i class="lastkg">${ic('undo')}<b class="ltr">${l.kg != null ? fmt(l.kg) + ' kg' : esc(l.reps)}</b>${nice(l.d)}</i>` : ''; };
const lastLine = k => { const l = lastMap()[k]; return l ? `<div class="hint lastline">${ic('undo')}<span>${L2('آخر مرة', 'Last time')} • ${nice(l.d)}<b class="ltr">${l.kg != null ? fmt(l.kg) + ' kg × ' : ''}${esc(l.reps)}</b></span></div>` : ''; };
function hintFor(it, d) {
  const last = lastFor(it.k, d);
  if (!last) return it.bw ? '' : `<div class="hint">${ic('info')}<span>${L2(`أول مرة؟ اختار وزن تخلّص بيه ${nr(it.reps)} ولسه تقدر تعمل 2–3 عدات كمان.`, `First time? Pick a weight you can do for ${nr(it.reps)} with 2–3 reps still in the tank.`)}</span></div>`;
  const kg = lastKg(it.k, d);
  const allTop = last.length >= it.n && last.every(x => (num(x.r) || 0) >= it.top);
  if (!it.bw && !it.time && allTop && kg != null) {   // ACSM 2009: add 2-10% once you can do the top of the range on every set
    const nk = Math.max(kg + 2.5, Math.ceil(kg * 1.025 / 2.5) * 2.5);
    return `<div class="hint up">${ic('up')}<span>${L2(`آخر مرة <b class="ltr">${fmt(kg)} kg</b> وكسّرتها في كل المجموعات! جرّب <b class="ltr">${fmt(nk)} kg</b> النهارده (زوّد 2–10%).`, `Last time <b class="ltr">${fmt(kg)} kg</b> on every set! Try <b class="ltr">${fmt(nk)} kg</b> today (add 2–10%).`)}</span></div>`;
  }
  return `<div class="hint">${ic('undo')}<span>آخر مرة: ${kg != null ? `<span class="ltr">${fmt(kg)} kg</span> • ` : ''}<span class="ltr">${last.map(x => esc(x.r || '—')).join(' / ')}</span></span></div>`;
}

// ------------------------------------------------------------------ PHOTOS (IndexedDB; S.photos only keeps {id, date})
let dbp = null;
function pdb() {
  return dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('gymPhotos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
}
function ptx(mode, fn) {
  return pdb().then(db => new Promise((res, rej) => {
    const t = db.transaction('p', mode), q = fn(t.objectStore('p'));
    t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error);
  }));
}
const pput = o => ptx('readwrite', s => s.put(o));
const pget = id => ptx('readonly', s => s.get(id));
const pdel = id => ptx('readwrite', s => s.delete(id));
const pall = () => ptx('readonly', s => s.getAll());
function shrink(file) {   // max 1080px JPEG, ~200 KB
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const k = Math.min(1, 1080 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.82));
    };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); };
    im.src = u;
  });
}
function addPhoto(file) {
  return shrink(file).then(data => {
    const id = Date.now().toString(36), d = today();
    return pput({ id, d, data }).then(() => { S.photos = (S.photos || []).concat([{ id, d }]); save(); });
  });
}
function fillPhotos() { $$('img[data-pid]').forEach(el => pget(el.dataset.pid).then(p => { if (p) el.src = p.data; }).catch(() => {})); }
const photoBtn = (id, cls, label) => `<label class="btn ${cls}">${ic('camera')}${label}<input type="file" id="${id}" accept="image/*" hidden></label>`;
function bindPhotoInput(id, after) {
  const inp = $('#' + id); if (!inp) return;
  inp.addEventListener('change', () => { const f = inp.files[0]; if (f) addPhoto(f).then(after).catch(() => toast('مقدرتش أحفظ الصورة')); });
}
function viewPhoto(id) {
  pget(id).then(p => {
    if (!p) return;
    sheet(`<img class="viewimg" src="${p.data}" alt=""><div class="sheet-row"><b>${nice(p.d)}</b>
      <button class="btn ghost sm danger" id="pdel">${ic('trash')}مسح</button></div>`, (m, close) => {
      m.querySelector('#pdel').addEventListener('click', async () => {
        if (!(await ask('تمسح الصورة دي؟ مش هتقدر ترجّعها.', { yes: 'امسح', danger: true }))) return;
        pdel(id).then(() => { S.photos = (S.photos || []).filter(x => x.id !== id); save(); close(); render(true); });
      });
    });
  });
}

// ------------------------------------------------------------------ GAME (XP, levels, ranks, trophies)
// XP is recalculated from your real data, so undoing a set also removes its XP.
const XP = { set: 10, step: 20, full: 100, smart: 60, walk: 30, weight: 10, meas: 50, report: 30, pr: 25, photo: 20, protein: 20, water: 10 };
const RANKS = [[1, 'E', 'مبتدئ', '#5a6288', '#eef0ff'], [5, 'D', 'متدرب', '#35d49a', '#04130c'], [10, 'C', 'ثابت', '#4fb3ff', '#03101d'],
  [15, 'B', 'قوي', '#9d7bff', '#0b0722'], [20, 'A', 'وحش', '#ffb43d', '#1d1200'], [27, 'S', 'أسطورة', '#ff4d6d', '#1f0509'],
  [35, 'SS', 'خارق', '#d84dff', '#1a0420'], [45, 'SSS', 'ملك', '#ffd43a', '#1d1400']];
const TROPHIES = [
  ['first', '🥇', 'أول خطوة', 'أول تمرين', s => s.workouts >= 1],
  ['full1', '✅', 'تمرين كامل', 'من الإحماء للتبريد', s => s.full >= 1],
  ['week1', '🔥', 'أسبوع كامل', '3 تمارين في أسبوع', s => s.fullWeeks >= 1],
  ['pr1', '⬆️', 'أول رقم قياسي', 'زوّد الوزن مرة', s => s.prs >= 1],
  ['meas', '📏', 'بالمقاس', 'سجّل مقاساتك', s => s.meas >= 1],
  ['photo1', '📸', 'قبل وبعد', 'أول صورة تقدّم', s => s.photos >= 1],
  ['protein7', '🍗', 'بروتين كامل', 'هدف البروتين 7 أيام', s => s.proteinDays >= 7],
  ['smart', '🛡️', 'قرار ذكي', 'ريّحت رقبتك', s => s.smart >= 1],
  ['weigh7', '⚖️', 'منضبط', 'وزن 7 أيام ورا بعض', s => s.wBest >= 7],
  ['walk10', '🚶', 'المشّاء', '10 أيام مشي', s => s.walks >= 10],
  ['w10', '💪', '10 تمارين', 'خلّص 10 تمارين', s => s.workouts >= 10],
  ['kg2', '📉', 'أول 2 كيلو', 'نزلت 2 كيلو', s => s.lost >= 2],
  ['report4', '📩', 'ملتزم', '4 رسايل متابعة', s => s.reports >= 4],
  ['streak4', '🗓️', 'شهر حديد', '4 أسابيع ورا بعض', s => s.bestStreak >= 4],
  ['pr10', '🏋️', '10 أرقام قياسية', 'زوّد الوزن 10 مرات', s => s.prs >= 10],
  ['kg5', '🔻', '5 كيلو', 'نزلت 5 كيلو', s => s.lost >= 5],
  ['rankA', '🅰️', 'رتبة A', 'مستوى 20', s => s.level >= 20],
  ['w25', '🦾', '25 تمرين', 'خلّص 25 تمرين', s => s.workouts >= 25],
  ['goal', '🎯', 'الهدف', 'نزلت 8 كيلو', s => s.lost >= 8],
  ['rankS', '⭐', 'رتبة S', 'مستوى 27', s => s.level >= 27],
  ['all12', '👑', 'الأسطورة', '12 أسبوع كاملين', s => s.fullWeeks >= 12],
  ['neck10', '🛡️', 'رقبة قوية', 'روتين الرقبة 10 مرات', s => s.neckDays >= 10],
  ['perfect7', '⭐', '7 أيام مثالية', 'في أي برنامج', s => s.perfectAll >= 7],
  ['r1', '🌱', 'بدأ الرحلة', 'أول يوم في الـ 66', s => s.prog.reset66.kept >= 1],
  ['r7', '🔥', 'أسبوع حديد', '7 أيام في الـ 66', s => s.prog.reset66.kept >= 7],
  ['r21', '🧱', 'العادة بتتبني', '21 يوم في الـ 66', s => s.prog.reset66.kept >= 21],
  ['r33', '⚔️', 'نص الطريق', '33 يوم في الـ 66', s => s.prog.reset66.kept >= 33],
  ['r50', '🌊', 'مبيوقفش', '50 يوم في الـ 66', s => s.prog.reset66.kept >= 50],
  ['all66', '🦅', 'اتولد من جديد', 'خلّصت الـ 66 يوم', () => !!(progState('reset66') || {}).done],
  ['p_posture30', '🦒', 'رقبة حديد', 'خلّصت برنامج الرقبة', () => !!(progState('posture30') || {}).done],
  ['p_walk30', '🚶', 'المشّاء الحقيقي', 'خلّصت تحدي المشي', () => !!(progState('walk30') || {}).done],
  ['p_sleep21', '🌙', 'سيد النوم', 'خلّصت نوم أحسن', () => !!(progState('sleep21') || {}).done],
  ['p_fuel14', '🍗', 'وقوده نضيف', 'خلّصت وقود نضيف', () => !!(progState('fuel14') || {}).done],
  ['boss1', '⚔️', 'أول زعيم', 'هزمت زعيم الأسبوع', s => s.bosses >= 1],
  ['boss4', '👑', 'صياد الزعماء', 'هزمت 4 زعماء', s => s.bosses >= 4],
  ['boss12', '🐉', 'محدش يقدر عليه', 'هزمت 12 زعيم', s => s.bosses >= 12],
  ['shield1', '🛡️', 'الدرع حماك', 'درع حمى يوم فاتك', s => s.shieldsUsed >= 1],
];
const TROPHY_IC = { first: 'dumbbell', full1: 'check', week1: 'flame', pr1: 'up', meas: 'ruler', photo1: 'camera', protein7: 'food', smart: 'shield', weigh7: 'scale',
  walk10: 'walk', w10: 'dumbbell', kg2: 'down', report4: 'msg', streak4: 'cal', pr10: 'up', kg5: 'down', rankA: 'layers', w25: 'dumbbell', goal: 'target', rankS: 'layers',
  all12: 'trophy', neck10: 'shield', perfect7: 'bolt', r1: 'flame', r7: 'flame', r21: 'flame', r33: 'flame', r50: 'flame', all66: 'trophy', p_posture30: 'shield',
  p_walk30: 'walk', p_sleep21: 'moon', p_fuel14: 'food', boss1: 'target', boss4: 'target', boss12: 'trophy', shield1: 'shield' };
const TROPHY_COL = { dumbbell: '#4aa8ff', check: '#35d49a', flame: '#ff7a3d', up: '#35d49a', ruler: '#b48cff', camera: '#ff6b9a', food: '#ff9f43', shield: '#3ad6ff', scale: '#b48cff',
  walk: '#35d49a', down: '#3ad6ff', msg: '#5aa9ff', cal: '#ffb43d', layers: '#ff4d6d', target: '#ff4d6d', trophy: '#ffc24a', bolt: '#ffd43a', moon: '#8a5cff' };
const needFor = l => 50 + 25 * l;
function levelFrom(xp) { let l = 1, rest = xp; while (l < 50 && rest >= needFor(l)) { rest -= needFor(l); l++; } return { level: l, into: rest, need: needFor(l) }; }
function rankOf(l) { let r = RANKS[0]; RANKS.forEach(x => { if (l >= x[0]) r = x; }); return r; }
function isFull(d) {
  const l = S.logs[d]; if (!l || !l.w || !l.ex) return false;
  return !!(l.warm && l.cardio && l.cool) && sessionPlan(d).every(it => (l.ex[it.k] || []).filter(x => x.d).length >= it.n);
}
const isSmart = d => { const l = S.logs[d]; return !!(l && l.neck === 'r' && l.cardio); };
const isWorkout = d => hasDone(d) || isSmart(d);
const setsDoneOn = d => { const l = S.logs[d]; return l ? Object.values(l.ex || {}).reduce((a, arr) => a + arr.filter(x => x.d).length, 0) : 0; };
const setsPlanned = d => sessionPlan(d).reduce((t, it) => t + it.n, 0);
const realWorkout = d => isSmart(d) || (hasDone(d) && setsDoneOn(d) >= Math.ceil(setsPlanned(d) / 2));   // what programs and the boss count
function dayXP(d) {
  const l = S.logs[d]; if (!l) return 0;
  const sets = Object.values(l.ex || {}).reduce((a, arr) => a + arr.filter(x => x.d).length, 0);
  const extraCardio = l.cardio && l.cardioMin ? Math.max(0, l.cardioMin - cardioFor(progWeek(d))[0]) : 0;   // walked longer than planned
  const wuSets = Object.values(l.wu || {}).reduce((a, n) => a + Math.min(2, +n || 0), 0);
  return sets * XP.set + wuSets * 5 + ['warm', 'cardio', 'cool'].filter(k => l[k]).length * XP.step + (isFull(d) ? XP.full : 0) + (isSmart(d) ? XP.smart : 0)
    + Math.min(60, Math.round(extraCardio * 2 / 3));
}
function stats() { const m = memo(); return m.stats || (m.stats = statsRaw()); }   // computed once per change, not on every call
function statsRaw() {
  let xp = 0, prs = 0, workouts = 0, full = 0, smart = 0;
  const best = {}, wk = {};
  Object.keys(S.logs).sort().forEach(d => {
    const l = S.logs[d];
    xp += dayXP(d);
    if (isWorkout(d)) { workouts++; const w = calWeek(d); if (w >= 1) wk[w] = (wk[w] || 0) + 1; }
    if (isFull(d)) full++;
    if (isSmart(d)) smart++;
    Object.entries(l.ex || {}).forEach(([k, a]) => {
      const kgs = a.filter(x => x.d).map(x => num(x.kg)).filter(x => x != null);
      if (!kgs.length) return;
      const m = Math.max(...kgs);
      if (best[k] != null && m > best[k]) prs++;
      if (best[k] == null || m > best[k]) best[k] = m;
    });
  });
  const actDays = [...new Set((S.acts || []).map(a => a.d))];
  const walks = new Set((S.acts || []).filter(a => a.type === 'walk' && a.min >= 20).map(a => a.d)).size;
  const reports = Object.values(S.weekly).filter(m => m && m.sent).length;
  const wds = Object.keys(S.weights).sort();
  const photos = new Set((S.photos || []).map(p => p.d)).size;
  const foodDays = Object.keys(S.food || {});
  const proteinDays = foodDays.filter(d => foodOf(d).p >= proteinTarget()).length, waterDays = foodDays.filter(d => foodOf(d).w >= waterTarget()).length;
  xp += proteinDays * XP.protein + waterDays * XP.water;
  xp += prs * XP.pr + actDays.reduce((t, d) => t + actXP(d), 0) + wds.length * XP.weight + S.meas.length * XP.meas + reports * XP.report + photos * XP.photo;
  const fullWeeks = Object.keys(wk).filter(w => wk[w] >= 3).length;
  const cw = calWeek(today());
  let streak = 0, w = (wk[cw] || 0) >= 3 ? cw : cw - 1;
  while (w >= 1 && (wk[w] || 0) >= 3) { streak++; w--; }
  let bestStreak = 0, run = 0;
  for (let i = 1; i <= 12 + totalShiftWeeks(); i++) { run = (wk[i] || 0) >= 3 ? run + 1 : 0; bestStreak = Math.max(bestStreak, run); }
  let wBest = 0, wRun = 0, pd = null;
  wds.forEach(d => { wRun = pd && diffDays(d, pd) === 1 ? wRun + 1 : 1; wBest = Math.max(wBest, wRun); pd = d; });
  const g = gameStats(); xp += g.gxp;
  const lv = levelFrom(xp);
  const latest = wds.length ? S.weights[wds[wds.length - 1]] : null, sw = startWeight();
  return Object.assign(g, { xp, prs, workouts, full, smart, walks, reports, fullWeeks, photos, proteinDays, streak, bestStreak, wBest, latest,
    meas: S.meas.length, lost: latest != null && sw != null ? sw - latest : 0, rank: rankOf(lv.level) }, lv);
}
const rankBadge = (r, cls = '') => `<div class="rank ${cls}" style="--c1:${r[3]};--c2:${r[4]}"><span style="font-size:${[1, 1, .68, .5][r[1].length]}em">${r[1]}</span></div>`;
const rankIx = r => Math.max(0, RANKS.findIndex(x => x[1] === r[1]));
// your hero: one painted form per rank (0 = E hooded beginner ... 7 = SSS golden final form)
function heroArt(lv, c, wear) {   // wear = show the outfit you picked (home + hero card); the rank gallery and rank-up show the rank form
  const k = Math.max(0, Math.min(lv, 7)), o = wear ? curOutfit() : null;
  return `<span class="hart h${k} ${o != null ? 'h-out' : ''}" style="--rc:${c}"><img src="${o != null ? `img/outfit/${o}.webp` : `img/hero/${k}.webp`}" alt="" decoding="async"><i class="ha-aura"></i><i class="ha-shine"></i>${k >= 5 ? '<i class="ha-zap"></i>' : ''}</span>`;
}
// outfits: painted in img/outfit/N.webp, each opens with an achievement (trophy ids)
const OUTFITS = [
  { ar: 'مقاتل الجيم', en: 'Gym Fighter', c: '#4fb3ff', req: ['w10'], need: ['خلّص 10 تمارين', 'Finish 10 workouts'] },
  { ar: 'عدّاء الليل', en: 'Night Runner', c: '#35d49a', req: ['walk10'], need: ['10 أيام مشي', '10 walking days'] },
  { ar: 'الحارس الحديدي', en: 'Iron Guardian', c: '#7cc4ff', req: ['boss4'], need: ['اهزم 4 زعماء', 'Beat 4 bosses'] },
  { ar: 'عباءة الظل', en: 'Shadow Cape', c: '#a46bff', req: ['streak4'], need: ['4 أسابيع ورا بعض', '4 weeks in a row'] },
  { ar: 'الحكيم', en: 'Calm Sage', c: '#3ad6ff', req: ['p_posture30', 'p_walk30', 'p_sleep21', 'p_fuel14', 'all66'], need: ['خلّص أي برنامج', 'Finish any program'] },
  { ar: 'الإمبراطور الذهبي', en: 'Golden Emperor', c: '#ffc24a', req: ['rankS'], need: ['وصّل رتبة S', 'Reach rank S'] },
];
const outfitOpen = i => OUTFITS[i].req.some(id => S.trophies && S.trophies[id]);
const curOutfit = () => S.outfit != null && OUTFITS[S.outfit] && outfitOpen(S.outfit) ? S.outfit : null;

function playerBar(s) {
  const best = Math.max(s.streak, ...PROGRAMS.filter(p => isActive(p.id)).map(p => s.prog[p.id].streak));
  return `<button class="player" data-go="trophies">${rankBadge(s.rank)}<div class="pinfo">
    <div class="lvl"><b>LV ${s.level}</b><span class="rn">«${playerTitle()}»</span>${best ? `<span class="streak">${ic('flame')}${best}</span>` : ''}</div>
    <div class="xpbar"><i data-k="xp" data-w="${Math.round(s.into / s.need * 100)}" style="width:0"></i></div>
    <div class="xpt"><span class="ltr">${s.into} / ${s.need} XP</span> للمستوى الجاي</div></div></button>`;
}
const QUEUE = [];
function award() {
  const s = stats();
  if (S.exSeenV !== 2) { S.exSeen = null; S.exSeenV = 2; }   // rank formula changed: take today's ranks without fanfare
  if (!S.exSeen) { S.exSeen = {}; Object.keys(EX).forEach(k => { const r = exRank(k); if (r) S.exSeen[k] = r.i; }); }   // first time: today's ranks, no fanfare
  else { let n = 0; Object.keys((S.logs[today()] || {}).ex || {}).forEach(k => { const r = exRank(k); if (r && r.i > (S.exSeen[k] || 0)) { S.exSeen[k] = r.i; rankBanner(k, r, n++ * 3200); } }); }
  if (!S.trophies || S.seenLevel == null) {
    S.trophies = S.trophies || {};
    TROPHIES.forEach(t => { if (t[4](s) && !S.trophies[t[0]]) S.trophies[t[0]] = today(); });
    S.seenLevel = s.level; S.lastXP = s.xp; save(); return;
  }
  if (s.xp > (S.lastXP || 0)) xpPop(s.xp - (S.lastXP || 0));
  S.lastXP = s.xp;
  if (s.level > S.seenLevel) {
    const r = rankOf(s.level), old = rankOf(S.seenLevel);
    QUEUE.push(r[1] !== old[1] ? { badge: r, t: L2('رتبة جديدة!', 'NEW RANK'), sub: `${L2('رتبة', 'Rank')} ${r[1]} • ${r[2]} • ${L2('بطلك اتطوّر!', 'your hero evolved!')}` } : { lv: 1, from: S.seenLevel, to: s.level, t: '<span class="ltr">LEVEL UP</span>', sub: L2('بقيت أقوى • مستوى ', 'You got stronger • Level ') + s.level });
    const opened = Object.keys(EX).filter(k => UNLOCK[lvOf(k)] > S.seenLevel && UNLOCK[lvOf(k)] <= s.level && !PLAN_EX.has(k));
    if (opened.length) QUEUE.push({ ico: 'unlock', t: L2('تمارين جديدة اتفتحت!', 'New exercises unlocked!'), sub: `<span class="ltr" style="white-space:normal;display:inline-block">${opened.slice(0, 4).map(k => EX[k].name).join(' • ')}${opened.length > 4 ? ' +' + (opened.length - 4) : ''}</span>` });
    S.seenLevel = s.level;
  }
  PROGRAMS.forEach(p => {   // finished programs + "day counted" celebrations
    const st = progState(p.id); if (!isActive(p.id)) return;
    if (diffDays(today(), st.start) + 1 > p.days) { st.done = addDays(st.start, p.days - 1); MEMO.key = ''; return; }   // finished: recompute
    const ds = dayStatus(p, today()), day = diffDays(today(), st.start) + 1;
    if (keptSt(ds) && st.cele !== today()) { st.cele = today(); QUEUE.push({ ico: p.icon, t: `اليوم ${day} اتحسب`, sub: p.name + ` • فاضل ${p.days - day} يوم` }); }
    if (ds === 'perfect' && st.celeP !== today() && p.quests.length > 1) { st.celeP = today(); QUEUE.push({ ico: 'bolt', t: 'يوم مثالي!', sub: p.name + ' • كل المهام' }); }
  });
  const bw = calWeek(today()), boss = bossOf(bw);   // boss beaten this week
  S.bossSeen = S.bossSeen || {};
  if (boss.won && !S.bossSeen[bw]) { S.bossSeen[bw] = today(); QUEUE.push({ art: bossIx(boss), ico: 'target', t: 'هزمت الزعيم!', sub: `${boss.name} • <span class="ltr">+${BOSS_XP} XP</span> • درع جديد أول الأسبوع الجاي` }); }
  const used = Object.keys(shields().used).filter(x => !(S.shieldSeen || {})[x]);   // a shield saved a day
  if (used.length) { S.shieldSeen = S.shieldSeen || {}; used.forEach(x => { S.shieldSeen[x] = 1; }); const last = used.sort().pop();
    QUEUE.push({ ico: 'shield', t: 'الدرع حماك!', sub: `يوم ${nice(last)} فاتك، بس الستريك مكمّل. معاك ${shields().bal} ${shields().bal === 1 ? 'درع' : 'دروع'}` }); }
  const s2 = stats();
  TROPHIES.forEach(t => { if (!S.trophies[t[0]] && t[4](s2)) { S.trophies[t[0]] = today(); QUEUE.push({ ico: TROPHY_IC[t[0]] || 'trophy', t: t[2], sub: 'كأس جديد • ' + t[3] }); } });
  if (!S.outfitSeen) { S.outfitSeen = {}; OUTFITS.forEach((o, k) => { if (outfitOpen(k)) S.outfitSeen[k] = 1; }); }   // first time: no fanfare
  else OUTFITS.forEach((o, k) => { if (outfitOpen(k) && !S.outfitSeen[k]) { S.outfitSeen[k] = 1; QUEUE.push({ outfit: k, t: L2('زي جديد اتفتح!', 'New outfit unlocked!'), sub: `${L2(o.ar, o.en)} • ${L2('البسه من الرحلة ← الأزياء', 'wear it from Journey → Outfits')}` }); } });
  save(); showQueue();
}
let QHOLD = 0;   // the finish screen's grade lands first, then level-ups and trophies
function showQueue() {
  const wait = QHOLD - Date.now(); if (wait > 0 && QUEUE.length) { clearTimeout(showQueue.t); showQueue.t = setTimeout(showQueue, wait); return; }
  if (!QUEUE.length || $('.modal')) return;
  const items = QUEUE.splice(0), q = items[0], m = document.createElement('div');
  const big = items.some(x => x.lv || x.badge || x.art != null || x.outfit != null);
  m.className = 'modal' + (big ? ' scene' : '');
  const fx = `<i class="pillar"></i>${RUNES}`;
  const top = q.outfit != null ? `<div class="lvup heroup" style="--rc:${OUTFITS[q.outfit].c}">${fx}<span class="hu-hero"><span class="hart" style="--rc:${OUTFITS[q.outfit].c}"><img src="img/outfit/${q.outfit}.webp" alt=""><i class="ha-aura"></i><i class="ha-shine"></i></span></span></div>`
    : q.art != null ? `<div class="lvup bossdown" style="--rc:${BOSS_C[q.art]}">${fx}<span class="bd-art"><img src="img/boss/${q.art}.webp" alt=""><i class="bd-slash"></i></span></div>`
    : q.badge ? `<div class="lvup heroup" style="--rc:${q.badge[3]}">${fx}<span class="hu-hero">${heroArt(rankIx(q.badge), q.badge[3])}</span><span class="hu-badge">${rankBadge(q.badge, 'sm')}</span></div>` : q.lv ? `<div class="lvup">${fx}<div class="lvnum ltr"><small>LV</small><b>${q.from != null ? q.from : q.to}</b></div></div>` : q.ico ? `<div class="memo hi">${ic(q.ico)}</div>` : `<div class="memo">${q.e || ''}</div>`;
  const body = items.length === 1 ? `<div class="mtt">${q.t}</div><div class="mss">${q.sub}</div>`
    : `<div class="mtt">${items.length} حاجات جديدة</div><div class="mlist">${items.map(x => `<div class="mli">${x.ico ? ic(x.ico) : ic('up')}<span><b>${x.t}</b><small>${x.sub}</small></span></div>`).join('')}</div>`;
  m.innerHTML = `${big ? bolts(3) : ''}<div class="mbox ${big ? 'big' : ''}">${top}${body}<button class="btn">تمام</button></div>`;
  m.querySelector('button').addEventListener('click', () => { m.remove(); showQueue(); });
  document.body.appendChild(m);
  if (big) {
    aura(90, q.badge && q.badge[3]); sound(items.some(x => x.badge) ? 'rank' : 'level'); buzz([30, 60, 30, 60, 80]);
    const nb = m.querySelector('.lvnum b');
    if (nb && q.from != null && q.to > q.from) {   // the old level ticks up to the new one
      let v = q.from; const step = () => { v++; nb.textContent = v; bump(nb, 1.35); if (v < q.to) setTimeout(step, 260); };
      setTimeout(step, RM.matches ? 0 : 450);
    }
  } else sound('coin');
}
// a rune circle for the level-up scene (three rings that turn at different speeds)
const RUNES = (() => {
  const P = (r, n, rot = 0) => Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2 + rot; return (Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r).toFixed(1); }).join(' ');
  const ticks = Array.from({ length: 36 }, (_, k) => { const a = k / 36 * Math.PI * 2, r1 = 112, r2 = k % 3 ? 116 : 121; return `<line x1="${(Math.cos(a) * r1).toFixed(1)}" y1="${(Math.sin(a) * r1).toFixed(1)}" x2="${(Math.cos(a) * r2).toFixed(1)}" y2="${(Math.sin(a) * r2).toFixed(1)}"/>`; }).join('');
  const gems = Array.from({ length: 6 }, (_, k) => { const a = k / 6 * Math.PI * 2, x = Math.cos(a) * 96, y = Math.sin(a) * 96; return `<rect x="${(x - 4).toFixed(1)}" y="${(y - 4).toFixed(1)}" width="8" height="8" transform="rotate(45 ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join('');
  return `<svg class="runes" viewBox="-130 -130 260 260" aria-hidden="true"><g class="r1" fill="none" stroke="currentColor"><circle r="126" stroke-width="1.2" stroke-dasharray="2 6"/><circle r="110" stroke-width="1" opacity=".55"/><g stroke-width="1.6">${ticks}</g></g>
    <g class="r2"><circle r="96" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="46 10 6 10" opacity=".85"/><g fill="currentColor">${gems}</g></g>
    <g class="r3" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".5"><polygon points="${P(82, 6, Math.PI / 6)}"/><polygon points="${P(82, 6)}"/><circle r="64" stroke-dasharray="1 5"/></g></svg>`;
})();
function bolts(n = 3) {   // jagged lightning strokes for the big moments
  const P = () => { let x = 50 + (Math.random() - .5) * 80, y = -4, d = `M${x.toFixed(1)} ${y}`; while (y < 40) { y += 4 + Math.random() * 6; x += (Math.random() - .5) * 14; d += ` L${x.toFixed(1)} ${y.toFixed(1)}`; } return d; };
  return `<svg class="bolts" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${Array.from({ length: n }, (_, k) => { const d = P(); return `<g style="--d:${(k * .6 + Math.random() * .3).toFixed(2)}s"><path d="${d}" class="bg"/><path d="${d}" class="fg"/></g>`; }).join('')}</svg>`;
}
const BOLT1 = (() => { let x = 62, y = 0, d = 'M62 0'; [9, 7, 11, 8, 10, 9, 12].forEach((dy, k) => { y += dy; x += [-9, 6, -7, 8, -5, 7, -6][k]; d += ` L${x} ${y}`; }); return `<svg class="st-bolt" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" class="bg"/><path d="${d}" class="fg"/></svg>`; })();
function aura(n = 80, col) {   // glowing motes rising up the screen
  if (RM.matches) return;
  try {
    const c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    c.className = 'fx'; c.width = W * dpr; c.height = H * dpr; document.body.appendChild(c);
    const x = c.getContext('2d'); x.scale(dpr, dpr);
    const cols = col ? [col, '#ffffff', '#bfe3ff'] : ['#5aa9ff', '#3ad6ff', '#ffffff', '#8a5cff'];
    const ps = Array.from({ length: n }, () => ({ x: W / 2 + (Math.random() - .5) * W, y: H * .5 + Math.random() * H * .6, vy: -(.7 + Math.random() * 2.4), vx: (Math.random() - .5) * .5, s: .8 + Math.random() * 2.2, c: cols[Math.random() * cols.length | 0], d: Math.random() * 700 }));
    const t0 = performance.now(), T = 2800;
    const f = t => {
      const e = t - t0; x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
      ps.forEach(p => {
        if (e < p.d) return; p.x += p.vx; p.y += p.vy;
        const a = Math.max(0, 1 - (e - p.d) / (T - p.d)); x.fillStyle = p.c;
        x.globalAlpha = a; x.beginPath(); x.arc(p.x, p.y, p.s, 0, 7); x.fill();
        x.globalAlpha = a * .22; x.beginPath(); x.arc(p.x, p.y, p.s * 3.2, 0, 7); x.fill();
      });
      if (e < T) requestAnimationFrame(f); else c.remove();
    };
    requestAnimationFrame(f);
  } catch (e) { /* no canvas */ }
}
function buzz(p = 12) { try { if (navigator.vibrate && !RM.matches) navigator.vibrate(p); } catch (e) { } }
let lastTap = null;
addEventListener('pointerdown', e => { lastTap = { x: e.clientX, y: e.clientY, t: Date.now() }; }, true);
function sparkle(x, y, n = 12, gold) {   // a small burst of bits + a ring, where something good happened
  if (RM.matches) return;
  const cols = gold ? ['#ffc24a', '#ffe08a', '#fff4d0'] : ['#7cc4ff', '#3ad6ff', '#eaf2ff', '#8a5cff'];
  const ring = document.createElement('i'); ring.className = 'fxring' + (gold ? ' gold' : ''); ring.style.left = x + 'px'; ring.style.top = y + 'px'; document.body.appendChild(ring);
  ring.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.5)', opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => ring.remove();
  for (let k = 0; k < n; k++) {
    const p = document.createElement('i'); p.className = 'spk'; p.style.background = cols[k % cols.length];
    p.style.left = x + 'px'; p.style.top = y + 'px'; document.body.appendChild(p);
    const a = (k / n) * Math.PI * 2 + Math.random() * .5, d = 30 + Math.random() * 40;
    p.animate([{ transform: 'translate(-50%,-50%) rotate(0) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) rotate(${Math.random() * 360}deg) scale(0)`, opacity: 1 }],
      { duration: 560 + Math.random() * 260, easing: 'cubic-bezier(.15,.85,.3,1)' }).onfinish = () => p.remove();
  }
}
function bump(el, k = 1.25) { if (el && !RM.matches) el.animate([{ transform: 'scale(1)' }, { transform: `scale(${k})` }, { transform: 'scale(1)' }], { duration: 460, easing: 'cubic-bezier(.34,1.45,.64,1)' }); }
function xpPop(n) {
  sound('coin');
  const tgt = $('.stage .rank') || $('.player .rank'), tr = tgt && tgt.getBoundingClientRect(), seen = tr && tr.width && tr.bottom > 0;
  const fresh = lastTap && Date.now() - lastTap.t < 4000;
  const x0 = fresh ? lastTap.x : innerWidth / 2, y0 = fresh ? lastTap.y : innerHeight * .45;
  const x1 = seen ? tr.left + tr.width / 2 : innerWidth / 2, y1 = seen ? tr.top + tr.height / 2 : -30;
  const el = document.createElement('div'); el.className = 'xpfly'; el.innerHTML = `${ic('bolt')}<span class="ltr">+${n} XP</span>`; document.body.appendChild(el);
  if (RM.matches) { el.style.transform = `translate(${innerWidth / 2 - el.offsetWidth / 2}px, 70px)`; setTimeout(() => el.remove(), 1400); return; }
  sparkle(x0, y0, 12);
  const w = el.offsetWidth / 2, h = el.offsetHeight / 2;
  el.animate([
    { transform: `translate(${x0 - w}px,${y0 - h}px) scale(.3)`, opacity: 0 },
    { transform: `translate(${x0 - w}px,${y0 - h - 64}px) scale(1.12)`, opacity: 1, offset: .28 },
    { transform: `translate(${x0 - w}px,${y0 - h - 70}px) scale(1)`, opacity: 1, offset: .5 },
    { transform: `translate(${x1 - w}px,${y1 - h}px) scale(.3)`, opacity: .7 }], { duration: 1150, easing: 'cubic-bezier(.55,0,.25,1)' })
    .onfinish = () => { el.remove(); if (seen) { bump(tgt, 1.3); sparkle(x1, y1, 8, true); } };
}

// ------------------------------------------------------------------ bottom sheet
function sheet(html, onMount) {
  const m = document.createElement('div');
  m.className = 'sheet-bg';
  m.innerHTML = `<div class="sheet" role="dialog"><div class="grab"></div>${html}</div>`;
  document.body.appendChild(m);
  requestAnimationFrame(() => m.classList.add('open'));
  const close = () => { m.classList.remove('open'); setTimeout(() => m.remove(), 220); };
  const sh = m.querySelector('.sheet'); let y0 = null, dy = 0, t0 = 0;   // swipe down to close (like other iPhone apps)
  sh.addEventListener('touchstart', e => { y0 = sh.scrollTop > 0 ? null : e.touches[0].clientY; dy = 0; t0 = Date.now(); }, { passive: true });
  sh.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); sh.style.transition = 'none'; sh.style.transform = dy ? `translateY(${dy}px)` : ''; }, { passive: true });
  sh.addEventListener('touchend', () => {
    if (y0 == null) return; y0 = null; sh.style.transition = '';
    if (dy > 110 || (dy > 40 && Date.now() - t0 < 250)) { sh.style.transform = 'translateY(110%)'; m.click(); } else sh.style.transform = '';
  });
  m.addEventListener('click', e => { if (e.target === m) close(); });
  m.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', close));
  if (onMount) onMount(m, close);
  return close;
}

// ------------------------------------------------------------------ routing (each screen remembers where you scrolled)
const NAV = { today: ['nToday', 'النهارده'], progress: ['nProg', 'تقدّمي'], trophies: ['nJour', 'الرحلة'], me: ['nMe', 'أنا'] };
const TAB_OF = { flow: 'today', workout: 'today', play: 'today', prog: 'trophies', meas: 'progress', log: 'progress', edit: 'me' };
let exiFrom = 'me';
let route = 'today';
const scrollMem = {};
// the content area scrolls, not the page (so the bottom bar can never move on iPhone)
const SC = () => document.getElementById('sc') || document.scrollingElement;
function scrollTop(y) { SC().scrollTop = y; }
$('nav .wrap').insertAdjacentHTML('afterbegin', '<i class="ind" aria-hidden="true"></i>');
document.body.insertAdjacentHTML('afterbegin', '<div class="sky" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M70 0 L62 18 L71 22 L58 44 L66 47 L52 72 M62 18 L48 30 M58 44 L74 58"/></svg></div>');
$$('nav button').forEach(b => {
  const [i, l] = NAV[b.dataset.tab]; b.innerHTML = ic(i) + l + (b.dataset.tab === 'today' ? '<b class="nbadge" hidden></b>' : '');
  b.addEventListener('click', () => { navFx(b); go(b.dataset.tab, { top: route === b.dataset.tab }); });   // tap the open tab again = back to top
});
const RM = matchMedia('(prefers-reduced-motion: reduce)');
// how deep a screen sits: tabs 0, their pages 1, details 2, the workout player 3 (decides which way the screen slides)
function depth(r) { const [n, a] = r.split(':'); return n === 'flow' || n === 'play' || n === 'exi' ? 3 : n === 'prog' || n === 'edit' ? 2 : a != null || TAB_OF[n] ? 1 : 0; }
function tabOf(r) { const n = r.split(':')[0]; return n === 'exi' ? null : TAB_OF[n] || n; }
function motionKind(a, b) {
  if (a === b) return '';
  const ta = tabOf(a), tb = tabOf(b);
  if (ta && tb && ta !== tb) return 'tab';
  const da = depth(a), db = depth(b);
  if (db !== da) return db > da ? 'fwd' : 'back';
  const [na, ia] = a.split(':'), [nb, ib] = b.split(':');
  if (na === 'flow' && nb === 'flow') return +ib > +ia ? 'fwd' : 'back';
  return 'fade';
}
function go(r, opt = {}) {
  if (r.startsWith('exi:') && !route.startsWith('exi:')) exiFrom = route;
  scrollMem[route] = SC().scrollTop;
  $$('.sheet-bg').forEach(m => { m.classList.remove('open'); setTimeout(() => m.remove(), 220); });   // a sheet never outlives its screen
  const kind = motionKind(route, r);
  route = r; stopTimers(); render();
  scrollTop(opt.top || r.startsWith('flow') ? 0 : (scrollMem[r] || 0));
  enterAnim(opt.swipe ? 'swipe' : kind);
}
// the new screen's blocks come in one after another (forward from the reading side, back from the other, tabs rise)
function enterAnim(kind) {
  if (!kind) return;
  const app = $('#app');
  if (kind === 'swipe') {   // after a back swipe: the previous screen slides in from behind, like iPhone
    if (!RM.matches) app.animate([{ transform: `translateX(${(document.documentElement.dir === 'rtl' ? 1 : -1) * 28}%)`, opacity: .5 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
    return;
  }
  if (RM.matches) { app.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 }); return; }
  const sx = document.documentElement.dir === 'rtl' ? -1 : 1;
  const from = kind === 'fwd' ? `translateX(${44 * sx}px)` : kind === 'back' ? `translateX(${-44 * sx}px)` : kind === 'tab' ? 'translateY(28px) scale(.94)' : 'translateY(8px)';
  [...app.children].slice(0, 9).forEach((el, k) => el.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }],
    { duration: kind === 'fade' ? 260 : 520, delay: k * 45, easing: 'cubic-bezier(.22,1.2,.36,1)', fill: 'backwards' }));
}
// the bottom bar's moving highlight
function navFx(b) {   // a small spark burst from the tapped tab icon
  const r = b.querySelector('svg').getBoundingClientRect(); sparkle(r.left + r.width / 2, r.top + r.height / 2, 8); buzz(6);
}
function navBadge() {   // quests left today on the Today tab; a gold ! when the chest is ready
  const nb = $('nav .nbadge'); if (!nb) return;
  try {
    const left = todaysQuests(today()).filter(q => !q.done).length, chest = !left && !(S.chests || {})[today()];
    nb.hidden = !left && !chest; nb.textContent = chest ? '!' : left; nb.classList.toggle('gold', chest);
  } catch (e) { nb.hidden = true; }
}
function moveInd() {
  const ind = $('nav .ind'), on = $('nav button.on');
  if (!ind) return;
  if (!on || !on.offsetWidth) { ind.style.opacity = 0; moveInd.hid = true; return; }
  const x = on.offsetLeft + on.offsetWidth / 2 - ind.offsetWidth / 2;
  if (moveInd.hid !== false) { ind.style.transition = 'none'; ind.style.transform = `translateX(${x}px)`; void ind.offsetWidth; ind.style.transition = 'opacity .15s'; moveInd.hid = false; }
  else {   // the pill dashes to the new tab: it stretches mid-way, then snaps
    const from = moveInd.x;
    if (from != null && Math.abs(from - x) > 2 && !RM.matches && ind.animate)
      ind.animate([{ transform: `translateX(${from}px) scaleX(1)` }, { transform: `translateX(${(from + x) / 2}px) scaleX(1.8)`, offset: .42 }, { transform: `translateX(${x}px) scaleX(.92)`, offset: .8 }, { transform: `translateX(${x}px) scaleX(1)` }], { duration: 440, easing: 'cubic-bezier(.3,.7,.2,1)' });
    ind.style.transform = `translateX(${x}px)`;
  }
  moveInd.x = x;
  ind.style.opacity = 1;
}
addEventListener('resize', () => { moveInd.hid = true; moveInd(); placePills(); });
// while typing, hide the bottom bar (iPhone would push it up over the keyboard)
addEventListener('focusin', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !/checkbox|radio|range|file/.test(e.target.type)) document.body.classList.add('kb'); });
addEventListener('focusout', () => setTimeout(() => { if (!/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) document.body.classList.remove('kb'); }, 50));
// back swipe: drag from the leading edge (right in Arabic, left in English); the page follows your finger
function backTarget() {
  if ($('.sheet-bg, .cfm, .modal, #splash')) return null;
  const [n, a] = route.split(':');
  if (n === 'play') return null;
  if (n === 'flow') return +a > 0 ? 'flow:' + (+a - 1) : null;   // in the workout: one step back
  const b = $('#app .back[data-go]');
  return b ? b.dataset.go : null;
}
let sw = null;
const isRTL = () => document.documentElement.dir === 'rtl';
document.addEventListener('touchstart', e => {
  sw = null;
  if (e.touches.length !== 1) return;
  const t = e.touches[0], fromEdge = isRTL() ? innerWidth - t.clientX : t.clientX;
  if (fromEdge > 30) return;
  const to = backTarget(); if (!to) return;
  sw = { x0: t.clientX, y0: t.clientY, to, dx: 0, lock: null, t0: Date.now(), last: t.clientX, lt: Date.now(), v: 0 };
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (!sw) return;
  const t = e.touches[0], dir = isRTL() ? -1 : 1, dx = (t.clientX - sw.x0) * dir, dy = t.clientY - sw.y0;
  if (sw.lock == null) {
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
    if (!(dx > 0 && Math.abs(dx) > Math.abs(dy) * 1.2)) { sw = null; return; }   // it's a scroll, not a swipe
    sw.lock = true; document.body.classList.add('swiping');
  }
  e.preventDefault();
  const now = Date.now(); sw.v = ((t.clientX - sw.last) * dir) / Math.max(1, now - sw.lt); sw.last = t.clientX; sw.lt = now;
  sw.dx = Math.max(0, dx);
  const app = $('#app'); app.style.transition = 'none'; app.style.transform = `translateX(${sw.dx * dir}px)`;
  document.body.style.setProperty('--swp', (1 - Math.min(1, sw.dx / innerWidth)).toFixed(3));
}, { passive: false });
function endSwipe(cancel) {
  if (!sw || !sw.lock) { sw = null; return; }
  const s = sw, app = $('#app'), W = innerWidth, dir = isRTL() ? -1 : 1; sw = null;
  const done = !cancel && (s.dx > W * .35 || (s.v > .35 && s.dx > 30));
  app.style.transition = `transform ${done ? .22 : .3}s cubic-bezier(.2,.8,.2,1)`;
  app.style.transform = done ? `translateX(${dir * W}px)` : 'translateX(0)';
  if (done) buzz(8);
  setTimeout(() => {
    document.body.classList.remove('swiping'); document.body.style.removeProperty('--swp');
    app.style.transition = ''; app.style.transform = '';
    if (done) go(s.to, { swipe: true });
  }, done ? 220 : 300);
}
document.addEventListener('touchend', () => endSwipe(false), { passive: true });
document.addEventListener('touchcancel', () => endSwipe(true), { passive: true });
// tab pills slide from the old choice to the new one
function placePills(from) {
  $$('#app .seg').forEach(sg => {
    let p = sg.querySelector(':scope > .segpill');
    if (!p) { p = document.createElement('i'); p.className = 'segpill'; sg.prepend(p); sg.classList.add('haspill'); }
    const on = sg.querySelector('button.on');
    if (!on) { p.style.opacity = 0; return; }
    const to = { x: on.offsetLeft, w: on.offsetWidth }, f = from && from[sg.id];
    const put = b => { p.style.width = b.w + 'px'; p.style.transform = `translateX(${b.x}px)`; };
    p.style.transition = 'none'; put(f || to); p.style.opacity = 1;
    if (f && !RM.matches) { void p.offsetWidth; p.style.transition = ''; put(to); }
  });
}
function render(keepScroll) {
  $('#app').classList.remove('enter');   // only moving to another screen animates (go adds it back after drawing)
  const y = SC().scrollTop;
  const [name, arg] = route.split(':');
  const tab = name === 'exi' ? (TAB_OF[exiFrom.split(':')[0]] || exiFrom.split(':')[0]) : (TAB_OF[name] || name);
  $$('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  if (render.tab !== tab) { const nb = $(`nav button[data-tab="${tab}"]`); if (nb && render.tab) { nb.classList.remove('pop'); void nb.offsetWidth; nb.classList.add('pop'); setTimeout(() => nb.classList.remove('pop'), 900); } render.tab = tab; }
  navBadge();
  document.body.classList.toggle('focus', name === 'flow' || name === 'play');
  moveInd();
  keepAwake(name === 'flow' || name === 'play');
  const v = { log: vLog, today: vToday, workout: vWorkout, flow: vFlow, play: vPlay, prog: vProg, progress: vProgress, meas: vMeas, me: vMe, edit: vEdit, exi: vExi, trophies: vJourney }[name] || vToday;
  $('#app').innerHTML = v(arg);
  $$('#app [data-go]').forEach(el => el.addEventListener('click', () => { if (el.dataset.ptab) progTab = el.dataset.ptab; go(el.dataset.go); }));
  const b = BIND[name]; if (b) b(arg);
  if (keepScroll) scrollTop(y);
  placePills();
  animateIn();
  award();
}
const BIND = {};
const mrow = (attrs, icon, title, val = '', iconStyle = '') => `<button class="mrow" ${attrs}><span class="mi" ${iconStyle}>${ic(icon)}</span><span class="mt">${title}</span>${val ? `<span class="mv">${val}</span>` : ''}${ic('chev')}</button>`;
const backTo = (to, label) => `<button class="back" data-go="${to}">${ic('back')}${label}</button>`;
const header = (title, right = '') => `<div class="ph"><h1>${title}</h1>${right}</div>`;
const segs = (id, cur, items) => `<div class="seg" id="${id}">${items.map(([v, l]) => `<button data-v="${v}" class="${cur === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
function bindSeg(id, set) {
  $$('#' + id + ' button').forEach(b => b.addEventListener('click', () => {
    if (b.classList.contains('on')) return;
    const on = $('#' + id + ' button.on'), from = on ? { [id]: { x: on.offsetLeft, w: on.offsetWidth } } : null;
    set(b.dataset.v); scrollTop(0); render(); placePills(from);
    const sg = $('#' + id); if (!sg || RM.matches) return;   // what's under the tabs fades in
    let el = sg; while (el.parentElement && el.parentElement.id !== 'app') el = el.parentElement;
    const list = []; for (let n = sg.nextElementSibling; n; n = n.nextElementSibling) list.push(n);
    for (let n = el !== sg ? el.nextElementSibling : null; n; n = n.nextElementSibling) list.push(n);
    list.forEach((n, i) => n.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: Math.min(i, 4) * 30, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'backwards' }));
  }));
}

// ------------------------------------------------------------------ TODAY
function flowSteps(d) {
  const plan = sessionPlan(d, currentType(d));
  return [{ id: 'neck' }, { id: 'warm' }, ...plan.map(it => ({ id: 'ex', it })), { id: 'cardio' }, { id: 'cool' }, { id: 'done' }];
}
function stepDone(st, log) {
  if (!log) return false;
  if (st.id === 'neck') return !!log.neck;
  if (st.id === 'ex') return ((log.ex || {})[st.it.k] || []).filter(x => x.d).length >= st.it.n || !!(log.skip || {})[st.it.k];
  if (st.id === 'done') return false;
  return !!log[st.id];
}
function started(d) { const l = S.logs[d]; return !!(l && (l.neck || l.warm || l.cardio || hasDone(d))); }
async function cancelWorkout(d) {
  if (!(await ask('هيتمسح كل اللي سجّلته في تمرين النهارده. متأكد؟', { yes: 'الغي التمرين', danger: true }))) return false;
  delete S.logs[d]; save(); toast('اتلغى تمرين النهارده'); return true;
}
function row(i, st, log, w, nextIdx) {
  const dn = stepDone(st, log);
  let th, t, sub, tag = '';
  if (st.id === 'ex') {
    const e = exInfo(st.it.k);
    th = e.img ? `<img class="th" loading="lazy" decoding="async" src="${img(e.img)}" alt="">` : `<span class="th">${ic('dumbbell')}</span>`; t = en(esc(e.name)); sub = nr(st.it.s);
    const lk = lastKg(st.it.k, today()); if (lk != null) sub += ` <b class="lastin">${ic('undo')}${L2('آخر مرة', 'Last')} <span class="ltr">${fmt(lk)} kg</span></b>`;
    if (st.it.k !== st.it.orig) tag = '<span class="tag">بديل</span>';
    if (st.it.extra) tag = '<span class="tag">إضافي</span>';
    if ((log && log.skip || {})[st.it.k]) tag = '<span class="tag">اتخطّى</span>';
  } else {
    const m = { neck: ['الرقبة النهارده', 'سؤال واحد', null, 'shield'], warm: ['الإحماء', `${routineMin('warm')} دقيقة • ${warmItems(log && log.w || todayType()).length} حركة`, 'Bicycling_Stationary'],
      cardio: ['مشي تريدميل', cardioFor(w)[0] + ' دقيقة', 'Walking_Treadmill'], cool: ['الإطالات', '8 دقايق • 9 إطالات', 'Kneeling_Hip_Flexor'] }[st.id];
    th = m[2] ? `<img class="th" loading="lazy" decoding="async" src="${img(m[2])}" alt="">` : `<span class="th">${ic(m[3])}</span>`; t = m[0]; sub = m[1];
  }
  return `<li class="${dn ? 'done' : ''} ${i === nextIdx ? 'next' : ''}" data-go="flow:${i}">${th}<span class="nm">${t}${tag}<small>${sub}</small></span><span class="st">${dn ? ic('check') : ''}</span></li>`;
}
function vWorkout() {
  const d = today(), w0 = weekOf(d), w = progWeek(d), type = currentType(d), s = stats();
  let h = `<button class="back" data-go="today">${ic('back')}النهارده</button>` +
    header('تمرين النهارده', `<button class="chip" id="weekChip">${ic('cal')}أسبوع ${w} من 12${isRepeat(d) ? ' • تكرار' : ''}</button>`);
  if (w0 < 1) h += `<p class="small center" style="margin:10px 0 0">برنامج الجيم بيبدأ ${nice(S.start)} • تقدر تجرّب من دلوقتي</p>`;

  if (!type) {   // not a gym day: offer to train anyway
    h += `<div class="empty">${ic('dumbbell')}<b>النهارده مش يوم جيم</b><span>لو عايز تتمرن برضه اختار التمرين</span>
      <button class="btn" data-pick="${rotation(w)[0]}">${ic('play')}${en(LABEL[rotation(w)[0]])}</button></div>`;
    return h;
  }

  const log = S.logs[d], steps = flowSteps(d), real = steps.filter(x => x.id !== 'done');
  const nDone = real.filter(x => stepDone(x, log)).length, finished = nDone === real.length;
  const exIdx = steps.map((x, i) => x.id === 'ex' ? i : -1).filter(i => i >= 0);
  const sch = scheduled(d), nextIdx = steps.findIndex(x => x.id !== 'done' && !stepDone(x, log));
  const maxXP = exIdx.reduce((a, i) => a + steps[i].it.n * XP.set, 0) + 3 * XP.step + XP.full;
  h += `<div class="quest" style="--bg-img:url(img/scene/0.webp)">
    <span class="chip glass lab">${ic('target')}${sch && sch.note && !(log && log.w) ? sch.note : 'مهمة النهارده'}</span>
    <div class="t en2">${LABEL[type]}</div>
    <div class="meta"><span class="chip glass">${ic('dumbbell')}${exIdx.length} تمارين</span><span class="chip glass">${ic('cal')}60 د</span><span class="chip gold">${ic('bolt')}${xpT(maxXP)}</span></div>
    <div class="bar"><i style="width:${Math.round(nDone / real.length * 100)}%"></i></div>
    <button class="btn white play" id="startBtn">${finished ? ic('trophy') + 'شوف النتيجة' : ic('play') + (started(d) ? 'كمّل' : 'ابدأ')}</button>
    ${started(d) && !finished ? `<button class="qlink" id="cancelW">${ic('x')}إلغاء التمرين</button>`
      : !sch && log && log.w ? `<button class="qlink" id="closeW">${ic('x')}${parseD(d).getDay() === 0 || parseD(d).getDay() === 2 ? L2('اقفل التمرين (رجوع ليوم المشي)', 'Close workout (back to walking day)') : L2('اقفل التمرين (رجوع ليوم الراحة)', 'Close workout (back to rest day)')}</button>` : ''}</div>`;
  const group = (title, ids) => `<h2>${title}</h2><ul class="tl">${ids.map(i => row(i, steps[i], log, w, nextIdx)).join('')}</ul>`;
  h += group('قبل التمرين', [0, 1]);
  h += group(`التمارين • ${exIdx.length}`, exIdx);
  h += `<button class="addrow" id="addEx">${ic('plus')}أضف تمرين</button>`;
  h += group('بعد التمرين', [steps.length - 3, steps.length - 2]);
  if (!started(d)) {
    const others = (S.split === 'focus' ? ['FL', 'FB', 'FC'] : w <= 8 ? ['A', 'B'] : ['U', 'L']).filter(x => x !== type);
    h += `<p class="center">${others.map(o => `<button class="tlink" data-pick="${o}">${ic('swap')}بدّل لـ ${en(LABEL[o])}</button>`).join('<br>')}</p>`;
    h += `<p class="center" style="margin-top:0"><button class="tlink muted" id="toSplit">${ic('layers')}نظام الجيم: ${S.split === 'focus' ? 'Focus Days' : 'Full Body'}</button></p>`;
  }
  return h;
}
BIND.workout = () => {
  const d = today();
  const sb = $('#startBtn');
  if (sb) sb.addEventListener('click', () => {
    const log = S.logs[d], steps = flowSteps(d), i = steps.findIndex(x => x.id !== 'done' && !stepDone(x, log));
    go('flow:' + (i < 0 ? steps.length - 1 : i));
  });
  const cw = $('#cancelW'); if (cw) cw.addEventListener('click', async () => { if (await cancelWorkout(d)) render(true); });
  const clw = $('#closeW'); if (clw) clw.addEventListener('click', () => { delete S.logs[d]; save(); render(true); });
  $$('[data-pick]').forEach(b => b.addEventListener('click', () => { getLog(d).w = b.dataset.pick; save(); render(true); }));
  const ae = $('#addEx'); if (ae) ae.addEventListener('click', () => addExSheet(d));
  const ts = $('#toSplit'); if (ts) ts.addEventListener('click', () => go('me:split', { top: true }));
  const wc = $('#weekChip'); if (wc) wc.addEventListener('click', weekSheet);
};

// ================================================================== ROUTINES (guided player: big picture, countdown, auto-next, beep)
const NECK = [
  ['chin_tuck', 'شد الدقن لورا', 'Chin Tucks', '10 مرات: رجّع دقنك لورا بخط مستقيم واثبت 3 ثواني', 45],
  ['Isometric_Neck_Exercise_-_Front_And_Back', 'ضغط الرقبة قدام وورا', 'Neck Isometrics', 'زق راسك في إيدك بقوة خفيفة والراس ثابتة مبتتحركش • 5 ثواني × 5 لكل اتجاه', 60],
  ['Isometric_Neck_Exercise_-_Sides', 'ضغط الرقبة للجناب', 'Side Isometrics', 'نفس الفكرة لكل ناحية • 5 ثواني × 5', 60, true],
  ['Shoulder_Circles', 'لف الكتف لورا', 'Shoulder Rolls', 'لف بطيء لورا ولتحت', 30],
  ['Band_Pull_Apart', 'فتح الباند', 'Band Pull-Apart', '15 مرة ببطء • مفيش باند؟ افرد دراعاتك وضم لوحي الكتف لورا', 45],
  ['wall_angel', 'الملاك على الحيطة', 'Wall Angels', 'ضهرك ومؤخرتك على الحيطة • ارفع دراعاتك ونزّلها لازقة في الحيطة لحد ما تقدر من غير ألم • 10 مرات', 60],
  ['Superman', 'سوبرمان', 'Superman', 'نام على بطنك وارفع دراعاتك ورجليك شوية • اثبت 3 ثواني • عينك على الأرض • 8 مرات', 45],
  ['Dynamic_Chest_Stretch', 'فتح الصدر', 'Chest Opener', 'افتح دراعاتك لورا بهدوء • 10 مرات', 30],
  ['Side_Neck_Stretch', 'جانب الرقبة', 'Side Neck Stretch', 'ميّل راسك بهدوء، إيدك بتسند بس • 30 ثانية كل ناحية', 60, true],
  ['Chin_To_Chest_Stretch', 'الرقبة من ورا', 'Chin to Chest', 'نزّل دقنك لصدرك بهدوء • 30 ثانية', 30],
];
const BREAK = [
  ['chin_tuck', 'شد الدقن لورا', 'Chin Tucks', '8 مرات واثبت 2 ثانية', 25],
  ['Shoulder_Circles', 'لف الكتف لورا', 'Shoulder Rolls', '10 مرات', 20],
  ['Dynamic_Chest_Stretch', 'فتح الصدر', 'Chest Opener', 'افتح دراعاتك لورا', 20],
];
const WARM_SECS = [[300], [40], [30], [45], [45], [40], [40, true], [45], [45]];
const COOL_SECS = [[60, true], [30], [60, true], [60, true], [60, true], [45], [30], [30], [60, true]];
const WARM_UPPER = [
  ['Band_Pull_Apart', 'فتح الباند', 'Band Pull-Apart', '15 مرة ببطء • مفيش باند؟ افرد دراعاتك وضم لوحي الكتف لورا', 45],
  ['External_Rotation_with_Band', 'لف الكتف لبره بالباند', 'External Rotation', '12 لكل دراع • الكوع لازق في جنبك', 60, true],
  ['wall_angel', 'الملاك على الحيطة', 'Wall Angels', '8 مرات ببطء • من غير ألم', 45],
];
const WARM_LOWER = [
  ['Bodyweight_Walking_Lunge', 'طعن من غير وزن', 'Walking Lunge', '8 لكل رجل ببطء • الركبة على خط صباع رجلك', 60],
  ['Inchworm', 'الدودة', 'Inchworm', '5 مرات: انزل بإيديك للأرض وامشي بيهم لقدام لحد وضع البلانك وارجع', 50],
  ['Kneeling_Hip_Flexor', 'فتح مقدمة الحوض', 'Hip Flexor Opener', 'ركبة على الأرض وادفع الحوض لقدام بهدوء • 20 ثانية لكل رجل', 40, true],
];
const dayKind = t => ['L', 'FL'].includes(t) ? 'lower' : ['U', 'FB', 'FC'].includes(t) ? 'upper' : 'full';
const todayType = () => (S.logs[today()] || {}).w || currentType(today()) || rotation(progWeek(today()))[0];
// posture routine B: upper back and shoulders (alternates with routine A, the neck routine)
const POSTURE = [
  ['chin_tuck', 'شد الدقن لورا', 'Chin Tucks', '10 مرات: رجّع دقنك لورا واثبت 3 ثواني', 40],
  ['Band_Pull_Apart', 'فتح الباند', 'Band Pull-Apart', '15 مرة ببطء • مفيش باند؟ ضم لوحي الكتف لورا', 45],
  ['External_Rotation_with_Band', 'لف الكتف لبره', 'External Rotation', '12 لكل دراع • الكوع لازق في جنبك', 60, true],
  ['Back_Flyes_-_With_Bands', 'فتح خلفي بالباند', 'Band Reverse Fly', '12 مرة • افتح دراعاتك لورا واضغط بين لوحي الكتف', 45],
  ['wall_angel', 'الملاك على الحيطة', 'Wall Angels', '10 مرات ببطء من غير ألم', 60],
  ['Superman', 'سوبرمان', 'Superman', '8 مرات • اثبت 3 ثواني • عينك على الأرض', 45],
  ['Cat_Stretch', 'القطة والجمل', 'Cat-Cow', '8 مرات ببطء', 40],
  ['Worlds_Greatest_Stretch', 'فتح الضهر بالدوران', 'Thoracic Rotation', '5 لكل ناحية ببطء • لف صدرك ناحية السقف', 60, true],
  ['Chest_And_Front_Of_Shoulder_Stretch', 'إطالة الصدر والكتف', 'Chest & Shoulder Stretch', '30 ثانية لكل ناحية', 60, true],
  ['One_Arm_Against_Wall', 'إطالة الضهر العريض', 'Lat Stretch', '30 ثانية لكل ناحية', 60, true],
];
const NECK_XP = 50, BREAK_XP = 10;
const neckKey = d => diffDays(d, '2000-01-01') % 2 === 0 ? 'neck' : 'posture';   // A and B take turns, day by day
const asItems = (list, secs) => list.map((x, i) => ({ img: x[0], t: x[1], e: x[2], s: x[3], secs: secs ? secs[i][0] : x[4], sides: secs ? !!secs[i][1] : !!x[5] }));
const ROUTINES = {
  neck: { title: 'روتين الرقبة', items: () => asItems(NECK), xp: NECK_XP },
  break: { title: 'استراحة وضعية', items: () => asItems(BREAK), xp: BREAK_XP },
  posture: { title: 'روتين الضهر والكتف', items: () => asItems(POSTURE), xp: NECK_XP },
  warm: { title: 'الإحماء', items: () => warmItems(todayType()) },
  cool: { title: 'الإطالات', items: () => asItems(COOL, COOL_SECS) },
};
function warmItems(type) {
  const k = dayKind(type), extra = k === 'lower' ? WARM_LOWER : k === 'upper' ? WARM_UPPER : [WARM_LOWER[0], WARM_UPPER[0], WARM_UPPER[1]];
  return asItems(WARM, WARM_SECS).concat(asItems(extra));
}
const routineMin = key => Math.round(ROUTINES[key].items().reduce((t, x) => t + x.secs + 4, 0) / 60);
let PL = null, playInt = null, playAfter = null, playBack = 'today';
function startRoutine(key, after, back) { PL = null; playAfter = after || null; playBack = back || route; go('play:' + key); }
function vPlay(key) {
  const R = ROUTINES[key]; if (!R) return vToday();
  const items = R.items();
  if (!PL || PL.key !== key) PL = { key, i: 0, phase: 'prep', end: Date.now() + 4000, total: 4, left: null, paused: false, half: false };
  const it = items[PL.i], nx = items[PL.i + 1];
  const C = 2 * Math.PI * 92;
  return `<div class="ftop"><button class="x" id="pExit" aria-label="خروج">${ic('x')}</button>
    <div class="segs">${items.map((_, j) => `<i class="${j === PL.i ? 'cur' : j < PL.i ? 'on' : ''}"></i>`).join('')}</div>
    <span class="fcount">${PL.i + 1}/${items.length}</span></div>
    <div class="ptitle">${R.title}${R.xp ? ` • ${xpT(R.xp)}` : ''}</div>
    ${media(it.img, '', '', 'big')}
    <div class="pname"><b>${it.t}</b> ${en(it.e)}</div>
    <p class="small center" style="margin:4px 0 0">${nr(it.s)}</p>
    <div class="ring pring"><svg viewBox="0 0 210 210"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c5cff"/><stop offset="1" stop-color="#3fa9ff"/></linearGradient></defs>
      <circle class="bgc" cx="105" cy="105" r="92" fill="none" stroke-width="12"/>
      <circle class="fg" id="pfg" cx="105" cy="105" r="92" fill="none" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="0"/></svg>
      <div class="mid"><div class="tm" id="ptm"></div><div class="lb" id="plb"></div></div></div>
    <div class="pctrl"><button id="pPrev" aria-label="اللي فات" ${PL.i === 0 ? 'disabled' : ''}>${ic('back')}</button>
      <button id="pPause" class="pmain" aria-label="وقف">${ic(PL.paused ? 'play' : 'pause')}</button>
      <button id="pNext" aria-label="اللي بعده">${ic('chev')}</button></div>
    ${nx ? `<p class="small center">الجاي: <b>${nx.t}</b></p>` : '<p class="small center">ده آخر واحد 💪</p>'}`;
}
BIND.play = key => {
  clearInterval(playInt); startFlip();
  const items = ROUTINES[key].items(), it = items[PL.i], C = 2 * Math.PI * 92;
  const tm = $('#ptm'), lb = $('#plb'), fg = $('#pfg');
  const move = i => { PL.worked = PL.worked || {}; PL.lastTick = 0; PL.i = i; PL.phase = 'prep'; PL.end = Date.now() + 4000; PL.total = 4; PL.half = false; PL.paused = false; PL.left = null; clearInterval(playInt); render(); };
  const finish = () => {
    const plan = items.reduce((t, x) => t + x.secs, 0), w = (PL && PL.worked) || {}, got = items.reduce((t, x, i) => t + Math.min(x.secs, w[i] || 0), 0);
    clearInterval(playInt); PL = null;
    if (got < plan * 0.5) {   // skipped through it: not counted
      toast(`عملت ${Math.round(got / plan * 100)}% بس، فمش هيتحسب. لازم أكتر من النص`); playAfter = null; return go(playBack || 'today');
    }
    beep(); burst(); toast('برافو! خلصت ' + ROUTINES[key].title + ' 💪');
    const a = playAfter; playAfter = null;
    if (a) a(); else go(playBack || 'today');
  };
  const tick = () => {
    if (PL.paused) return;
    const ms = Math.max(0, PL.end - Date.now()), s = Math.ceil(ms / 1000);
    tm.textContent = PL.phase === 'prep' ? s : Math.floor(s / 60) + ':' + pad(s % 60);
    lb.textContent = PL.phase === 'prep' ? 'جهّز نفسك' : (it.sides && PL.half ? 'الناحية التانية' : 'يلا!');
    fg.setAttribute('stroke-dashoffset', String(C * (1 - ms / (PL.total * 1000))));
    if (s <= 3 && s > 0 && s !== PL.lastTick && (PL.phase === 'work' || s <= 3)) { PL.lastTick = s; sound('tick'); }
    if (PL.phase === 'work' && it.sides && !PL.half && ms <= PL.total * 500) { PL.half = true; sound('side'); }
    if (PL.phase === 'work') { const w = PL.worked || (PL.worked = {}); w[PL.i] = Math.max(w[PL.i] || 0, PL.total - ms / 1000); }   // seconds really done
    if (ms > 0) return;
    if (PL.phase === 'prep') { PL.phase = 'work'; PL.total = it.secs; PL.end = Date.now() + it.secs * 1000; PL.lastTick = 0; sound('go'); return; }
    if (PL.i + 1 >= items.length) return finish();
    sound('next'); move(PL.i + 1);
  };
  $('#pPause').addEventListener('click', () => {
    if (PL.paused) { PL.paused = false; PL.end = Date.now() + PL.left; } else { PL.paused = true; PL.left = Math.max(0, PL.end - Date.now()); }
    $('#pPause').innerHTML = ic(PL.paused ? 'play' : 'pause'); lb.textContent = PL.paused ? 'واقف' : lb.textContent;
  });
  $('#pNext').addEventListener('click', () => (PL.i + 1 >= items.length ? finish() : move(PL.i + 1)));
  const pp = $('#pPrev'); if (pp) pp.addEventListener('click', () => move(PL.i - 1));
  $('#pExit').addEventListener('click', async () => { if (PL.i === 0 || await ask('توقف الروتين؟ مش هيتحسب.', { yes: 'وقّف' })) { clearInterval(playInt); PL = null; go(playBack || 'today'); } });
  tick(); playInt = setInterval(tick, 200);
};

// ================================================================== DAILY QUESTS
const recOf = k => (S[k] = S[k] || {});
function actMin(d) { const l = S.logs[d]; return (S.acts || []).filter(a => a.d === d).reduce((t, a) => t + (+a.min || 0), 0) + (l && l.cardio ? (+l.cardioMin || cardioFor(progWeek(d))[0]) : 0); }
function walkTarget(d) { const st = (S.programs || {}).walk30; if (!st || !st.start) return 30; const n = diffDays(d, st.start) + 1; return n <= 7 ? 20 : n <= 14 ? 30 : n <= 21 ? 40 : 45; }
const QUESTS = {
  move: d => {
    const gym = !!currentType(d), wd = parseD(d).getDay(), walkDay = wd === 0 || wd === 2;
    if (gym) {
      const past = d < today(), real = realWorkout(d), part = !real && hasDone(d);
      return { icon: 'dumbbell', title: 'تمرين الجيم', sub: LABEL[currentType(d)] + ' • ' + (real ? 'اتسجّل ✓' : part ? `${setsDoneOn(d)} من ${setsPlanned(d)} مجموعة • بيتحسب من النص` : past ? 'التمرين بيتسجّل في يومه' : 'حوالي 60 دقيقة'),
        prog: part ? setsDoneOn(d) / Math.ceil(setsPlanned(d) / 2) : null, done: real, btn: past ? '' : real ? 'افتح' : part ? 'كمّل' : 'ابدأ', act: 'workout' };
    }
    const need = walkDay ? 30 : 15, m = actMin(d);
    const st = S.stepsOn ? stepsOf(d) : 0;
    return { icon: 'walk', title: walkDay ? 'امشي 30 دقيقة' : 'مشي خفيف 15 دقيقة', sub: `${m} / ${need} دقيقة${S.stepsOn ? ` • أو ${kfmt(STEPS_GOAL)} خطوة` : ''}`, prog: Math.max(m / need, st / STEPS_GOAL), done: m >= need || st >= STEPS_GOAL, btn: 'سجّل', act: 'walk' };
  },
  neck: d => { const done = !!recOf('neck')[d], past = d < today(), k = neckKey(d); return { icon: 'shield', title: 'روتين الرقبة والوضعية', done, btn: past ? '' : done ? 'تاني' : 'ابدأ', act: 'neck', undo: done,
    sub: past && !done ? 'بيتحسب بس لما تعمله بالعداد' : `${k === 'neck' ? 'روتين A • الرقبة' : 'روتين B • الضهر والكتف'} • ${routineMin(k)} دقايق • <span class="ltr">+${NECK_XP} XP</span>` }; },
  breaks: d => { const n = +recOf('breaks')[d] || 0; return { icon: 'user', title: '3 استراحات وضعية', sub: `${n} / 3 • دقيقة واحدة • <span class="ltr">+${BREAK_XP} XP</span> لكل واحدة`, prog: n / 3, done: n >= 3, btn: d < today() ? '' : '+1', act: 'break', minus: n > 0 }; },
  walkplus: d => { const t = walkTarget(d), m = actMin(d); return { icon: 'walk', title: `تحدي المشي: ${t} دقيقة`, sub: `${m} / ${t} دقيقة`, prog: m / t, done: m >= t, btn: 'سجّل', act: 'walk' }; },
  protein: d => { const f = foodOf(d), t = proteinTarget(); return { icon: 'food', title: `بروتين ${t} جم`, sub: `${f.p} / ${t} جم`, prog: f.p / t, done: f.p >= t, btn: '+', act: 'protein' }; },
  water: d => { const f = foodOf(d), t = waterTarget(); return { icon: 'drop', title: `مية ${fmt(t / 1000)} لتر`, sub: `${fmt(f.w / 1000)} / ${fmt(t / 1000)} لتر`, prog: f.w / t, done: f.w >= t, btn: '+ كوباية', act: 'water', minus: f.w > 0 }; },
  nosugar: d => { const v = (recOf('checks')[d] || {}).nosugar; return { icon: 'check', title: 'من غير سكريات النهارده', sub: 'مفيش حاجة ساقعة بسكر ولا حلويات', done: !!v, btn: v ? 'الغي' : 'تم', act: 'nosugar' }; },
  weigh: d => ({ icon: 'scale', title: 'اتوزن', sub: S.weights[d] != null ? `${S.weights[d]} كجم ✓` : 'الصبح قبل الأكل', done: S.weights[d] != null, btn: 'سجّل', act: 'weigh' }),
  sleep: d => { const h = recOf('sleep')[d]; return { icon: 'moon', title: 'نوم 7 ساعات', sub: h != null ? `نمت ${h} ساعات` : 'نمت كام ساعة امبارح؟', done: h >= 7, btn: h != null ? 'عدّل' : 'سجّل', act: 'sleep' }; },
  noscreen: d => { const v = (recOf('checks')[d] || {}).noscreen; return { icon: 'moon', title: 'من غير موبايل قبل النوم', sub: 'آخر 30 دقيقة قبل ما تنام', done: !!v, btn: v ? 'الغي' : 'تم', act: 'noscreen' }; },
  pain: d => { const v = recOf('pain')[d]; return { icon: 'info', title: 'قيّم ألم رقبتك', sub: v != null ? `النهارده ${v} / 10` : 'من 0 لـ 10', done: v != null, btn: v != null ? 'عدّل' : 'قيّم', act: 'pain' }; },
  steps: d => { const n = stepsOf(d); return { icon: 'walk', title: `${kfmt(STEPS_GOAL)} خطوة`, sub: `${kfmt(n)} / ${kfmt(STEPS_GOAL)}`, prog: n / STEPS_GOAL, done: n >= STEPS_GOAL, btn: n ? 'عدّل' : 'سجّل', act: 'steps' }; },
};
const Q_ORDER = ['move', 'steps', 'neck', 'breaks', 'walkplus', 'protein', 'water', 'nosugar', 'weigh', 'sleep', 'noscreen', 'pain'];
const BASE_QUESTS = ['move', 'neck', 'protein', 'water', 'weigh'];

// ================================================================== OPTIONAL PROGRAMS
const PROG_ART = { posture30: 1, walk30: 2, sleep21: 3, fuel14: 4, reset66: 5 };   // img/scene/N.webp
const PROGRAMS = [
  { id: 'reset66', icon: 'target', name: 'إعادة ضبط الحياة', en: '66-Day Life Reset', days: 66, keep: 4, c: ['#5aa9ff', '#5aa9ff'],
    quests: ['move', 'neck', 'protein', 'water', 'weigh', 'sleep'],
    desc: 'دراسة من جامعة لندن (Lally وزمايلها، 2010) لقت إن العادة الجديدة بتاخد في المتوسط حوالي 66 يوم عشان تبقى تلقائية، والمدة بتفرق من شخص للتاني (من 18 لحد حوالي 254 يوم). وفوات يوم واحد مأثّرش، بس اللخبطة الكتير منعت العادة إنها تتبني. 6 مهام كل يوم بتبني جسمك وعاداتك مع بعض.',
    src: 'Lally وزمايلها 2010 (UCL) • منظمة الصحة العالمية 2020 • ISSN للبروتين 2017 • الأكاديمية الأمريكية لطب النوم 2015',
    rule: 'اليوم بيتحسب لو خلّصت 4 مهام • الـ 6 = يوم مثالي ⭐' },
  { id: 'posture30', icon: 'shield', name: 'رقبة حديد', en: '8-Week Neck & Posture', days: 56, keep: 2, c: ['#5fd3c4', '#5fd3c4'],
    quests: ['neck', 'breaks', 'pain'], desc: 'روتين رقبة ووضعية كل يوم (تقوية عضلات الرقبة العميقة ولوحي الكتف + إطالات) و3 استراحات نشيطة من المكتب، وتتابع ألمك يوم بيوم. المراجعات العلمية لقت إن التمارين بتقلل ألم الرقبة وبتحسّن وضعية الراس، وإن البرامج اللي مدتها 8 أسابيع أو أكتر غالبًا نتيجتها أكبر. ده مش بديل عن العلاج الطبيعي.',
    src: 'مراجعات منهجية عن تمارين الرقبة والوضعية لموظفين المكاتب • تمارين عضلات الرقبة العميقة',
    rule: 'اليوم بيتحسب لو خلّصت مهمتين من 3' },
  { id: 'walk30', icon: 'walk', name: 'تحدي المشي', en: '30-Day Walking', days: 30, keep: 1, c: ['#ffc24a', '#ffc24a'],
    quests: ['walkplus'], desc: 'مشي كل يوم والمدة بتزيد كل أسبوع: 20 ← 30 ← 40 ← 45 دقيقة. التمرين والتريدميل بيتحسبوا.',
    src: 'منظمة الصحة العالمية 2020 (150–300 دقيقة في الأسبوع) • Ding وزمايله 2025 (Lancet Public Health) عن الخطوات',
    rule: 'اليوم بيتحسب لو وصلت لدقايق اليوم' },
  { id: 'sleep21', icon: 'moon', name: 'نوم أحسن', en: '21-Day Sleep Reset', days: 21, keep: 1, c: ['#9aa8ff', '#9aa8ff'],
    quests: ['sleep', 'noscreen'], desc: 'الأكاديمية الأمريكية لطب النوم بتنصح الكبار بـ 7 ساعات نوم على الأقل، ومن غير موبايل 30–60 دقيقة قبل النوم. النوم الكويس بيقلل الجوع وبيحسّن الطاقة والتمرين. ده تحدي 3 أسابيع للبداية: فكرة «21 يوم وتبقى عادة» خرافة، والعادة بتاخد في المتوسط حوالي 66 يوم، فكمّل بعده.',
    src: 'الأكاديمية الأمريكية لطب النوم 2015 • Lally وزمايلها 2010 (UCL)',
    rule: 'اليوم بيتحسب لو خلّصت مهمة واحدة على الأقل • الاتنين = يوم مثالي' },
  { id: 'fuel14', icon: 'food', name: 'وقود نضيف', en: '14-Day Clean Fuel', days: 14, keep: 2, c: ['#ff8a66', '#ff8a66'],
    quests: ['protein', 'water', 'nosugar'], desc: 'تحدي أسبوعين للبداية: بروتين كفاية (حوالي 1.5 جم لكل كيلو من وزنك، جوه المدى اللي بتنصح بيه ISSN للي بيتمرن) ومية ومن غير سكريات (منظمة الصحة العالمية: السكر المضاف أقل من 10% من السعرات). الأسبوعين مش كفاية لعادة ثابتة، بس كفاية تحس بالفرق.',
    src: 'ISSN للبروتين 2017 (1.4–2 جم لكل كيلو) • منظمة الصحة العالمية للسكر 2015 (أقل من 10% من السعرات)',
    rule: 'اليوم بيتحسب لو خلّصت مهمتين من 3' },
];
const progState = id => (S.programs || {})[id];
const isActive = id => { const s = progState(id); return !!(s && s.start && !s.done && !s.stopped); };
const activePrograms = () => PROGRAMS.filter(p => isActive(p.id));
function todaysQuests(d) {
  const ids = new Set(BASE_QUESTS);
  activePrograms().forEach(p => p.quests.forEach(q => ids.add(q)));
  if (S.stepsOn) ids.add('steps');
  const b = bossOf(calWeek(d)); if (!b.won) b.goals.forEach(g => ids.add(BGOAL[g.k][2]));
  return Q_ORDER.filter(q => ids.has(q)).map(q => Object.assign({ id: q }, QUESTS[q](d)));
}
function dayStatus(p, d) {
  const s = progState(p.id); if (!s || d < s.start) return 'none';
  const n = p.quests.filter(q => QUESTS[q](d).done).length;
  if (n === p.quests.length) return 'perfect';
  if (n >= p.keep) return 'kept';
  if (d === today()) return 'today';
  return n ? 'partial' : 'missed';
}
const keptSt = st => st === 'kept' || st === 'perfect';
function progStats(p) {
  const s = progState(p.id); if (!s || !s.start) return { day: 0, kept: 0, perfect: 0, streak: 0 };
  const last = s.done || s.stopped || today(), end = diffDays(last, s.start) + 1, upto = Math.min(p.days, end);
  let kept = 0, perfect = 0;
  for (let i = 0; i < upto; i++) { const st = dayStatus(p, addDays(s.start, i)); if (keptSt(st)) kept++; if (st === 'perfect') perfect++; }
  let streak = 0, d = today();
  if (!keptSt(dayStatus(p, d))) d = addDays(d, -1);
  while (d >= s.start && okDay(p, d)) { streak++; d = addDays(d, -1); }
  return { day: Math.min(p.days, Math.max(1, diffDays(today(), s.start) + 1)), kept, perfect, streak, end };
}
function startProgram(id) { S.programs = S.programs || {}; S.programs[id] = { start: today() }; save(); }
function stopProgram(id) { const s = progState(id); if (s) { s.stopped = today(); save(); } }

// ================================================================== WEEKLY BOSS + SHIELDS
// Every week has a "boss" with 3 goals. Beat it = +150 XP and a shield that you get at the start of next week.
// A shield saves a missed program day by itself, so your streak keeps going. You start with 1, and can hold up to 3.
const BOSSES = [
  { name: 'حارس الكرسي', sub: 'بيحبسك قدام اللابتوب', goals: [['workouts', 3], ['neck', 5], ['walk', 90]] },
  { name: 'وحش السكر', sub: 'بيتغذى على الحاجات المسكّرة', goals: [['nosugar', 4], ['protein', 4], ['water', 4]] },
  { name: 'تنين الكنبة', sub: 'نايم على الكنبة ومستنيك', goals: [['workouts', 3], ['walk', 120], ['weigh', 4]] },
  { name: 'ملك الشاشة', sub: 'بيسرق نومك بالليل', goals: [['sleep', 4], ['noscreen', 3], ['neck', 5]] },
  { name: 'عملاق الرقبة المتيبسة', sub: 'بيشد رقبتك من ورا', goals: [['neck', 6], ['breaks', 3], ['workouts', 3]] },
  { name: 'ظل الكسل', sub: 'بيقولك: نبدأ بكرة', goals: [['workouts', 3], ['water', 5], ['weigh', 5]] },
];
const BGOAL = {   // [label, how much one day adds, the daily quest that helps]
  workouts: ['تمارين جيم', d => realWorkout(d) ? 1 : 0, 'move'],
  neck: ['روتين رقبة', d => recOf('neck')[d] ? 1 : 0, 'neck'],
  walk: ['دقيقة حركة', d => actMin(d), 'move'],
  protein: ['أيام بروتين', d => foodOf(d).p >= proteinTarget() ? 1 : 0, 'protein'],
  water: ['أيام مية', d => foodOf(d).w >= waterTarget() ? 1 : 0, 'water'],
  weigh: ['أيام وزن', d => S.weights[d] != null ? 1 : 0, 'weigh'],
  sleep: ['ليالي 7 ساعات', d => recOf('sleep')[d] >= 7 ? 1 : 0, 'sleep'],
  nosugar: ['أيام من غير سكر', d => (recOf('checks')[d] || {}).nosugar ? 1 : 0, 'nosugar'],
  noscreen: ['ليالي من غير موبايل', d => (recOf('checks')[d] || {}).noscreen ? 1 : 0, 'noscreen'],
  breaks: ['أيام 3 استراحات', d => (+recOf('breaks')[d] || 0) >= 3 ? 1 : 0, 'breaks'],
};
const BOSS_XP = 150, MAX_SHIELDS = 3, CHEST_XP = 50;
// results that are slow to compute are kept until the next save (or the next day)
let MEMO = { key: "" };
function memo() { const k = today() + '|' + saveN; if (MEMO.key !== k) MEMO = { key: k, boss: {} }; return MEMO; }
const BOSS_C = ['#7cc4ff', '#ff5c9a', '#ff9a3d', '#3ad6ff', '#ffb43d', '#a46bff'];   // each boss's glow color, same order as BOSSES and img/boss/N.webp
const bossIx = b => Math.max(0, BOSSES.findIndex(x => x.name === b.name));
function bossBanner(d) {   // the weekly boss as a battle card with its art and HP
  const b = bossOf(calWeek(d)), i = bossIx(b), left = Math.max(0, diffDays(b.end, today()) + 1);
  return `<button class="bossban ${b.won ? 'won' : ''}" id="bossCard" style="--bc:${BOSS_C[i]}"><img src="img/boss/${i}.webp" alt="" decoding="async">
    <span class="bb-in"><span class="kick">WEEKLY BOSS</span><b>${b.name}</b><small>${b.won ? L2('اتهزم! ✓', 'Defeated! ✓') : `${b.sub} • ${L2(`فاضل ${left} ${left === 1 ? 'يوم' : 'أيام'}`, `${left} day${left === 1 ? '' : 's'} left`)}`}</small>
    <span class="bb-hp"><i data-k="bosshp" data-w="${b.hp}" style="width:0"></i></span><em class="bb-hpt ltr">HP ${b.hp}%</em></span>${b.won ? `<span class="bb-stamp">${L2('اتهزم', 'DEFEATED')}</span>` : ''}</button>`;
}
function bossOf(w) {
  const m = memo(); if (m.boss[w]) return m.boss[w];
  const b = BOSSES[((w - 1) % BOSSES.length + BOSSES.length) % BOSSES.length], t = today(), all = weekDates(w), dates = all.filter(d => d <= t);
  const goals = b.goals.map(([k, n]) => { const v = dates.reduce((s, d) => s + BGOAL[k][1](d), 0); return { k, n, v, label: BGOAL[k][0], ok: v >= n }; });
  const hp = Math.round(100 - goals.reduce((s, g) => s + Math.min(1, g.v / g.n), 0) / goals.length * 100);
  return (m.boss[w] = Object.assign({}, b, { w, goals, hp, won: goals.every(g => g.ok), end: all[6] }));
}
function firstDay() {   // the first day you recorded anything
  const m = memo(); if (m.first) return m.first;
  let f = S.start;
  [S.logs, S.weights, S.food, S.neck, S.sleep, S.checks, S.breaks, S.pain, S.steps].forEach(o => Object.keys(o || {}).forEach(d => { if (d < f) f = d; }));
  (S.acts || []).forEach(a => { if (a.d < f) f = a.d; });
  return (m.first = f);
}
function bossWins() {
  const m = memo(); if (m.wins) return m.wins;
  const out = []; for (let w = calWeek(firstDay()); w <= calWeek(today()); w++) if (bossOf(w).won) out.push(w);
  return (m.wins = out);
}
function activeOn(p, d) { const s = progState(p.id); return !!(s && s.start && d >= s.start && diffDays(d, s.start) < p.days && !(s.stopped && d >= s.stopped)); }
function shields() {   // shield balance + the days it saved
  const m = memo(); if (m.sh) return m.sh;
  const res = { bal: 0, used: {} }, t = today();
  const starts = PROGRAMS.map(p => progState(p.id)).filter(s => s && s.start).map(s => s.start).sort();
  if (starts.length) {
    let bal = 1;
    for (let d = starts[0]; d <= t; d = addDays(d, 1)) {
      if (d > starts[0] && calWeek(d) !== calWeek(addDays(d, -1)) && bossOf(calWeek(d) - 1).won) bal = Math.min(MAX_SHIELDS, bal + 1);
      if (d < t && bal > 0 && PROGRAMS.some(p => activeOn(p, d) && !keptSt(dayStatus(p, d)))) { bal--; res.used[d] = 1; }
    }
    res.bal = bal;
  }
  return (m.sh = res);
}
const okDay = (p, d) => keptSt(dayStatus(p, d)) || !!shields().used[d];
function bossSheet() {
  const w = calWeek(today()), b = bossOf(w), sh = shields(), i = bossIx(b);
  sheet(`<div class="center"><div class="bs-art ${b.won ? 'won' : ''}" style="--bc:${BOSS_C[i]}"><img src="img/boss/${i}.webp" alt=""></div><h3 class="sh-t">${b.name}</h3><p class="small">${b.sub}</p></div>
    <div class="callout">${ic('target')}<span>هزّمه قبل يوم ${nice(b.end)}: خلّص الـ 3 أهداف. المهام اللي بتساعدك ظاهرة في مهام النهارده.</span></div>
    <div class="list-plain">${b.goals.map(g => `<div class="r"><span class="k">${g.ok ? '✅' : '⬜'} ${g.label}</span><span class="v ltr">${Math.min(g.v, g.n)} / ${g.n}</span></div>`).join('')}</div>
    <h3 style="margin-top:14px">الجايزة</h3><p class="small" style="margin-top:0"><span class="ltr">+${BOSS_XP} XP</span> • ودرع أول الأسبوع الجاي.</p>
    <h3>الدروع: ${sh.bal} من ${MAX_SHIELDS}</h3><p class="small" style="margin-top:0">لو فوّت يوم في أي برنامج، الدرع بيحميه لوحده والستريك بيكمّل. بتبدأ بدرع واحد.</p>
    <p class="small">الزعماء اللي هزمتهم: <b class="ltr">${bossWins().length}</b></p>
    <button class="btn" data-close>تمام</button>`);
}

// ================================================================== TITLES + STATS (attributes)
const TITLES = [['all66', 'اتولد من جديد'], ['boss12', 'محدش يقدر عليه'], ['boss4', 'صياد الزعماء'], ['r50', 'مبيوقفش'], ['r33', 'نص الطريق'], ['p_posture30', 'رقبة حديد'], ['p_walk30', 'المشّاء'],
  ['p_sleep21', 'سيد النوم'], ['p_fuel14', 'وقوده نضيف'], ['r21', 'العادة بتتبني'], ['r7', 'أسبوع حديد'], ['r1', 'بدأ الرحلة'], ['first', 'أول خطوة']];
const CLASSES = () => [L2('محارب', 'Warrior'), L2('عدّاء', 'Runner'), L2('حارس', 'Guardian'), L2('حكيم', 'Sage'), L2('فارس', 'Knight')];   // your class follows your strongest stat
const playerTitle = () => { const t = TITLES.find(([id]) => S.trophies && S.trophies[id]); return t ? t[1] : 'لسه بادئ'; };
function attrs(s) {
  const lv = (p, k) => { const l = 1 + Math.floor(p / k); return { l, f: (p % k) / k }; };
  return [['القوة', 'dumbbell', lv(s.sets + s.prs * 5, 25)], ['التحمّل', 'walk', lv(s.moveMin + s.stepDays * 30, 120)], ['الانضباط', 'target', lv(s.keptAll * 2 + s.reports * 3 + s.weighDays + s.bosses * 5, 10)],
    ['الصحة', 'food', lv(s.proteinDays + s.waterDays + s.sleepDays + s.nosugarDays, 5)], ['الوضعية', 'shield', lv(s.neckDays * 2 + s.breakDays + s.coolDays, 4)]];
}
function gameStats() {   // extra numbers for XP, attributes, trophies
  const c = k => Object.keys(S[k] || {});
  const neckDays = c('neck').filter(d => S.neck[d]).length, sleepDays = c('sleep').filter(d => S.sleep[d] >= 7).length;
  const breakDays = c('breaks').filter(d => S.breaks[d] >= 3).length, painDays = c('pain').length;
  const chk = c('checks'), nosugarDays = chk.filter(d => S.checks[d].nosugar).length, noscreenDays = chk.filter(d => S.checks[d].noscreen).length;
  let keptAll = 0, perfectAll = 0; const prog = {};
  PROGRAMS.forEach(p => { const ps = progStats(p); keptAll += ps.kept; perfectAll += ps.perfect; prog[p.id] = ps; });
  const sets = Object.values(S.logs).reduce((t, l) => t + Object.values(l.ex || {}).reduce((a, arr) => a + arr.filter(x => x.d).length, 0), 0);
  const moveMin = Object.keys(S.logs).reduce((t, d) => t + (S.logs[d].cardio ? (+S.logs[d].cardioMin || 20) : 0), 0) + (S.acts || []).reduce((t, a) => t + (+a.min || 0), 0);
  const coolDays = Object.values(S.logs).filter(l => l.cool).length, weighDays = Object.keys(S.weights).length;
  const waterDays = Object.keys(S.food || {}).filter(d => foodOf(d).w >= waterTarget()).length, stepDays = Object.keys(S.steps || {}).filter(d => S.steps[d] >= STEPS_GOAL).length;
  const bosses = bossWins().length, shieldsUsed = Object.keys(shields().used).length, chests = Object.keys(S.chests || {}).length;
  const breakXP = c('breaks').reduce((t, d) => t + Math.min(3, +S.breaks[d] || 0), 0) * BREAK_XP;
  const xp = neckDays * NECK_XP + sleepDays * 15 + breakXP + painDays * 5 + nosugarDays * 10 + noscreenDays * 10 + keptAll * 30 + perfectAll * 20 + bosses * BOSS_XP + stepDays * 15 + chests * CHEST_XP;
  return { bosses, chests, shieldsUsed, neckDays, sleepDays, breakDays, painDays, nosugarDays, noscreenDays, keptAll, perfectAll, prog, sets, moveMin, coolDays, weighDays, waterDays, stepDays, gxp: xp };
}

// ================================================================== ANIMATION HELPERS
function burst(n = 80) {   // confetti-like particles in the app colors
  try {
    const c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    c.className = 'fx'; c.width = W * dpr; c.height = H * dpr; document.body.appendChild(c);
    const x = c.getContext('2d'); x.scale(dpr, dpr);
    const cols = ['#4a9dff', '#3ad6ff', '#eaf2ff', '#ffc24a', '#8a5cff'];
    const ps = Array.from({ length: n }, () => ({ x: W / 2, y: H * .42, vx: (Math.random() - .5) * 11, vy: -Math.random() * 11 - 3, s: 3 + Math.random() * 5, c: cols[Math.random() * cols.length | 0], r: Math.random() * 6, vr: (Math.random() - .5) * .3 }));
    const t0 = performance.now();
    const f = t => {
      const k = (t - t0) / 1400; x.clearRect(0, 0, W, H);
      ps.forEach(p => { p.vy += .32; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.globalAlpha = Math.max(0, 1 - k); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .6); x.restore(); });
      if (k < 1) requestAnimationFrame(f); else c.remove();
    };
    requestAnimationFrame(f);
  } catch (e) { /* no canvas */ }
}
const ANIM = {};   // last value of each animated bar/ring/number, so they move from where they were
function animateIn() {
  const nx = $('#app .qrow:not(.done) .qbtn'); if (nx) nx.classList.add('nudge');   // the next task's button says "tap me" now and then
  $$('[data-w][data-k]').forEach(el => { const v = ANIM[el.dataset.k]; if (v != null) { el.style.transition = 'none'; el.style.width = v + '%'; } });
  $$('[data-off][data-k]').forEach(el => { const v = ANIM[el.dataset.k]; if (v != null) { el.style.transition = 'none'; el.setAttribute('stroke-dashoffset', v); } });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $$('[data-w]').forEach(el => { el.style.transition = ''; el.style.width = el.dataset.w + '%'; if (el.dataset.k) ANIM[el.dataset.k] = +el.dataset.w; });
    $$('[data-off]').forEach(el => { el.style.transition = ''; el.setAttribute('stroke-dashoffset', el.dataset.off); if (el.dataset.k) ANIM[el.dataset.k] = +el.dataset.off; });
    $$('[data-count]').forEach(el => {
      const k = el.dataset.k, to = +el.dataset.count, from = k && ANIM[k] != null ? ANIM[k] : 0, t0 = performance.now();
      if (k) ANIM[k] = to;
      if (from === to) { el.textContent = to; return; }
      const step = t => { const q = Math.min(1, (t - t0) / 700); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - q, 3))); if (q < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }));
}

// ================================================================== HOME (today's quests)
let lastDone = { d: '', ids: new Set() };
let qDay = null, homeDay = null, showDone = false;   // the day the home tasks show (null = today)
function questRow(q, justDone) {
  const pct = q.prog != null ? Math.min(100, Math.round(q.prog * 100)) : null;
  return `<div class="qrow ${q.done ? 'done' : ''} ${justDone ? 'pop' : ''}" data-qrow="${q.id}">${justDone ? '<i class="qclear">CLEAR</i>' : ''}
    <span class="qic">${q.done ? ic('check') : ic(q.icon)}</span>
    <div class="qmain"><b>${q.title}</b><small>${nr(q.sub)}</small>${pct != null && !q.done ? `<div class="qbar"><i data-k="q-${q.id}" data-w="${pct}" style="width:0"></i></div>` : ''}</div>
    ${q.minus || q.undo ? `<button class="qmini" data-qminus="${q.id}" aria-label="${q.undo ? 'تراجع' : 'أقل'}">${ic(q.undo ? 'undo' : 'minus')}</button>` : ''}
    ${q.btn ? `<button class="qbtn ${q.done ? 'ghost' : ''}" data-q="${q.id}">${q.btn}</button>` : ''}</div>`;
}
function vToday() {
  const t = today(), d = homeDay = qDay && qDay < t && diffDays(t, qDay) <= 6 ? qDay : t, past = d !== t;
  const w = progWeek(t), s = stats(), qs = todaysQuests(d), nDone = qs.filter(q => q.done).length;
  if (lastDone.d !== d) lastDone = { d, ids: new Set(qs.filter(q => q.done).map(q => q.id)) };
  const just = new Set(qs.filter(q => q.done && !lastDone.ids.has(q.id)).map(q => q.id));
  lastDone.ids = new Set(qs.filter(q => q.done).map(q => q.id));
  if (just.size) buzz();
  const shb = shields().bal;
  const power = s.level * 100 + attrs(s).reduce((a, x) => a + x[2].l, 0) * 25;
  let h = `<div class="stage" style="--rc:${s.rank[3]}">
    <button class="st-crest st-hero" id="heroTap" aria-label="الرحلة">${BOLT1}${heroArt(rankIx(s.rank), s.rank[3], true)}${[0, 1, 2, 3, 4, 5].map(k => `<i class="st-mote" style="--k:${k}"></i>`).join('')}<span class="st-badge">${rankBadge(s.rank, 'xs')}</span></button>
    <div class="st-info"><span class="st-title">${playerTitle()}</span>
      <b class="st-lv ltr"><small>LV</small>${s.level}</b>
      <span class="st-cp">${ic('bolt')}${L2('القوة', 'Power')} <b class="ltr" data-k="cp" data-count="${power}">${power}</b></span>
      <span class="st-pills"><span class="hud-pill fire f${s.streak >= 4 ? 3 : s.streak >= 2 ? 2 : s.streak >= 1 ? 1 : 0}" title="ستريك">${ic('flame')}<b data-k="hst" data-count="${s.streak}">${s.streak}</b></span><span class="hud-pill shd" title="دروع">${ic('shield')}<b>${shb}</b></span></span></div>
    <div class="st-xp"><span class="hxp"><i data-k="hxp" data-w="${Math.round(s.into / s.need * 100)}" style="width:0"></i></span>
      <span class="pc-xp"><span class="ltr">${s.into} / ${s.need} XP</span><span>${L2('للمستوى', 'to LV')} <span class="ltr">${s.level + 1}</span></span></span></div></div>`;
  if (!past && painAlert(t)) h += painCard();
  const gt = !past && currentType(t), hero = !!(gt && !realWorkout(t));
  if (hero) {
    const plan = sessionPlan(t);
    const gxp = setsPlanned(t) * XP.set + 3 * XP.step + XP.full;
    h += `<button class="gymhero" data-go="workout" style="--bg-img:url(img/scene/0.webp)">
      <span class="gh-tag">${ic('bolt')}${started(t) ? L2('كمّل المهمة الرئيسية', 'Continue main quest') : L2('المهمة الرئيسية', 'Main quest')}</span><span class="gh-xp"><span class="ltr">+${gxp} XP</span></span>
      <span class="gh-row"><span class="gh-t"><b class="en">${LABEL[gt]}</b><span>${plan.length} تمارين • حوالي 60 دقيقة</span></span><span class="gh-go">${ic('play')}</span></span></button>`;
  }
  if (weekOf(t) < 1) h += `<p class="small center" style="margin:10px 0 0">برنامج الجيم بيبدأ ${nice(S.start)}</p>`;
  // quests
  const allDone = nDone === qs.length;
  h += `<div class="qcard"><div class="qhead2"><div><span class="kick">QUESTS</span><h3>${past ? 'مهام ' + nice(d) : L2('مهام اليوم', 'Daily quests')}</h3>
      <small>${allDone ? ic('check') + L2('كلها خلصت! عاش', 'All cleared!') : past ? L2('بتسجّل ليوم فات', 'Logging a past day') : ic('clock') + `<span id="qTimer">${timeLeft()}</span>`}</small></div>
      <b class="qcount ltr"><span>${nDone}</span>/${qs.length}</b></div>
    <div class="qsegs">${qs.map((q, k) => `<i class="${k < nDone ? 'on' : ''} ${k === nDone - 1 && just.size ? 'new' : ''}"></i>`).join('')}</div>
    ${past ? '' : (() => { const op = !!(S.chests || {})[d], rd = allDone && !op;
      return `<button class="chest ${op ? 'open' : rd ? 'ready' : ''}" id="chestBtn"><span class="ch-ic">${CHEST}</span>
        <span class="ch-t"><b>${op ? L2('الصندوق اتفتح', 'Chest opened') : L2('صندوق المكافأة', 'Reward chest')}</b><small>${op ? L2('صندوق جديد بكرة', 'A new chest tomorrow') : rd ? L2('جاهز! دوس وافتحه', 'Ready! Tap to open') : L2(`خلّص كل المهام • ${nDone}/${qs.length}`, `Clear all quests • ${nDone}/${qs.length}`)}</small></span>
        <span class="ch-xp ltr">${op ? ic('check') : ''}+${CHEST_XP} XP</span></button>`; })()}
    ${past ? `<div class="qpast">${ic('edit')}<span>${nice(d)}</span><button class="iconbtn" id="qPrev" ${diffDays(t, d) >= 6 ? 'disabled' : ''} aria-label="اليوم اللي قبله">${ic('back')}</button><button class="iconbtn" id="qNext" aria-label="اليوم اللي بعده">${ic('chev')}</button><button id="qToday">${L2('النهارده', 'Today')}</button></div>` : ''}
    ${qs.filter(q => (!q.done || just.has(q.id)) && !(hero && q.id === 'move')).map(q => questRow(q, just.has(q.id))).join('')}
    ${(() => { const dn = qs.filter(q => q.done && !just.has(q.id)); return dn.length ? `<button class="qfold" id="qFold">${ic('check')}<span>خلصت ${dn.length}</span>${ic(showDone ? 'up' : 'down')}</button>${showDone ? dn.map(q => questRow(q)).join('') : ''}` : ''; })()}
    ${past ? '' : `<button class="qlate" id="qPrev">${ic('cal')}${L2('نسيت تسجّل امبارح؟', 'Forgot to log yesterday?')}</button>`}</div>`;
  { // quiet rows: boss of the week, running programs, Thursday message
    h += bossBanner(t); const rows = [];
    activePrograms().forEach(p => { const ps = progStats(p); rows.push(mrow(`data-go="prog:${p.id}"`, p.icon, p.name, `${ps.day} / ${p.days}`, `style="background:url(img/scene/${PROG_ART[p.id]}.webp) center 20%/cover;color:transparent"`)); });
    if (!past && parseD(d).getDay() === 4) rows.push(mrow('data-go="progress" data-ptab="week"', 'msg', 'ابعت متابعة الأسبوع', '+30 XP'));
    if (rows.length) h += `<div class="menu">${rows.join('')}</div>`;
  }
  h += actsBlock(d);
  if (s.workouts >= 1 && !S.cloud && (!S.lastBackup || diffDays(t, S.lastBackup) >= 14))
    h += `<div class="note warn"><span class="ic">${ic('save')}</span><span>بقالك أسبوعين من غير نسخة</span><button class="go" id="backupNow">احفظ</button></div>`;
  h += `<div class="morelinks"><button class="tlink" data-go="log">${ic('cal')}السجل</button><button class="tlink" id="addAct">${ic('plus')}سجّل نشاط</button>${!past && !currentType(d) ? `<button class="tlink" data-pick="${rotation(w)[0]}">${ic('dumbbell')}تمرين جيم إضافي</button>` : ''}</div>`;
  return h;
}
const CHEST = `<svg class="chestsvg" viewBox="0 0 64 58" aria-hidden="true">
  <ellipse cx="32" cy="54" rx="26" ry="3.5" fill="rgba(0,0,0,.35)"/>
  <rect x="6" y="25" width="52" height="28" rx="4" fill="#2b1f73"/><rect x="6" y="25" width="52" height="9" fill="#3a2b96"/>
  <rect x="6" y="25" width="52" height="28" rx="4" fill="none" stroke="#ffc24a" stroke-width="3"/><rect x="27" y="25" width="10" height="28" fill="#ffc24a"/>
  <g class="ch-lid"><path d="M6 26V18C6 11 11 6 18 6h28c7 0 12 5 12 12v8z" fill="#3d2ca3"/><path d="M10 18c0-5 4-8 9-8h26c5 0 9 3 9 8" fill="none" stroke="#6f5cff" stroke-width="2" opacity=".7"/>
    <path d="M6 26V18C6 11 11 6 18 6h28c7 0 12 5 12 12v8z" fill="none" stroke="#ffc24a" stroke-width="3"/><rect x="27" y="6" width="10" height="20" fill="#ffc24a"/></g>
  <rect class="ch-gem" x="25.5" y="22" width="13" height="13" rx="3" fill="#7fe0ff" stroke="#fff" stroke-width="1.5"/></svg>`;
function openChest() {   // the chest shakes, the lid flies open, light pours out, +50 XP
  const d = today(); S.chests = S.chests || {}; if (S.chests[d]) return;
  S.chests[d] = 1; save();
  const m = document.createElement('div'); m.className = 'modal scene chestscene';
  m.innerHTML = `${bolts(2)}<div class="mbox big"><div class="lvup" style="--rc:#ffc24a"><i class="pillar"></i>${RUNES}<span class="bigchest">${CHEST}<i class="ch-light"></i></span></div>
    <div class="mtt">${L2('صندوق المكافأة!', 'REWARD CHEST!')}</div><div class="ch-gain ltr">+${CHEST_XP} XP</div><div class="mss">${L2('خلّصت كل مهام النهارده. كده الأبطال بيعملوا.', 'Every daily quest cleared. That is how heroes do it.')}</div>
    <button class="btn">${L2('خد المكافأة', 'Collect')}</button></div>`;
  document.body.appendChild(m);
  sound('chest'); buzz([20, 60, 20, 60, 20]);
  setTimeout(() => { m.classList.add('opened'); aura(100, '#ffc24a'); sound('level'); buzz([60, 40, 120]); }, RM.matches ? 0 : 1150);
  m.querySelector('.btn').addEventListener('click', () => { m.remove(); render(true); });
}
function timeLeft() {   // time until today's quests reset at midnight
  const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0);
  const mins = Math.max(0, Math.round((m - n) / 60000)), hh = Math.floor(mins / 60), mm = mins % 60;
  return hh ? L2(`فاضل ${hh} س ${mm} د`, `${hh}h ${mm}m left`) : L2(`فاضل ${mm} دقيقة`, `${mm}m left`);
}
let qTimerInt = null;
function weighSheet(d) {
  sheet(`<h3 class="sh-t">${d === today() ? 'وزن النهارده' : 'وزن ' + nice(d)}</h3><p class="small">الصبح بعد الحمام وقبل الأكل</p>
    <div class="winput"><input id="wq" inputmode="decimal" placeholder="—" value="${S.weights[d] != null ? S.weights[d] : ''}"><button class="btn" id="wqs">حفظ</button></div>
    ${S.weights[d] != null ? `<button class="tlink muted" id="wqd" style="width:100%;justify-content:center">${ic('trash')}امسح الوزن ده</button>` : ''}`, (m, close) => {
    const del = m.querySelector('#wqd'); if (del) del.addEventListener('click', () => { delete S.weights[d]; save(); close(); render(true); });
    const inp = m.querySelector('#wq'); setTimeout(() => inp.focus(), 250);
    m.querySelector('#wqs').addEventListener('click', () => {
      const v = num(inp.value); if (v == null || v < 30 || v > 300) return toast('اكتب رقم صح');
      S.weights[d] = v; save(); close(); render(true);
    });
  });
}
function chipsSheet(title, sub, vals, cur, onPick, fmtv = v => v) {
  sheet(`<h3 class="sh-t">${title}</h3><p class="small">${sub}</p><div class="pills big">${vals.map(v => `<button data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}"><span class="ltr">${fmtv(v)}</span></button>`).join('')}</div>
    ${cur != null ? '<button class="btn ghost" id="chClear">امسح</button>' : ''}`, (m, close) => {
    m.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => { onPick(+b.dataset.v); close(); render(true); }));
    const cl = m.querySelector('#chClear'); if (cl) cl.addEventListener('click', () => { onPick(null); close(); render(true); });
  });
}
function doQuest(id, d) {
  const toggle = k => withUndo((recOf('checks')[d] || {})[k] ? 'اتلغى' : 'اتسجّل ✓', () => { const c = recOf('checks'); c[d] = c[d] || {}; c[d][k] = !c[d][k]; }), past = d < today();
  ({
    workout: () => past ? toast('التمرين بيتسجّل في يومه') : go('workout'),
    walk: () => actSheet(d, 'walk'),
    neck: () => past ? (recOf('neck')[d] = 1, save(), render(true)) : startRoutine(neckKey(d), () => { recOf('neck')[d] = 1; save(); go('today'); }, 'today'),
    break: () => { const plus = () => { const b = recOf('breaks'); b[d] = (+b[d] || 0) + 1; save(); }; if (past) { plus(); render(true); } else startRoutine('break', () => { plus(); go('today'); }, 'today'); },
    steps: () => stepsSheet(d),
    protein: () => foodSheet(d),
    water: () => withUndo('+250 مل مية', () => { foodRec(d).water = (+foodRec(d).water || 0) + 250; }),
    weigh: () => weighSheet(d),
    sleep: () => chipsSheet(past ? 'نوم ليلة ' + nice(addDays(d, -1)) : 'نمت كام ساعة امبارح؟', 'الهدف 7 ساعات أو أكتر', [4, 5, 5.5, 6, 6.5, 7, 7.5, 8, 9], recOf('sleep')[d], v => { if (v == null) delete S.sleep[d]; else S.sleep[d] = v; save(); }),
    pain: () => chipsSheet(past ? 'ألم رقبتك يوم ' + nice(d) : 'ألم رقبتك النهارده', '0 = مفيش ألم • 10 = أسوأ ألم', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], recOf('pain')[d], v => { if (v == null) delete S.pain[d]; else S.pain[d] = v; save(); }),
    nosugar: () => toggle('nosugar'),
    noscreen: () => toggle('noscreen'),
  })[QUESTS[id] ? QUESTS[id](d).act : id]();
}
BIND.today = () => {
  const d = homeDay || today();
  $$('[data-q]').forEach(b => b.addEventListener('click', () => doQuest(b.dataset.q, d)));
  $$('[data-qminus]').forEach(b => b.addEventListener('click', () => undoQuest(b.dataset.qminus, d)));
  const qp = $('#qPrev'); if (qp) qp.addEventListener('click', () => { qDay = addDays(d, -1); render(true); });
  const qn = $('#qNext'); if (qn) qn.addEventListener('click', () => { const n = addDays(d, 1); qDay = n >= today() ? null : n; render(true); });
  const qt = $('#qToday'); if (qt) qt.addEventListener('click', () => { qDay = null; render(true); });
  const qf = $('#qFold'); if (qf) qf.addEventListener('click', () => { showDone = !showDone; render(true); });
  $$('[data-pick]').forEach(b => b.addEventListener('click', () => { getLog(d).w = b.dataset.pick; save(); go('workout'); }));
  const bc = $('#bossCard'); if (bc) bc.addEventListener('click', bossSheet);
  const bk = $('#backupNow'); if (bk) bk.addEventListener('click', exportData);
  const ht = $('#heroTap'); if (ht) ht.addEventListener('click', () => {
    if (RM.matches) return go('trophies');
    if (ht.classList.contains('power')) return;
    ht.classList.add('power'); const st = ht.closest('.stage'); if (st) st.classList.add('shake');
    const r = ht.getBoundingClientRect(); sparkle(r.left + r.width / 2, r.top + r.height * .42, 18); sound('coin'); buzz([20, 30, 50]);
    setTimeout(() => go('trophies'), 560);
  });
  // the boss took damage since you last looked: the card gets hit
  const bb = $('.bossban'); if (bb) {
    const w = calWeek(today()), b = bossOf(w); S.bossHp = S.bossHp || {}; const prev = S.bossHp[w];
    if (prev != null && b.hp < prev && !RM.matches) {
      ANIM.bosshp = prev;
      setTimeout(() => { bb.classList.add('hit'); bb.insertAdjacentHTML('beforeend', `<b class="bb-dmg ltr">-${prev - b.hp}%</b>`); sound('slam'); buzz([30, 20, 60]); }, 650);
    }
    if (prev !== b.hp) { S.bossHp[w] = b.hp; save(); }
  }
  const cb = $('#chestBtn'); if (cb) cb.addEventListener('click', () => {
    if (cb.classList.contains('ready')) openChest(); else if (!cb.classList.contains('open')) { buzz(); toast(L2('خلّص كل المهام الأول', 'Clear all quests first')); }
  });
  clearInterval(qTimerInt); qTimerInt = setInterval(() => { const el = $('#qTimer'); if (!el) { clearInterval(qTimerInt); return; } el.textContent = timeLeft(); }, 30000);
  const po = $('#painOk'); if (po) po.addEventListener('click', () => { S.painAck = today(); save(); render(true); });
  bindActs(d);
};

// ================================================================== PROGRAM PAGE
function vProg(id) {
  const p = PROGRAMS.find(x => x.id === id); if (!p) return vJourney();
  const st = progState(id), on = isActive(id), ps = progStats(p), d = today();
  let h = `${backTo('trophies:programs', 'البرامج')}
    <div class="phero" style="--c1:${p.c[0]};--c2:${p.c[1]}"><div class="ph-art" style="background-image:url(img/scene/${PROG_ART[p.id]}.webp)"></div><h1>${p.name}</h1><div class="small ltr">${p.en}</div>
    ${on ? `<div class="pday"><b data-count="${ps.day}">0</b><span>من ${p.days} يوم</span></div><div class="qbar light"><i data-w="${Math.round(ps.day / p.days * 100)}" style="width:0"></i></div>
      <div class="pstats"><span>${ic('flame')}${ps.streak} ورا بعض</span><span>${ic('check')}${ps.kept} يوم اتحسب</span><span>${ic('bolt')}${ps.perfect} مثالي</span></div>` : ''}</div>
    ${on ? '' : `<div class="callout">${ic('info')}<span>${p.rule}. فاتك يوم؟ عادي، بس القاعدة: <b>متفوّتش يومين ورا بعض</b>.</span></div>`}
    <details class="acc"><summary><span class="ico">${ic('info')}</span>${on ? 'القواعد والعلم' : 'ليه البرنامج ده؟ (العلم)'}<span class="chev">${ic('chev')}</span></summary><div class="in">
    ${on ? `<p style="margin:0 0 8px"><b>${p.rule}.</b> فاتك يوم؟ عادي، بس متفوّتش يومين ورا بعض.</p>` : ''}<p style="margin:0">${p.desc}</p>
    <p class="small" style="margin:10px 0 0"><b>المصادر:</b> ${p.src}</p>
    <p class="small" style="margin:6px 0 0">اليوم بيتحسب من اللي سجّلته فعلًا: التمرين لما تخلّص نص المجموعات، والروتين لما تعمل أكتر من نصه بالعداد.</p></div></details>`;
  if (!on) h += `<h2>كل يوم هتعمل</h2><div class="qcard">${p.quests.map(q => { const x = QUESTS[q](d);
    return `<div class="qrow"><span class="qic">${ic(x.icon)}</span><div class="qmain"><b>${x.title}</b><small>${nr(x.sub)}</small></div></div>`; }).join('')}</div>`;
  if (on) {
    const yd = addDays(d, -1);
    if (yd >= st.start && !keptSt(dayStatus(p, yd)) && shields().used[yd]) h += `<div class="note info"><span class="ic">${ic('shield')}</span><span>امبارح فاتك، بس الدرع حماه 🛡️ والستريك مكمّل.</span></div>`;
    else if (yd >= st.start && !keptSt(dayStatus(p, yd))) h += `<div class="note warn"><span class="ic">${ic('flame')}</span><span>امبارح ما اتحسبش. النهارده لازم يتحسب عشان متفوّتش يومين!</span></div>`;
    h += `<h2>مهام البرنامج النهارده</h2><div class="qcard">${p.quests.map(q => questRow(Object.assign({ id: q }, QUESTS[q](d)))).join('')}</div>`;
  }
  if (st && st.start) {
    h += `<h2>اللوحة</h2><div class="board" style="--cols:${p.days > 40 ? 11 : 7}">`;
    for (let i = 0; i < p.days; i++) {
      const dd = addDays(st.start, i), raw = dd > d || (st.stopped && dd > st.stopped) ? 'future' : dayStatus(p, dd), stt = raw !== 'future' && !keptSt(raw) && shields().used[dd] ? 'shield' : raw;
      h += `<i class="b-${stt} ${dd === d ? 'now' : ''}" title="${dd}">${i + 1}</i>`;
    }
    h += `</div><div class="legend"><span><i class="b-perfect"></i>مثالي</span><span><i class="b-kept"></i>اتحسب</span><span><i class="b-partial"></i>ناقص</span><span><i class="b-missed"></i>فات</span><span><i class="b-shield"></i>درع</span></div>`;
  }
  if (on) h += `<div class="row2"><button class="tlink muted" id="pRestart">${ic('undo')}ابدأ من اليوم 1</button><button class="tlink muted" id="pStop">${ic('x')}وقّف البرنامج</button></div>`;
  else h += `<button class="btn" id="pStart" style="background:linear-gradient(135deg,${p.c[0]},${p.c[1]})">${ic('play')}${st && st.start ? 'ابدأ من جديد' : 'ابدأ البرنامج'}</button>`;
  return h;
}
BIND.trophies = () => {
  fillPhotos();
  $$('[data-outfit]').forEach(b => b.addEventListener('click', () => {   // wear an outfit (or go back to the rank form)
    const i = +b.dataset.outfit;
    if (i >= 0 && !outfitOpen(i)) { buzz(); toast(L2(OUTFITS[i].need[0], OUTFITS[i].need[1])); return; }
    S.outfit = i < 0 ? null : i; save();
    const r = b.getBoundingClientRect(); sparkle(r.left + r.width / 2, r.top + r.height / 3, 14); sound('coin'); buzz([20, 30]);
    render(true);
  }));
};
BIND.prog = id => {
  const d = today();
  $$('[data-q]').forEach(b => b.addEventListener('click', () => doQuest(b.dataset.q, d)));
  const ps = $('#pStart'); if (ps) ps.addEventListener('click', () => { startProgram(id); burst(); toast('يلا بينا! اليوم 1 🚀'); render(); scrollTop(0); });
  const prs = $('#pRestart'); if (prs) prs.addEventListener('click', async () => { if (await ask('تبدأ البرنامج من اليوم 1؟ اللوحة هتبدأ من جديد.', { yes: 'ابدأ من الأول' })) { startProgram(id); toast('يلا من الأول! اليوم 1 🚀'); render(); scrollTop(0); } });
  const pst = $('#pStop'); if (pst) pst.addEventListener('click', () => withUndo('البرنامج اتوقف', () => stopProgram(id)));
};

// ================================================================== JOURNEY TAB (rank, title, attributes, programs, trophies)
function vJourney(sub) {
  const s = stats(), got = TROPHIES.filter(t => S.trophies && S.trophies[t[0]]).length, nextRank = RANKS.find(r => r[0] > s.level);
  const back = (t, right = '') => backTo('trophies', 'الرحلة') + header(t, right);
  if (sub === 'programs') return back('البرامج') + `<p class="small" style="margin-top:-4px">اختار تحدي وابدأ وقت ما تحب. ممكن أكتر من واحد مع بعض.</p>` + PROGRAMS.map(p => {
    const st = progState(p.id), on = isActive(p.id), ps = progStats(p);
    const state = on ? `اليوم ${ps.day} من ${p.days}${ps.streak ? ` • ${ic('flame', 'ic-s')}${ps.streak}` : ''}` : st && st.done ? 'خلّصته ✓' : st && st.stopped ? 'متوقف' : `${p.days} يوم`;
    return `<button class="progcard art ${on ? 'on' : ''}" data-go="prog:${p.id}" style="--c1:${p.c[0]};--c2:${p.c[1]};--art:url(img/scene/${PROG_ART[p.id]}.webp)"><span class="pe">${ic(p.icon)}</span>
      <span class="pci"><b>${p.name}</b><small>${state}</small>${on ? `<span class="qbar"><i data-w="${Math.round(ps.day / p.days * 100)}" style="width:0"></i></span>` : ''}</span>
      <span class="pgo">${on ? ic('chev') : 'ابدأ'}</span></button>`;
  }).join('');
  if (sub === 'cups') {
    const tro = t => { const on = S.trophies && S.trophies[t[0]], i = TROPHY_IC[t[0]] || 'trophy';
      return `<div class="trophy hex ${on ? 'on' : ''}" style="--tc:${TROPHY_COL[i] || '#ffc24a'}"><div class="ti"><i class="hx">${on ? ic(i) : '<b>?</b>'}</i></div><b>${on ? t[2] : '???'}</b><span>${t[3]}</span></div>`; };
    const earned = TROPHIES.filter(t => S.trophies && S.trophies[t[0]]), locked = TROPHIES.filter(t => !(S.trophies && S.trophies[t[0]]));
    return back('الكؤوس', `<span class="chip">${got} / ${TROPHIES.length}</span>`) + `<div class="tprog"><span>${L2(`فتحت ${got} من ${TROPHIES.length} إنجاز`, `You unlocked ${got} of ${TROPHIES.length} achievements`)}</span><div class="xpbar"><i data-w="${Math.round(got / TROPHIES.length * 100)}" style="width:0"></i></div></div>` + (earned.length ? `<div class="tgrid">${earned.map(tro).join('')}</div>` : '')
      + `<h2>الجاي</h2><div class="tgrid">${locked.map(tro).join('')}</div>`;
  }
  if (sub === 'stats') return back('قدراتك') + `<div class="card attrs">${attrs(s).map(([n, i, a]) => `<div class="attr"><span class="ai">${ic(i)}</span><b>${n}</b>
    <div class="abar"><i data-w="${Math.round(a.f * 100)}" style="width:0"></i></div><span class="alv">LV <span data-count="${a.l}">0</span></span></div>`).join('')}</div>
    <p class="small center">بتزيد من اللي بتعمله بجد: التمرين والمشي والأكل والنوم والرقبة.</p>`;
  if (sub === 'outfits') {
    const cur = curOutfit() == null ? -1 : curOutfit();
    const card = (i, src, name, color, open, need) => `<button class="of ${open ? '' : 'lock'} ${cur === i ? 'on' : ''}" data-outfit="${i}" style="--rc:${color}"><span class="of-pic"><img src="${src}" alt="" loading="lazy" decoding="async">
      ${open ? '' : `<span class="rg-lock">${ic('lock')}</span>`}${cur === i ? `<em class="of-on">${L2('لابسه', 'Wearing')}</em>` : ''}</span>
      <span class="of-t"><b>${name}</b><small>${open ? (cur === i ? L2('لابسه دلوقتي', 'Wearing now') : L2('دوس عشان تلبسه', 'Tap to wear')) : `${ic('lock')}${need}`}</small></span></button>`;
    return back(L2('الأزياء', 'Outfits')) + `<p class="small" style="margin-top:-4px">${L2('كل زي بيتفتح بإنجاز. اختار اللي بطلك يلبسه.', 'Each outfit unlocks with an achievement. Pick what your hero wears.')}</p><div class="ofgrid">`
      + card(-1, `img/hero/${rankIx(s.rank)}.webp`, L2('شكل الرتبة', 'Rank form'), s.rank[3], true, '')
      + OUTFITS.map((o, i) => card(i, `img/outfit/${i}.webp`, L2(o.ar, o.en), o.c, outfitOpen(i), L2(o.need[0], o.need[1]))).join('') + '</div>';
  }
  if (sub === 'ranks') return back('الرتب') + `<p class="small" style="margin-top:-4px">${L2('بطلك بيتطوّر مع كل رتبة. اتمرّن عشان تفتح الشكل الجاي.', 'Your hero evolves with every rank. Train to unlock the next form.')}</p><div class="rgal">${RANKS.map((r, j) => {
    const got = s.level >= r[0], cur = r[1] === s.rank[1];
    return `<div class="rg ${got ? 'got' : 'lock'} ${cur ? 'cur' : ''}" style="--rc:${r[3]}"><div class="rg-pic">${heroArt(j, r[3])}${got ? '' : `<span class="rg-lock">${ic('lock')}</span>`}</div>
      <div class="rg-t">${rankBadge(r, 'xs')}<span><b>${r[2]}</b><small class="ltr">LV ${r[0]}</small></span></div></div>`; }).join('')}</div>`;
  if (sub === 'xp') return back('إزاي تجمع XP') + `<div class="card">${[['كل مجموعة', 10], ['الإحماء • المشي • الإطالات', 20], ['تمرين كامل', 100], ['رقم قياسي', 25],
    ['روتين الرقبة أو الضهر', 50], ['كل استراحة وضعية (لحد 3 في اليوم)', 10], ['مجموعة تسخين', 5], ['نوم 7 ساعات', 15], ['يوم اتحسب في برنامج', 30], ['يوم مثالي', 20], ['هزيمة زعيم الأسبوع', 150], [L2('صندوق المكافأة (كل مهام اليوم)', 'Reward chest (all daily quests)'), 50], ['يوم 7,000 خطوة', 15], ['أي نشاط: كل 3 دقايق', 2],
    ['تسجيل الوزن', 10], ['هدف البروتين', 20], ['هدف المية', 10], ['المقاسات', 50], ['صورة تقدّم', 20], ['رسالة الأسبوع', 30]].map(([a, b]) => `<div class="xprow"><span>${a}</span><b>+${b}</b></div>`).join('')}</div>`;
  const act = activePrograms().length, top = attrs(s).reduce((a, x) => x[2].l > a[2].l ? x : a);
  const at = attrs(s), cls = CLASSES()[Math.max(0, at.findIndex(x => x[0] === top[0]))], power = s.level * 100 + at.reduce((a, x) => a + x[2].l, 0) * 25;
  const nm = (S.profile && S.profile.name) || s.rank[2];
  return header('الرحلة') + `<div class="hcard" style="--rc:${s.rank[3]}"><span class="kick">HERO CARD</span>
    <div class="hc-portrait hc-hero">${BOLT1}${heroArt(rankIx(s.rank), s.rank[3], true)}<button class="hc-outfit" data-go="trophies:outfits">${ic('layers')}${L2('الأزياء', 'Outfits')}</button>${[0, 1, 2, 3, 4, 5].map(k => `<i class="st-mote" style="--k:${k}"></i>`).join('')}
      <span class="hc-badge">${rankBadge(s.rank, 'sm')}</span><span class="hc-rname">${s.rank[2]}</span></div>
    <div class="hc-name"><b>${esc(nm)}</b><span>«${playerTitle()}»</span></div>
    <div class="hc-stats"><span><small>RANK</small><b style="color:${s.rank[3]}">${s.rank[1]}</b></span><span><small>LEVEL</small><b data-k="lv" data-count="${s.level}">0</b></span><span><small>STREAK</small><b>${s.streak}</b></span></div>
    <div class="xpbar"><i data-w="${Math.round(s.into / s.need * 100)}" style="width:0"></i></div>
    <div class="xpt"><span class="ltr">${s.into} / ${s.need} XP</span>${nextRank ? ` • الرتبة ${nextRank[1]} عند مستوى ${nextRank[0]}` : ' • أعلى رتبة'}</div>
    <div class="hc-info">${[[L2('الكلاس', 'Class'), cls], [L2('اليوم', 'Day'), `<span class="ltr">${diffDays(today(), firstDay()) + 1}</span>`], [L2('الوزن', 'Weight'), s.latest != null ? `<span class="ltr">${fmt(s.latest)} kg</span>` : '—'],
      [L2('القوة', 'Power'), `<span class="ltr">${power}</span>`], [L2('الهدف', 'Target'), S.profile && S.profile.goal12 ? `<span dir="auto">${esc(S.profile.goal12)}</span>` : '—'], [L2('الكؤوس', 'Trophies'), `<span class="ltr">${got} / ${TROPHIES.length}</span>`]]
      .map(([a, b]) => `<span><small>${a}</small><b>${b}</b></span>`).join('')}</div>
    <button class="stat5" data-go="trophies:stats">${attrs(s).map(([n, i, a]) => `<span><i>${ic(i)}</i><b class="ltr">${a.l}</b><small>${n}</small></span>`).join('')}</button></div>
    <div class="menu">${mrow('data-go="trophies:programs"', 'target', 'البرامج', act ? `${act} شغالة` : '')}${mrow('data-go="trophies:cups"', 'trophy', 'الكؤوس', `${got} / ${TROPHIES.length}`)}
    ${mrow('data-go="trophies:stats"', 'chart', 'قدراتك', `${top[0]} • LV ${top[2].l}`)}${mrow('data-go="trophies:ranks"', 'layers', 'الرتب', `${s.rank[1]} • ${s.rank[2]}`)}${mrow('data-go="trophies:outfits"', 'user', L2('الأزياء', 'Outfits'), `<span class="ltr">${OUTFITS.filter((o, i) => outfitOpen(i)).length} / ${OUTFITS.length}</span>`)}${mrow('data-go="trophies:xp"', 'bolt', 'إزاي تجمع XP')}</div>`;
}

// ------------------------------------------------------------------ week control (repeat a week, the program waits for you)
const isRepeat = d => calWeek(d) >= 1 && weekOf(d) >= 1 && weekOf(d) === weekOf(addDays(d, -7));
function weekSheet() {
  const d = today(), cw = calWeek(d);
  if (cw < 1) return toast('البرنامج لسه مبدأش');
  const k = diffDays(d, S.start) % 7, thisStart = addDays(d, -k), nextStart = addDays(thisStart, 7), w = progWeek(d);
  sheet(`<h3 class="sh-t">أسبوع ${w} من 12</h3>
    <p class="small">البرنامج بيخلص يوم ${nice(programEnd())}. لو أسبوع فاتك أو كان صعب، كرره بدل ما تتنقل للأصعب.</p>
    <button class="btn" id="repNext">${ic('undo')}كرر الأسبوع ده الأسبوع الجاي</button>
    ${w > 1 ? `<button class="btn ghost" id="repBack">${ic('back')}فاتني الأسبوع اللي فات: ارجع أسبوع من النهارده</button>` : ''}
    ${(S.shifts || []).length ? `<button class="btn ghost" id="repUndo">${ic('x')}الغي آخر تكرار</button>` : ''}`, (m, close) => {
    const done = msg => { save(); close(); toast(msg); render(true); };
    m.querySelector('#repNext').addEventListener('click', () => { (S.shifts = S.shifts || []).push({ from: nextStart, days: 7 }); done('الأسبوع الجاي هيبقى أسبوع ' + w + ' تاني'); });
    const rb = m.querySelector('#repBack'); if (rb) rb.addEventListener('click', () => { (S.shifts = S.shifts || []).push({ from: thisStart, days: 7 }); done('رجعنا أسبوع ' + (w - 1)); });
    const ru = m.querySelector('#repUndo'); if (ru) ru.addEventListener('click', () => { S.shifts.pop(); done('اتلغى'); });
  });
}

// ------------------------------------------------------------------ protein & water (quick taps, estimates)
const FOODS = [['egg', 'بيضة', 6], ['chicken', 'صدر فراخ 100 جم', 31], ['areesh', 'جبنة قريش 100 جم', 14], ['greek', 'زبادي يوناني كوباية', 17],
  ['tuna', 'علبة تونة', 25], ['meat', 'لحمة أو كفتة 100 جم', 26], ['fish', 'سمك 100 جم', 22], ['milk', 'كوباية لبن أو رايب', 8],
  ['yogurt', 'زبادي عادي', 5], ['foul', 'طبق فول', 13], ['lentil', 'طبق عدس', 18], ['bread', 'رغيف بلدي', 8]];
const proteinTarget = () => num(String(S.profile && S.profile.protein || '').replace(/[^\d.]/g, '')) || 150;
const waterTarget = () => { const v = num(String(S.profile && S.profile.water || '').replace(/[^\d.]/g, '')); return v ? (v < 20 ? v * 1000 : v) : 3000; };
function foodOf(d) { const f = (S.food || {})[d] || {}; const items = f.items || []; return { items, p: items.reduce((t, x) => t + (+x.p || 0), 0), w: +f.water || 0 }; }
function foodRec(d) { S.food = S.food || {}; return S.food[d] || (S.food[d] = { items: [], water: 0 }); }
function foodSheet(d) {
  const draw = m => {
    const f = foodOf(d);
    m.querySelector('#fsum').innerHTML = `<b class="ltr">${f.p} / ${proteinTarget()} جم</b> ${f.p >= proteinTarget() ? '✅' : ''}`;
    m.querySelector('#flist').innerHTML = f.items.length ? f.items.map(x => `<div class="actrow"><b>${esc(x.n)}</b><span class="ltr">+${x.p} g</span><button class="iconbtn" data-delf="${x.id}">${ic('x')}</button></div>`).join('')
      : '<p class="small center">لسه مسجلتش حاجة النهارده</p>';
    m.querySelectorAll('[data-delf]').forEach(b => b.addEventListener('click', () => { const r = foodRec(d); r.items = r.items.filter(x => x.id !== b.dataset.delf); save(); draw(m); }));
  };
  const add = (m, n, p) => { foodRec(d).items.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n, p }); save(); draw(m); toast('+' + p + ' جم بروتين'); };
  sheet(`<h3 class="sh-t">${d === today() ? 'بروتين النهارده' : 'بروتين ' + nice(d)}</h3><div id="fsum" class="small"></div>
    <p class="small">دوس على اللي أكلته (الأرقام تقريبية):</p>
    <div class="foods">${FOODS.map(([k, n, p]) => `<button data-food="${k}"><b>${n}</b><span class="ltr">+${p} g</span></button>`).join('')}</div>
    <div class="field"><input class="wide" id="fname" placeholder="حاجة تانية (اختياري)"><input id="fgr" inputmode="numeric" placeholder="جم" style="width:80px"><button class="btn sm" id="fadd">${ic('plus')}</button></div>
    <h3 style="margin-top:12px">اللي سجّلته</h3><div id="flist"></div>
    <button class="btn" data-close>تمام</button>`, (m, close) => {
    draw(m);
    m.querySelectorAll('[data-food]').forEach(b => b.addEventListener('click', () => { const x = FOODS.find(f => f[0] === b.dataset.food); add(m, x[1], x[2]); }));
    m.querySelector('#fadd').addEventListener('click', () => {
      const p = Math.round(num(m.querySelector('#fgr').value) || 0);
      if (p < 1 || p > 200) return toast('اكتب الجرامات صح');
      add(m, m.querySelector('#fname').value.trim() || 'بروتين', p); m.querySelector('#fgr').value = ''; m.querySelector('#fname').value = '';
    });
    m.addEventListener('click', e => { if (e.target === m) render(true); });
    m.querySelector('[data-close]').addEventListener('click', () => render(true));
  });
}

// ------------------------------------------------------------------ log: everything you did, day by day
let logQ = '', logN = 21;
function dayLines(d, q) {   // what happened on a day, as rows (gym first)
  const L = [], l = S.logs[d], ql = q.toLowerCase();
  const exMatch = k => { const e = exInfo(k); return !q || (e.name || '').toLowerCase().includes(ql) || (e.ar || '').includes(q); };
  if (l) {
    const ks = Object.keys(l.ex || {}).filter(k => (l.ex[k] || []).some(x => x.d) && exMatch(k));
    if (ks.length || (!q && (l.warm || l.cardio || l.cool))) {
      if (!q) L.push(`<div class="lg-h">${ic('dumbbell')}<b>${l.w ? en(LABEL[l.w] || l.w) : 'جيم'}</b><span>${ks.reduce((t, k) => t + l.ex[k].filter(x => x.d).length, 0)} مجموعات</span></div>`);
      ks.forEach(k => {
        const e = exInfo(k), sets = l.ex[k].filter(x => x.d).map(x => esc((x.kg ? x.kg + '×' : '') + (x.r || '?'))).join(' · ');
        L.push(`<button class="lg-ex" data-go="exi:${k}"><span class="lg-top"><span class="en">${esc(e.name)}</span>${EX[k] ? lvChip(k) : ''}</span><span class="ltr">${sets}</span></button>`);
      });
      if (!q && l.cardio) L.push(`<div class="lg-r">${ic('walk')}<span>تريدميل</span><b class="ltr">${l.cardioMin || cardioFor(progWeek(d))[0]} min</b></div>`);
    }
  }
  if (q) return L;
  (S.acts || []).filter(a => a.d === d).forEach(a => { const t = ACTS.find(x => x[0] === a.type) || ACTS[ACTS.length - 1]; L.push(`<div class="lg-r">${ic(t[2])}<span>${a.name ? esc(a.name) : t[1]}</span><b class="ltr">${a.min} min</b></div>`); });
  if (recOf('neck')[d]) L.push(`<div class="lg-r">${ic('shield')}<span>روتين الرقبة</span><b>${ic('check')}</b></div>`);
  if (+recOf('breaks')[d]) L.push(`<div class="lg-r">${ic('user')}<span>استراحات وضعية</span><b>${recOf('breaks')[d]}</b></div>`);
  if (S.weights[d] != null) L.push(`<div class="lg-r">${ic('scale')}<span>الوزن</span><b class="ltr">${S.weights[d]} kg</b></div>`);
  const f = foodOf(d);
  if (f.p) L.push(`<div class="lg-r">${ic('food')}<span>بروتين</span><b class="ltr">${Math.round(f.p)} g</b></div>`);
  if (f.w) L.push(`<div class="lg-r">${ic('drop')}<span>مية</span><b class="ltr">${fmt(f.w / 1000)} L</b></div>`);
  if (stepsOf(d)) L.push(`<div class="lg-r">${ic('walk')}<span>خطوات</span><b class="ltr">${kfmt(stepsOf(d))}</b></div>`);
  if (recOf('sleep')[d]) L.push(`<div class="lg-r">${ic('moon')}<span>نوم</span><b class="ltr">${recOf('sleep')[d]} h</b></div>`);
  const ch = recOf('checks')[d] || {};
  if (ch.nosugar) L.push(`<div class="lg-r">${ic('check')}<span>من غير سكريات</span><b>${ic('check')}</b></div>`);
  return L;
}
function logDays() {
  const set = new Set([...Object.keys(S.logs), ...Object.keys(S.weights), ...(S.acts || []).map(a => a.d), ...Object.keys(S.food || {}), ...Object.keys(S.neck || {}),
    ...Object.keys(S.sleep || {}), ...Object.keys(S.steps || {}), ...Object.keys(S.checks || {}), ...Object.keys(S.breaks || {})]);
  return [...set].filter(d => d <= today()).sort().reverse();
}
function logList() {
  const days = logDays().map(d => [d, dayLines(d, logQ)]).filter(x => x[1].length);
  if (!days.length) return `<div class="empty">${ic(logQ ? 'search' : 'cal')}<p>${logQ ? 'مفيش أيام فيها التمرين ده' : 'لسه مفيش حاجة متسجلة'}</p></div>`;
  const cw = calWeek(today());
  let h = '', lastW = null;
  if (logQ) h += `<p class="small">${days.length} ${days.length === 1 ? 'يوم' : 'أيام'}</p>`;
  days.slice(0, logN).forEach(([d, L]) => {
    const w = calWeek(d);
    if (w !== lastW) { lastW = w; h += `<h2>${w === cw ? 'الأسبوع ده' : w === cw - 1 ? 'الأسبوع اللي فات' : (cw - w) + ' أسابيع فاتت'}</h2>`; }
    h += `<div class="card lg-day"><div class="lg-d"><b>${nice(d)}</b>${d === today() ? '<span class="tag">النهارده</span>' : ''}</div>${L.join('')}</div>`;
  });
  if (days.length > logN) h += `<button class="btn ghost" id="logMore">اعرض أقدم</button>`;
  return h;
}
function vLog() {
  return `${backTo('progress', 'تقدّمي')}${header('السجل')}
    <div class="lg-search">${ic('search')}<input id="logQ" type="search" placeholder="دوّر على تمرين… مثلاً leg press" value="${esc(logQ)}" autocomplete="off"></div>
    <div id="logList">${logList()}</div>`;
}
BIND.log = () => {
  const inp = $('#logQ'), list = $('#logList');
  const bindList = first => {   // the first time, render() already wired the links
    if (!first) list.querySelectorAll('[data-go]').forEach(el => el.addEventListener('click', () => go(el.dataset.go)));
    const m = $('#logMore'); if (m) m.addEventListener('click', () => { logN += 21; list.innerHTML = logList(); bindList(); });
  };
  bindList(true);
  inp.addEventListener('input', () => { logQ = inp.value.trim(); logN = 21; list.innerHTML = logList(); bindList(); });
};

// ------------------------------------------------------------------ strength history
function exHistory(k) {
  return Object.keys(S.logs).sort().map(d => {
    const done = ((S.logs[d].ex || {})[k] || []).filter(x => x.d);
    if (!done.length) return null;
    const kgs = done.map(x => num(x.kg)).filter(x => x != null);
    return { d, kg: kgs.length ? Math.max(...kgs) : null, reps: done.map(x => x.r || '?').join('/') };
  }).filter(Boolean);
}
function lineChart(vs, h = 100, small = false) {
  if (vs.length < 2) return '';
  const mn = Math.min(...vs) - .5, mx = Math.max(...vs) + .5, W = 320, H = h;
  const pts = vs.map((v, i) => [i / (vs.length - 1) * W, H - (v - mn) / (mx - mn) * H]);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const last = pts[pts.length - 1];
  return `<div class="chart ${small ? 'spark' : ''}"><svg viewBox="0 -8 ${W} ${H + 16}" preserveAspectRatio="none">
    <defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--acc-text)" stop-opacity=".22"/><stop offset="1" style="stop-color:var(--acc-text)" stop-opacity="0"/></linearGradient>
    </defs>
    ${small ? '' : `<path d="${line} L${W} ${H + 8} L0 ${H + 8} Z" fill="url(#cg)"/>`}
    <path d="${line}" fill="none" style="stroke:var(--acc-text)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    <circle cx="${last[0]}" cy="${last[1]}" r="${small ? 4 : 5}" style="fill:var(--acc-text);stroke:var(--surface)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg></div>`;
}
function pStrength() {
  const keys = [...new Set(Object.values(S.logs).flatMap(l => Object.keys(l.ex || {})))].filter(k => exHistory(k).length);
  if (!keys.length) return `<div class="empty">${ic('dumbbell')}<b>لسه مفيش تمارين متسجلة</b><span>بعد أول تمرين هتشوف هنا قوتك بتزيد إزاي في كل تمرين.</span></div>`;
  const rows = keys.map(k => { const hs = exHistory(k), kgs = hs.map(x => x.kg).filter(x => x != null); return { k, hs, kgs, last: hs[hs.length - 1].d }; })
    .sort((a, b) => a.last < b.last ? 1 : -1);
  return `<p class="small">أعلى وزن في كل جلسة. دوس على أي تمرين تشوف التفاصيل.</p>` + rows.map(({ k, hs, kgs }) => {
    const e = exInfo(k), first = kgs[0], best = kgs.length ? Math.max(...kgs) : null;
    return `<button class="strow" data-go="exi:${k}">${e.img ? `<img loading="lazy" decoding="async" src="${img(e.img)}" alt="">` : `<span class="th">${ic('dumbbell')}</span>`}
      <span class="stx"><b class="ltr">${esc(e.name)}</b><small>${best != null ? `<span class="ltr">${fmt(first)} → ${fmt(best)} kg</span>` : 'وزن الجسم'} • ${hs.length} ${hs.length === 1 ? 'جلسة' : hs.length <= 10 ? 'جلسات' : 'جلسة'}</small></span>
      <span class="stc">${kgs.length >= 2 ? lineChart(kgs, 40, true) : ''}</span></button>`;
  }).join('');
}
// Rank per exercise = how far your estimated 1-rep max has come since your first session.
// e1RM = weight x (1 + reps / 30) (Epley 1985; reps capped at 12, where the estimate is still good).
// Milestones: ACSM 2009 reports ~40% average strength gain for untrained people, so B (+40%) = the typical beginner gain; S = doubled.
const EXR = [['E', 1, '#7a84a8'], ['D', 1.1, '#35d49a'], ['C', 1.2, '#4fb3ff'], ['B', 1.4, '#9d7bff'], ['A', 1.6, '#ffb43d'], ['S', 2, '#ff4d6d'], ['SS', 2.5, '#d84dff'], ['SSS', 3, '#ffd43a']];
const e1rm = (kg, r) => { kg = num(kg); r = num(r); return kg != null && kg > 0 && r > 0 ? kg * (1 + Math.min(r, 12) / 30) : null; };
function exRank(k) {
  const m = memo(); m.xr = m.xr || {}; if (k in m.xr) return m.xr[k];
  const days = Object.keys(S.logs).sort().map(d => { const es = ((S.logs[d].ex || {})[k] || []).filter(x => x.d).map(x => e1rm(x.kg, x.r)).filter(Boolean); return es.length ? Math.max(...es) : null; }).filter(Boolean);
  let res = null;
  if (days.length) {
    const base = days[0], best = Math.max(...days), q = best / base; let i = 0;
    EXR.forEach((x, j) => { if (q >= x[1] - 1e-9) i = j; });
    const nx = EXR[i + 1] ? { r: EXR[i + 1], e: base * EXR[i + 1][1] } : null;
    if (nx) nx.kg = Math.ceil(nx.e / (1 + 10 / 30) / 2.5) * 2.5;   // the weight that gets you there in sets of 10
    res = { i, r: EXR[i], base, best, next: nx, pct: nx ? Math.max(0, Math.min(100, Math.round((best - base * EXR[i][1]) / (nx.e - base * EXR[i][1]) * 100))) : 100 };
  }
  return (m.xr[k] = res);
}
const xrHex = (L, c, cls = '') => `<i class="xrhex ${cls}" style="--c:${c}"><b style="font-size:${[1, 1, .72, .55][L.length]}em">${L}</b></i>`;
const xrChip = k => { const r = exRank(k); return r ? `<i class="xrchip" style="--c:${r.r[2]}">${xrHex(r.r[0], r.r[2], 'xs')}${L2('رتبتك', 'Rank')}</i>` : ''; };
function exRankCard(k) {
  const r = exRank(k); if (!r) return '';
  return `<div class="exrank" style="--c:${r.r[2]}">${xrHex(r.r[0], r.r[2], 'lg')}<div class="xr-t"><small>${L2('رتبتك في التمرين ده', 'Your rank on this exercise')}</small>
    <b>${r.next ? L2(`الرتبة ${r.next.r[0]}: <span class="ltr">${fmt(r.next.kg)} kg × 10</span>`, `Rank ${r.next.r[0]}: <span class="ltr">${fmt(r.next.kg)} kg × 10</span>`) : L2('أعلى رتبة! SSS', 'Top rank! SSS')}</b>
    <div class="xr-bar"><i style="width:${r.pct}%"></i></div><span>${L2('أقصى وزن مقدّر لمرة واحدة', 'Estimated 1-rep max')}: <b class="ltr">${fmt(Math.round(r.best))} kg</b> • ${L2('البداية', 'start')} <span class="ltr">${fmt(Math.round(r.base))} kg</span> (<span class="ltr">+${Math.round((r.best / r.base - 1) * 100)}%</span>)</span></div>
    <div class="xr-row">${EXR.map((x, j) => xrHex(x[0], x[2], j === r.i ? 'cur' : j < r.i ? 'on' : '')).join('')}</div>
    <p class="xr-src">${L2('الحساب: الوزن × (1 + العدات ÷ 30) لأقوى مجموعة (معادلة Epley). المبتدئ بيزيد قوته في المتوسط حوالي 40% (ACSM 2009)، فـ B = المكسب الطبيعي للمبتدئ، وS = قوتك اتضاعفت.',
      'How: weight × (1 + reps ÷ 30) for your best set (Epley formula). Beginners gain about 40% strength on average (ACSM 2009), so B = the normal beginner gain and S = doubled strength.')}</p></div>`;
}
function rankBanner(k, r, wait = 0) {   // a quick banner when one exercise ranks up
  setTimeout(() => {
    const el = document.createElement('div'); el.className = 'rkban'; el.style.setProperty('--c', r.r[2]);
    el.innerHTML = `${xrHex(r.r[0], r.r[2], 'md')}<span><small>RANK UP</small><b class="ltr">${esc(exInfo(k).name)}</b></span><em class="ltr">${EXR[r.i - 1] ? EXR[r.i - 1][0] : ''} → ${r.r[0]}</em>`;
    document.body.appendChild(el); sound('rankup'); buzz([20, 40, 60]);
    setTimeout(() => el.classList.add('out'), 2700); setTimeout(() => el.remove(), 3100);
  }, wait);
}
function strengthCard(k) {
  const hs = exHistory(k); if (!hs.length) return '';
  const kgs = hs.map(x => x.kg).filter(x => x != null);
  return `<h2>تقدّمك في التمرين ده</h2><div class="card">${kgs.length >= 2 ? lineChart(kgs) : ''}
    <div class="list-plain flat">${hs.slice().reverse().slice(0, 10).map(x => `<div class="r"><span class="k">${nice(x.d)}</span><span class="v ltr">${x.kg != null ? fmt(x.kg) + ' kg × ' : ''}${esc(x.reps)}</span></div>`).join('')}</div></div>`;
}

// ------------------------------------------------------------------ neck trend
function neckCard() {
  const days = Object.keys(S.logs).sort().filter(d => S.logs[d].neck).slice(-28);
  const wk = Object.keys(S.weekly).map(Number).sort((a, b) => a - b).map(w => num(S.weekly[w].neck)).filter(x => x != null);
  if (!days.length && !wk.length) return `<h2>الرقبة</h2><div class="empty">${ic('shield')}<b>لسه مفيش بيانات</b><span>كل تمرين بيسألك عن رقبتك، وهنا هتشوف بتتحسن ولا لأ.</span></div>`;
  const cnt = c => days.filter(d => S.logs[d].neck === c).length;
  const score = c => ({ g: 1, y: 2, r: 3 }[c]);
  const half = Math.floor(days.length / 2), avg = a => a.reduce((t, d) => t + score(S.logs[d].neck), 0) / (a.length || 1);
  let trend = '';
  if (days.length >= 6) { const a = avg(days.slice(0, half)), b = avg(days.slice(half)); trend = b < a - .15 ? '📉 بتتحسن' : b > a + .15 ? '📈 بتزيد، قولّي' : '➖ ثابتة'; }
  return `<h2>الرقبة</h2><div class="card">
    <div class="neckdots">${days.map(d => `<i class="n-${S.logs[d].neck}" title="${d}"></i>`).join('')}</div>
    <div class="necksum"><span>🟢 ${cnt('g')}</span><span>🟡 ${cnt('y')}</span><span>🔴 ${cnt('r')}</span>${trend ? `<b>${trend}</b>` : ''}</div>
    ${wk.length >= 2 ? `<div class="small" style="margin-top:8px">تقييمك كل خميس (من 10):</div>${lineChart(wk, 60)}` : ''}</div>`;
}

// ------------------------------------------------------------------ activities (walk, football, swim... with minutes)
function actsBlock(d) {
  const list = (S.acts || []).filter(a => a.d === d);
  if (!list.length) return '';
  return `<h2>${d === today() ? 'نشاط النهارده' : 'نشاط ' + nice(d)}</h2>${list.map(a => `<div class="actrow"><button class="actedit" data-editact="${a.id}">${ic((ACTS.find(x => x[0] === a.type) || ACTS[5])[2])}
    <b>${esc(actName(a))}</b><span class="ltr">${a.min} min</span>${ic('edit', 'muted')}</button><button class="iconbtn" data-delact="${a.id}" aria-label="مسح">${ic('x')}</button></div>`).join('')}`;
}
function bindActs(d) {
  const b = $('#addAct'); if (b) b.addEventListener('click', () => actSheet(d));
  $$('[data-editact]').forEach(x => x.addEventListener('click', () => { const a = (S.acts || []).find(y => y.id === x.dataset.editact); if (a) actSheet(d, null, a); }));
  $$('[data-delact]').forEach(x => x.addEventListener('click', () => {
    withUndo('اتمسح النشاط', () => { S.acts = S.acts.filter(a => a.id !== x.dataset.delact); });
  }));
}
function actSheet(d, preset, ed) {
  let type = ed ? ed.type : preset || 'walk', min = ed ? ed.min : 45;
  sheet(`<h3 class="sh-t">${ed ? 'عدّل النشاط' : 'سجّل نشاط'}</h3><p class="small">كل 3 دقايق = 2 XP (لحد 100 XP في اليوم)</p>
    <div class="pills" id="atype">${ACTS.map(([v, l, i]) => `<button data-v="${v}" class="${v === type ? 'on' : ''}">${ic(i)}${l}</button>`).join('')}</div>
    <div class="field col" id="aname" style="display:${type === 'other' ? '' : 'none'}"><label>اسم النشاط</label><input class="wide" id="anameIn" value="${ed && ed.name ? esc(ed.name) : ''}" placeholder="مثلًا: تنس، يوجا..."></div>
    <div class="small" style="margin-top:12px">كام دقيقة؟</div>
    <div class="pills" id="amin">${[15, 30, 45, 60, 90, 120].map(v => `<button data-v="${v}" class="${v === min ? 'on' : ''}"><span class="ltr">${v}</span></button>`).join('')}</div>
    <div class="picker" style="margin-top:10px"><div class="l">أو اكتب الدقايق</div><input id="aminIn" inputmode="numeric" value="${min}">
    <div class="pm"><button data-astep="-5">${ic('minus')}</button><button data-astep="5">${ic('plus')}</button></div></div>
    <button class="btn" id="aSave">${ic('check')}حفظ</button>`, (m, close) => {
    const minIn = m.querySelector('#aminIn');
    const pick = (box, v) => m.querySelectorAll(box + ' button').forEach(b => b.classList.toggle('on', b.dataset.v === String(v)));
    m.querySelectorAll('#atype button').forEach(b => b.addEventListener('click', () => {
      type = b.dataset.v; pick('#atype', type); m.querySelector('#aname').style.display = type === 'other' ? '' : 'none';
    }));
    m.querySelectorAll('#amin button').forEach(b => b.addEventListener('click', () => { minIn.value = b.dataset.v; pick('#amin', b.dataset.v); }));
    m.querySelectorAll('[data-astep]').forEach(b => b.addEventListener('click', () => {
      minIn.value = Math.max(5, (num(minIn.value) || 0) + +b.dataset.astep); pick('#amin', minIn.value);
    }));
    minIn.addEventListener('input', () => pick('#amin', minIn.value));
    m.querySelector('#aSave').addEventListener('click', () => {
      const v = Math.round(num(minIn.value) || 0);
      if (v < 1 || v > 600) return toast('اكتب عدد دقايق صح');
      const a = { id: ed ? ed.id : Date.now().toString(36), d: ed ? ed.d : d, type, min: v };
      if (type === 'other') a.name = m.querySelector('#anameIn').value.trim() || 'نشاط';
      S.acts = ed ? S.acts.map(x => x.id === ed.id ? a : x) : (S.acts || []).concat([a]); save(); close(); render(true);
    });
  });
}

// ------------------------------------------------------------------ add an exercise to today's workout
function addExSheet(d) {
  let n = 3;
  const inPlan = sessionPlan(d).map(it => it.k);
  const lib = byLevel(Object.keys(EX).filter(k => !inPlan.includes(k)));
  sheet(`<h3 class="sh-t">أضف تمرين للنهارده</h3>
    <div class="small">عدد المجموعات</div>
    <div class="pills" id="xn">${[2, 3, 4].map(v => `<button data-v="${v}" class="${v === n ? 'on' : ''}"><span class="ltr">${v}</span></button>`).join('')}</div>
    <div class="field"><label>العدات</label><input id="xreps" value="10–12" style="width:120px"></div>
    <h3 style="margin-top:14px">من مكتبة التمارين</h3>
    <div class="searchbox">${ic('search')}<input id="xq" placeholder="دوّر على تمرين..."></div>
    <div class="exlist">${lib.map(k => isOpenEx(k) ? `<button class="exrow" data-add="${k}"><img loading="lazy" decoding="async" src="${img(EX[k].img)}" alt=""><div class="n"><b>${EX[k].name}</b><span>${EX[k].ar}</span><span class="lvrow">${lvChip(k)}</span></div><span class="addic">${ic('plus')}</span></button>`
      : `<button class="exrow locked" data-locked="${k}"><img loading="lazy" decoding="async" src="${img(EX[k].img)}" alt=""><div class="n"><b>${EX[k].name}</b><span>${EX[k].ar}</span><span class="lvrow">${lvChip(k)}${lockChip(k)}</span></div><span class="addic">${ic('lock')}</span></button>`).join('')}</div>
    <h3 style="margin-top:14px">أو تمرين باسم من عندك</h3>
    <div class="field"><input class="wide" id="xname" placeholder="مثلًا: Hip Abduction Machine"><button class="btn sm" id="xcustom">${ic('plus')}أضف</button></div>`, (m, close) => {
    m.querySelectorAll('#xn button').forEach(b => b.addEventListener('click', () => {
      n = +b.dataset.v; m.querySelectorAll('#xn button').forEach(x => x.classList.toggle('on', x === b));
    }));
    const add = k => {
      const reps = (m.querySelector('#xreps').value.trim() || '10–12').replace(/-/g, '–');
      const l = getLog(d); if (!l.w) l.w = currentType(d);
      l.extra = (l.extra || []).concat([{ k, n, reps }]); save(); close(); render(true); toast('اتضاف للتمارين');
    };
    m.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => add(b.dataset.add)));
    m.querySelectorAll('[data-locked]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.locked; buzz([20, 40, 20]); bump(b.querySelector('.lock')); toast(L2(`بيفتح في رتبة ${lockRank(k)[1]} (مستوى ${UNLOCK[lvOf(k)]})`, `Opens at rank ${lockRank(k)[1]} (level ${UNLOCK[lvOf(k)]})`)); }));
    m.querySelector('#xq').addEventListener('input', e => {
      const q = e.target.value.trim().toLowerCase();
      m.querySelectorAll('[data-add]').forEach(b => { const x = EX[b.dataset.add]; b.style.display = !q || (x.name + ' ' + x.ar).toLowerCase().includes(q) ? '' : 'none'; });
    });
    m.querySelector('#xcustom').addEventListener('click', () => {
      const name = m.querySelector('#xname').value.trim();
      if (!name) return toast('اكتب اسم التمرين');
      const k = 'c_' + name.toLowerCase().replace(/\s+/g, '_').replace(/[^\w؀-ۿ_]/g, '').slice(0, 40);
      S.custom = S.custom || {}; S.custom[k] = name;
      add(k);
    });
  });
}

// ------------------------------------------------------------------ WORKOUT (one step at a time)
const CELEB = new Set();   // workout-finished confetti, once per day per open
let restEnd = 0, restTotal = 60, restInt = null, animInt = null, tsInt = null;
function stopTimers() { clearInterval(restInt); clearInterval(animInt); clearInterval(playInt); clearInterval(tsInt); restEnd = 0; }
function exitSheet(d) {
  sheet(`<h3 class="sh-t">توقف التمرين؟</h3><p class="small">اللي سجّلته محفوظ. تقدر تكمّل في أي وقت النهارده.</p>
    <button class="btn" data-close>${ic('play')}كمّل التمرين</button>
    <button class="btn ghost" id="pauseW">${ic('pause')}وقّف دلوقتي وارجع</button>
    <button class="btn ghost danger" id="cancelW2">${ic('trash')}إلغاء التمرين ومسح اللي اتسجّل</button>`, (m, close) => {
    m.querySelector('#pauseW').addEventListener('click', () => { close(); go('workout'); });
    m.querySelector('#cancelW2').addEventListener('click', async () => { if (await cancelWorkout(d)) { close(); go('workout', { top: true }); } });
  });
}
function howSheet(k) {
  const e = EX[k];
  sheet(`<h3 class="sh-t ltr" style="text-align:right">${e.name}</h3><p class="small">${e.ar} • ${e.muscles}</p>
    <div class="howrow"><img loading="lazy" decoding="async" src="${img(e.img)}" alt=""><img loading="lazy" decoding="async" src="${img(e.img, 1)}" alt=""></div>
    <h3>الطريقة</h3><ol class="steps-ol">${e.steps.map(x => `<li>${nr(x)}</li>`).join('')}</ol>
    <h3 style="color:var(--bad)">تجنّب</h3><ul class="steps-ol">${e.avoid.map(x => `<li>${x}</li>`).join('')}</ul>
    ${e.neck ? `<div class="callout">${ic('shield')}<span>${e.neck}</span></div>` : ''}
    <button class="btn ghost" data-close>تمام</button>`);
}
function swapSheet(d, it) {
  const log = getLog(d), cur = it.k, orig = it.orig, swapped = cur !== orig, target = swapped ? orig : (ALT[orig] || null);
  if (!target) return toast('مفيش بديل للتمرين ده');
  const e = EX[target], done = (log.ex[cur] || []).some(x => x.d);
  sheet(`<h3 class="sh-t">${swapped ? 'ترجع للتمرين الأصلي؟' : 'الجهاز مشغول؟ اعمل ده بداله'}</h3>
    <div class="altcard"><img loading="lazy" decoding="async" src="${img(e.img)}" alt=""><div><b class="ltr" style="display:block;text-align:right">${e.name}</b><span class="small">${e.ar}</span>
    <div class="small">${e.muscles}</div></div></div>
    <p class="small">نفس عدد المجموعات والعدات: ${nr(it.s)}</p>
    ${done ? '<div class="callout">' + ic('info') + '<span>سجّلت مجموعات في التمرين الحالي. لو بدّلت، المجموعات دي هتفضل محسوبة.</span></div>' : ''}
    <button class="btn" id="doSwap">${ic('swap')}${swapped ? 'رجّع ' + en(e.name) : 'بدّل لـ ' + en(e.name)}</button>
    <button class="btn ghost" data-close>لأ، خليه</button>`, (m, close) => {
    m.querySelector('#doSwap').addEventListener('click', () => {
      log.swap = log.swap || {};
      if (swapped) delete log.swap[orig]; else log.swap[orig] = target;
      if (!log.w) log.w = currentType(d);
      save(); close(); stopTimers(); render(); scrollTop(0);
    });
  });
}
function wuPlan(it, steps, i, base) {
  if (it.bw) return [];
  const area = k => UPPER_KEYS.includes(k) ? 'u' : 'l';
  const first = !steps.slice(0, i).some(x => x.id === 'ex' && area(x.it.k) === area(it.k));
  const kg = p => base ? `<span class="ltr">${fmt(Math.max(2.5, Math.round(base * p / 2.5) * 2.5))} kg</span>` : (p < .6 ? 'وزن خفيف' : 'وزن متوسط');
  return first ? [`10 عدات • ${kg(.5)}`, `5 عدات • ${kg(.7)}`] : [`8 عدات • ${kg(.5)}`];
}
function vFlow(arg) {
  const d = today(), i = +arg, steps = flowSteps(d), st = steps[i], w = progWeek(d);
  if (!st) return vToday();
  const log = getLog(d); if (!log.w) log.w = currentType(d);
  let h = `<div class="ftop"><button class="x" id="exitW" aria-label="خروج">${ic('x')}</button>
    <div class="segs">${steps.map((s, j) => `<i class="${j === i ? 'cur' : stepDone(s, log) ? 'on' : ''}"></i>`).join('')}</div>
    <span class="fcount">${Math.min(i + 1, steps.length - 1)}/${steps.length - 1}</span></div>`;

  if (st.id === 'neck') {
    return h + `<h1>رقبتك عاملة إيه؟</h1><p class="small">قيّم الألم النهارده من 0 لـ 10</p>
      <button class="choice" data-neck="g"><span class="dot" style="background:var(--ok)">${nr('0–4')}</span><span><b>كويسة</b><small>تمرين عادي</small></span></button>
      <button class="choice" data-neck="y"><span class="dot" style="background:var(--warn)">${nr('5–6')}</span><span><b>فيها شوية ألم</b><small>نص الوزن في تمارين الجزء العلوي</small></span></button>
      <button class="choice" data-neck="r"><span class="dot" style="background:var(--bad)">${nr('7–10')}</span><span><b>وجعاني</b><small>مشي وإطالة بس • ${xpT(60)} على القرار الذكي</small></span></button>`;
  }
  const undoBar = mark => log[mark] ? `<div class="donebar">${ic('check')}<span>اتسجّل إنك خلصته</span><button class="tlink" data-unmark="${mark}">${ic('undo')}الغي</button></div>` : '';
  const moves = (title, sub, items, mark, label) => h + `<h1>${title}</h1><p class="small">${sub}</p>${undoBar(mark)}${log[mark] ? '' : `<button class="btn" data-play="${mark}">${ic('play')}ابدأ مع العداد (خطوة بخطوة)</button>`}` +
    items.map(([im, t, e, s], j) => `<div class="item">${media(im, '', '', 'sm')}<div class="tx"><span class="num-badge">${j + 1}</span><div><b>${t}</b> ${en(e)}<div class="small">${nr(s)}</div></div></div></div>`).join('') +
    `<div class="stickybar">${log[mark] ? `<button class="btn" data-go="flow:${i + 1}">كمّل ${ic('chev')}</button>` : `<button class="btn ok" data-mark="${mark}">${ic('check')}${label}</button>`}</div>`;
  if (st.id === 'warm') return moves('الإحماء', `${routineMin('warm')} دقيقة • وقبل كل تمرين مجموعات تسخين خفيفة • ` + xpT(20), warmItems(log.w).map(x => [x.img, x.t, x.e, x.s]), 'warm', 'خلصت الإحماء');
  if (st.id === 'cardio') {
    const [cm, inc] = cardioFor(w), done = log.cardioMin || cm;
    return h + `<h1>مشي تريدميل</h1><p class="small">الهدف ${cm} دقيقة • لو مشيت أكتر تاخد XP زيادة</p>${undoBar('cardio')}${media('Walking_Treadmill')}
      <div class="tiles"><div class="tile"><b>${cm}</b><span>دقيقة (الهدف)</span></div><div class="tile"><b>${inc}</b><span>الميل</span></div><div class="tile"><b>4.5–5.5</b><span>كم/س</span></div></div>
      <div class="callout">${ic('info')}<span>تقدر تتكلم بجمل كاملة، بس متقدرش تغني. متمسكش في التريدميل.</span></div>
      <div class="picker" style="margin-top:12px"><div class="l">مشيت كام دقيقة؟</div><input id="cmin" inputmode="numeric" value="${done}">
      <div class="pm"><button data-cstep="-5">${ic('minus')}</button><button data-cstep="5">${ic('plus')}</button></div></div>
      <div class="stickybar"><button class="btn ok" id="cardioDone">${ic('check')}${log.cardio ? 'حفظ الدقايق وكمّل' : 'خلصت المشي'}</button></div>`;
  }
  if (st.id === 'cool') return moves('الإطالات', 'حوالي 8 دقايق • اثبت في كل إطالة 30 ثانية واتنفس ببطء، من غير هز • ' + xpT(20), COOL, 'cool', 'خلصت الإطالات');
  if (st.id === 'done') {
    const exs = steps.filter(x => x.id === 'ex'), tp = (S.photos || []).filter(p => p.d === d).pop();
    const pc = setsDoneOn(d) / (setsPlanned(d) || 1), st3 = ['warm', 'cardio', 'cool'].filter(k => log[k]).length;
    const grade = isFull(d) ? 'S' : pc >= .85 && st3 >= 2 ? 'A' : pc >= .6 ? 'B' : 'C';
    return h + `<div class="grade g${grade}"><small>${L2('تقييم المهمة', 'MISSION GRADE')}</small><b class="ltr">${grade}</b></div><h1 class="center">المهمة خلصت!</h1>
      <div class="bigxp ltr">+<span data-count="${dayXP(d)}">0</span> XP</div><div style="margin-top:14px">${playerBar(stats())}</div>
      ${tp ? `<h2>صورة النهارده</h2><img class="photo tall" data-pid="${tp.id}" data-photo="${tp.id}" alt="">`
        : photoBtn('phDone', 'gold', 'صوّر نفسك • ' + xpT(20))}
      <h2>اللي عملته</h2><div class="list-plain">${exs.map(x => {
        const a = (log.ex[x.it.k] || []).filter(y => y.d);
        return `<div class="r"><span class="k">${en(esc(exInfo(x.it.k).name))}</span><span class="v ltr">${a.length ? a.map(y => esc((y.kg ? y.kg + '×' : '') + (y.r || '?'))).join('  ') : '—'}</span></div>`;
      }).join('')}${log.cardio ? `<div class="r"><span class="k">مشي تريدميل</span><span class="v ltr">${log.cardioMin || cardioFor(w)[0]} min</span></div>` : ''}</div>
      <div class="note info"><span class="ic">${ic('msg')}</span><span>قولّي على الشات: كان عامل إزاي؟ وهل أي تمرين ضايق رقبتك؟</span></div>
      <button class="btn" data-go="today">رجوع</button>`;
  }
  // exercise
  const it = st.it, e = exInfo(it.k), sets = setsFor(log, it);
  const cur = sets.findIndex((x, j) => j < it.n && !x.d);
  const doneSets = sets.slice(0, it.n).filter(x => x.d);
  const exNo = steps.filter((x, j) => x.id === 'ex' && j <= i).length, exTot = steps.filter(x => x.id === 'ex').length;
  const nx = steps[i + 1], nextName = nx.id === 'ex' ? en(esc(exInfo(nx.it.k).name)) : nx.id === 'cardio' ? 'مشي تريدميل' : 'كمّل';
  const altKey = it.extra ? null : it.k !== it.orig ? it.orig : ALT[it.orig];
  const tagTxt = it.extra ? ' • إضافي' : it.k !== it.orig ? ' • بديل' : '';
  h += media(e.img, esc(e.name), `تمرين ${exNo} من ${exTot}${tagTxt}${e.img ? '' : ' • ' + e.ar}`, 'big')
    + `<div class="actions">
      ${e.steps.length ? `<button class="act" id="howBtn">${ic('book')}<span>الطريقة<small>${e.ar}</small></span></button>` : ''}
      ${altKey ? `<button class="act" id="swapBtn">${ic('swap')}<span>${it.k !== it.orig ? 'رجّع الأصلي' : 'بديل'}<small class="ltr">${EX[altKey].name}</small></span></button>` : ''}
      ${it.extra ? `<button class="act" id="removeEx">${ic('trash')}<span>شيل التمرين<small>من تمرين النهارده</small></span></button>` : ''}
    </div>`;
  if (log.neck === 'y' && UPPER_KEYS.includes(it.k)) h += `<div class="hint y">${ic('shield')}<span>رقبتك النهارده: استخدم نص وزنك العادي.</span></div>`;
  if (!doneSets.length) h += hintFor(it, d);
  const wu = wuPlan(it, steps, i, lastKg(it.k, d)), wuDone = +((log.wu || {})[it.k] || 0);
  if (wu.length && !doneSets.length) h += `<div class="wu"><div class="wuh">${ic('flame')}<b>سخّن الأول</b><small>مش من المجموعات • +5 XP لكل واحدة</small></div>
    <div class="wuc">${wu.map((x, j) => `<button class="${wuDone > j ? 'on' : ''}" data-wu="${j}">${wuDone > j ? ic('check') : `<span class="n">${j + 1}</span>`}<span>${x}</span></button>`).join('')}</div></div>`;
  h += `<div class="setcard"><div class="sethead"><b>${cur >= 0 ? `مجموعة ${cur + 1} من ${it.n}` : 'خلصت كل المجموعات'}</b>
    <div class="dots">${Array.from({ length: it.n }, (_, j) => `<i class="${sets[j].d ? 'on' : j === cur ? 'cur' : ''}"></i>`).join('')}</div></div>`;
  if (restEnd > Date.now()) {
    const C = 2 * Math.PI * 92;
    h += `<div class="ring"><svg viewBox="0 0 210 210"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c5cff"/><stop offset="1" stop-color="#3fa9ff"/></linearGradient></defs>
      <circle class="bgc" cx="105" cy="105" r="92" fill="none" stroke-width="12"/>
      <circle class="fg" id="ringfg" cx="105" cy="105" r="92" fill="none" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="0"/></svg>
      <div class="mid"><div class="tm" id="tm"></div><div class="lb">${cur >= 0 ? 'راحة' : 'الجاي: ' + nextName}</div></div></div>
      <button class="btn ghost" id="skipRest">${ic('skip')}${cur >= 0 ? 'تخطّي الراحة' : 'يلا على اللي بعده'}</button>`;
  } else if (cur >= 0) {
    const lk = lastKg(it.k, d);
    const kgDef = sets[cur].kg || (doneSets.length ? doneSets[doneSets.length - 1].kg : (lk != null ? fmt(lk) : ''));
    const rDef = sets[cur].r || it.top;
    const picker = (id, label, val, step, mode) => `<div class="picker"><div class="l">${label}</div>
      <input id="${id}" inputmode="${mode}" value="${esc(val)}" placeholder="0">
      <div class="pm"><button data-step="${id}" data-v="-${step}" aria-label="أقل">${ic('minus')}</button><button data-step="${id}" data-v="${step}" aria-label="أكتر">${ic('plus')}</button></div></div>`;
    if (it.time) h += `<div class="tset"><div class="tsclock"><b id="tsTm" class="ltr">${Math.floor(rDef / 60)}:${pad(rDef % 60)}</b><span id="tsLb">اضبط الثواني لو عايز، ودوس ابدأ</span></div>
      <div class="tsbar"><i id="tsBar"></i></div><button class="btn" id="tsGo">${ic('play')}ابدأ العداد</button></div>`;
    h += `<div class="pickers ${it.bw ? 'one' : ''}">${it.bw ? '' : picker('kg', 'الوزن (كجم)', kgDef, 2.5, 'decimal')}${picker('r', it.time ? 'ثواني' : 'عدات • الهدف ' + nr(it.reps), rDef, it.time ? 5 : 1, 'numeric')}</div>
      <button class="btn ok" id="doneSet">${ic('check')}خلصت المجموعة ${xpT(10)}</button>`;
  } else {
    h += `<button class="btn" data-go="flow:${i + 1}">${nx.id === 'ex' ? 'التمرين الجاي' : 'كمّل'} ${ic('chev')}</button>`;
  }
  if (doneSets.length) h += `<div class="logged">${doneSets.map(x => `<span>${x.kg ? esc(x.kg) + 'kg × ' : ''}${esc(x.r)}</span>`).join('')}</div>
    <p class="center" style="margin:6px 0 0"><button class="tlink muted" id="undo">${ic('undo')}الغي آخر مجموعة</button></p>`;
  h += '</div>';
  if ((log.skip || {})[it.k]) h += `<div class="donebar">${ic('skip')}<span>اتخطّيت التمرين ده</span><button class="tlink" id="unskip">${ic('undo')}رجّعه</button></div>`;
  else if (cur >= 0) h += `<p class="center"><button class="tlink muted" id="skipEx">${ic('skip')}تخطّي التمرين ده</button></p>`;
  return h;
}
BIND.flow = arg => {
  const d = today(), i = +arg, steps = flowSteps(d), st = steps[i];
  if (!st) return;
  const log = getLog(d), next = () => go('flow:' + (i + 1));
  $('#exitW').addEventListener('click', () => (st.id === 'done' ? go('today') : exitSheet(d)));
  $$('[data-neck]').forEach(b => b.addEventListener('click', () => {
    log.neck = b.dataset.neck; save();
    if (log.neck === 'r') { toast('النهارده مشي وإطالة بس'); go('flow:' + steps.findIndex(x => x.id === 'cardio')); } else next();
  }));
  $$('[data-mark]').forEach(b => b.addEventListener('click', () => { log[b.dataset.mark] = 1; save(); next(); }));
  $$('[data-wu]').forEach(b => b.addEventListener('click', () => { const j = +b.dataset.wu, wu = log.wu = log.wu || {}, n = +(wu[st.it.k] || 0); wu[st.it.k] = n > j ? j : j + 1; save(); render(true); }));
  $$('[data-play]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.play; startRoutine(k, () => { log[k] = 1; save(); go('flow:' + (i + 1)); }, 'flow:' + i); }));
  $$('[data-unmark]').forEach(b => b.addEventListener('click', () => { log[b.dataset.unmark] = 0; if (b.dataset.unmark === 'cardio') delete log.cardioMin; save(); toast('اتلغى'); render(true); }));
  const us = $('#unskip'); if (us) us.addEventListener('click', () => { delete log.skip[st.it.k]; save(); render(true); });
  startFlip();
  if (st.id === 'cardio') {
    const cin = $('#cmin');
    $$('[data-cstep]').forEach(b => b.addEventListener('click', () => { cin.value = Math.max(0, (num(cin.value) || 0) + +b.dataset.cstep); }));
    $('#cardioDone').addEventListener('click', () => { log.cardio = 1; log.cardioMin = Math.round(num(cin.value) || cardioFor(progWeek(d))[0]); save(); next(); });
  }
  if (st.id === 'done') {
    if (!CELEB.has(d)) { CELEB.add(d); if (!RM.matches) QHOLD = Date.now() + 2700; setTimeout(() => { sound('slam'); buzz([80, 40, 40]); const g = $('.grade'); if (g) g.classList.add('hit'); }, RM.matches ? 0 : 1080); setTimeout(() => { burst(110); aura(70); }, RM.matches ? 0 : 1150); }
    fillPhotos(); bindPhotoInput('phDone', () => render(true));
    $$('[data-photo]').forEach(el => el.addEventListener('click', () => viewPhoto(el.dataset.photo)));
  }
  if (st.id !== 'ex') return;
  const it = st.it, sets = setsFor(log, it);
  const hb = $('#howBtn'); if (hb) hb.addEventListener('click', () => howSheet(it.k));
  const swb = $('#swapBtn'); if (swb) swb.addEventListener('click', () => swapSheet(d, it));
  const rm = $('#removeEx');
  if (rm) rm.addEventListener('click', async () => {
    if (!(await ask('تشيل التمرين ده من تمرين النهارده؟', { yes: 'شيله' }))) return;
    const idx = (log.extra || []).findIndex(x => x.k === it.k);
    if (idx >= 0) log.extra.splice(idx, 1);
    delete log.ex[it.k]; save(); stopTimers(); render(); scrollTop(0);
  });
  $$('[data-step]').forEach(b => b.addEventListener('click', () => {
    const inp = $('#' + b.dataset.step); inp.value = fmt(Math.max(0, (num(inp.value) || 0) + parseFloat(b.dataset.v)));
  }));
  const rerender = () => { clearInterval(animInt); clearInterval(restInt); render(true); };
  const allDone = () => sets.slice(0, it.n).every(x => x.d);
  const ds = $('#doneSet');
  if (ds) ds.addEventListener('click', () => {
    const cur = sets.findIndex((x, j) => j < it.n && !x.d), kg = $('#kg'), r = $('#r');
    sets[cur] = { d: 1, kg: kg ? kg.value.trim() : '', r: r.value.trim() };
    save(); buzz(); if (lastTap) sparkle(lastTap.x, lastTap.y, 10);
    restTotal = parseInt(exInfo(it.k).rest, 10) || 60; restEnd = Date.now() + restTotal * 1000;   // rest after every set, then moves on by itself
    rerender();
  });
  const tg = $('#tsGo');
  if (tg) {
    const tmEl = $('#tsTm'), lb = $('#tsLb'), bar = $('#tsBar'), rIn = $('#r');
    let run = null, last = 0;
    const show = x => { tmEl.textContent = Math.floor(x / 60) + ':' + pad(x % 60); };
    rIn.addEventListener('input', () => { if (!run) show(Math.round(num(rIn.value) || 0)); });
    $$('[data-step="r"]').forEach(b => b.addEventListener('click', () => { if (!run) show(Math.round(num(rIn.value) || 0)); }));
    tg.addEventListener('click', () => {
      unlockAudio();
      if (run) {   // stopped early: keep the real seconds so you can log them
        const got = run.phase === 'work' ? Math.round((Date.now() - run.start) / 1000) : 0;
        clearInterval(tsInt); tsInt = null; run = null;
        if (got) rIn.value = got; show(got || Math.round(num(rIn.value) || 0)); bar.style.width = '0';
        lb.textContent = got ? 'وقّفت • عدّل الثواني لو حابب وسجّل' : 'اضبط الثواني لو عايز، ودوس ابدأ'; tg.innerHTML = ic('play') + 'ابدأ العداد'; tg.classList.remove('ghost'); return;
      }
      const target = Math.max(5, Math.round(num(rIn.value) || it.top || 30));
      run = { phase: 'prep', end: Date.now() + 3000, target }; last = 0;
      tg.innerHTML = ic('pause') + 'وقّف'; tg.classList.add('ghost');
      tsInt = setInterval(() => {
        const ms = Math.max(0, run.end - Date.now()), sec = Math.ceil(ms / 1000);
        if (run.phase === 'prep') {
          lb.textContent = 'جهّز نفسك'; tmEl.textContent = sec;
          if (sec !== last && sec > 0) { last = sec; sound('tick'); }
          if (ms <= 0) { run.phase = 'work'; run.start = Date.now(); run.end = Date.now() + target * 1000; last = 0; sound('go'); }
          return;
        }
        lb.textContent = 'اثبت!'; show(sec); bar.style.width = (100 - ms / (target * 10)) + '%';
        if (sec <= 3 && sec > 0 && sec !== last) { last = sec; sound('tick'); }
        if (ms <= 0) { clearInterval(tsInt); tsInt = null; run = null; sound('done'); rIn.value = target; toast('خلصت الوقت ✓'); $('#doneSet').click(); }
      }, 100);
    });
  }
  const un = $('#undo');
  if (un) un.addEventListener('click', () => {
    const done = sets.map((x, j) => x.d ? j : -1).filter(j => j >= 0);
    if (done.length) { sets[done[done.length - 1]].d = 0; restEnd = 0; save(); rerender(); }
  });
  const se = $('#skipEx'); if (se) se.addEventListener('click', () => { (log.skip = log.skip || {})[it.k] = 1; save(); next(); });
  const afterRest = () => { restEnd = 0; if (allDone()) next(); else rerender(); };
  const sr = $('#skipRest'); if (sr) sr.addEventListener('click', afterRest);
  const tm = $('#tm'), fg = $('#ringfg');
  if (tm) {
    const C = 2 * Math.PI * 92;
    let lastTick = 0;
    const tick = () => {
      const ms = Math.max(0, restEnd - Date.now()), s = Math.ceil(ms / 1000);
      if (s <= 3 && s > 0 && s !== lastTick) { lastTick = s; sound('tick'); }
      tm.textContent = Math.floor(s / 60) + ':' + pad(s % 60);
      fg.setAttribute('stroke-dashoffset', String(C * (1 - ms / (restTotal * 1000))));
      if (ms <= 0) { clearInterval(restInt); beep(); afterRest(); }
    };
    tick(); restInt = setInterval(tick, 250);
  }
};

// ------------------------------------------------------------------ PROGRESS (4 sections)
let progTab = 'weight';
function weekAvg(w) {
  const vals = Object.entries(S.weights).filter(([d]) => calWeek(d) === w).map(([, v]) => v);
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}
const MEAS = [['waist', 'الوسط'], ['chest', 'الصدر'], ['hips', 'الحوض'], ['arm', 'الدراع']];
function chart() {   // daily weights as dots, the 7-day average as the line (daily ups and downs are mostly water)
  const ds = Object.keys(S.weights).sort().slice(-60);
  if (ds.length < 2) return '<p class="small center" style="margin:14px 0 2px">الجراف هيظهر بعد وزنين</p>';
  const vs = ds.map(d => S.weights[d]);
  const avg = ds.map(d => { const from = addDays(d, -6), win = ds.filter(x => x >= from && x <= d).map(x => S.weights[x]); return win.reduce((a, b) => a + b, 0) / win.length; });
  const all = vs.concat(avg), mn = Math.min(...all) - .3, mx = Math.max(...all) + .3, W = 320, H = 110, span = Math.max(1, diffDays(ds[ds.length - 1], ds[0]));
  const X = k => (diffDays(ds[k], ds[0]) / span * W).toFixed(1), Y = v => (H - (v - mn) / (mx - mn) * H).toFixed(1);
  const line = avg.map((v, k) => (k ? 'L' : 'M') + X(k) + ' ' + Y(v)).join(' ');
  return `<div class="chart wchart"><svg viewBox="-4 -8 ${W + 8} ${H + 16}" preserveAspectRatio="none">
    ${vs.map((v, k) => `<circle cx="${X(k)}" cy="${Y(v)}" r="2.4" style="fill:var(--faint)"/>`).join('')}
    <path d="${line}" fill="none" style="stroke:var(--acc-text)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>
    <div class="chartkey"><span><i class="kd"></i>كل يوم</span><span><i class="kl"></i>متوسط 7 أيام</span><b class="ltr">${fmt(avg[avg.length - 1])} kg</b></div></div>`;
}
function vProgress() {
  let h = header('تقدّمي', `<button class="hbtn" data-go="log">${ic('cal')}السجل</button>`) + segs('ptabs', progTab, [['weight', 'الوزن'], ['strength', 'القوة'], ['body', 'الجسم'], ['photos', 'الصور'], ['week', 'الخميس']]);
  return h + ({ weight: pWeight, strength: pStrength, body: pBody, photos: pPhotos, week: pWeek }[progTab] || pWeight)();
}
function pWeight() {
  const d = today(), w = calWeek(d), cur = weekAvg(w), prv = weekAvg(w - 1);
  const all = Object.keys(S.weights).sort(), lastW = all.length ? S.weights[all[all.length - 1]] : null;
  const delta = (a, b) => a != null && b != null ? `<b class="${a - b > 0 ? 'pos' : 'neg'}">${a - b > 0 ? '+' : ''}${fmt(a - b)}</b>` : '<b>—</b>';
  let h = `<div class="card"><div class="small" style="margin-bottom:8px">وزن النهارده • الصبح قبل الأكل • ${xpT(10)}</div>
    <div class="winput"><input id="wIn" inputmode="decimal" placeholder="—" value="${S.weights[d] != null ? S.weights[d] : ''}"><button class="btn" id="wSave">حفظ</button></div>
    ${chart()}</div>
    <div class="tiles"><div class="tile"><b>${cur ? fmt(cur) : '—'}</b><span>متوسط الأسبوع</span></div>
    <div class="tile">${delta(cur, prv)}<span>عن اللي فات</span></div><div class="tile">${delta(lastW, startWeight())}<span>من البداية</span></div></div>`;
  const ds = all.slice().reverse().slice(0, 14);
  if (ds.length) h += '<h2>آخر الأوزان</h2><div class="list-plain">' + ds.map(x => `<div class="r"><span class="k">${nice(x)}</span>
    <button class="v ltr wedit" data-editw="${x}">${S.weights[x]} ${ic('edit', 'muted')}</button><button class="iconbtn" data-delw="${x}" aria-label="مسح">${ic('x')}</button></div>`).join('') + '</div>';
  return h;
}
function pBody() {
  let h = '';
  if (!S.meas.length) h += `<div class="empty">${ic('ruler')}<b>لسه مسجلتش مقاساتك</b><span>خدها قبل أول تمرين، وبعدها كل أسبوعين</span></div>`;
  else {
    const f = S.meas[0], l = S.meas[S.meas.length - 1], two = S.meas.length > 1;
    h += `<div class="card"><table class="mt"><tr><th></th><th>البداية</th>${two ? '<th>آخر مرة</th><th>الفرق</th>' : ''}</tr>` +
      MEAS.map(([k, lb]) => {
        const a = num(f[k]), b = num(l[k]), df = a != null && b != null ? b - a : null;
        return `<tr><td>${lb}</td><td>${a != null ? a : '—'}</td>${two ? `<td>${b != null ? b : '—'}</td><td class="ltr ${df < 0 ? 'neg' : df > 0 ? 'pos' : ''}">${df != null ? (df > 0 ? '+' : '') + fmt(df) : ''}</td>` : ''}</tr>`;
      }).join('') + `</table><div class="sheet-row"><span class="small">آخر تسجيل: ${nice(l.d)}</span><button class="tlink muted" id="delMeas">${ic('trash')}امسحه</button></div></div>`;
  }
  return h + `<button class="btn" data-go="meas">${ic('plus')}سجّل مقاسات • ${xpT(50)}</button>` + neckCard();
}
function pPhotos() {
  const ph = (S.photos || []).slice().sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  let h = '';
  if (ph.length >= 2) h += baSlider(ph) + '<p class="small center" style="margin:0 0 12px">اسحب الخط يمين وشمال</p>';
  if (ph.length) h += `<div class="pgrid">${ph.slice().reverse().map(p => `<button class="pth" data-photo="${p.id}"><img data-pid="${p.id}" alt=""><span>${short(p.d)}</span></button>`).join('')}</div>`;
  else h += `<div class="empty">${ic('camera')}<b>مفيش صور لسه</b><span>صوّر نفسك بعد التمرين عشان تشوف الفرق. الصور بتفضل على موبايلك بس.</span></div>`;
  return h + photoBtn('phIn', '', 'صورة جديدة • ' + xpT(20));
}
let viewWeek = null;
function weekDates(w) { const s = addDays(S.start, (w - 1) * 7); return [...Array(7)].map((_, i) => addDays(s, i)); }
function weekMsg(w) {
  const m = S.weekly[w] || {}, dates = weekDates(w);
  const ws = dates.filter(d => S.weights[d] != null).map(d => S.weights[d]);
  const cur = weekAvg(w), prv = weekAvg(w - 1), sessions = dates.filter(isWorkout), st = stats();
  let t = `📩 متابعة الأسبوع ${w}\n\n⚖️ الأوزان: ${ws.length ? ws.join(' • ') : '—'}\n`;
  t += `   المتوسط: ${cur ? fmt(cur) : '—'}${prv ? ' (اللي فات: ' + fmt(prv) + ')' : ''}\n🏋️ التمارين: ${sessions.length} من 3\n`;
  sessions.forEach(d => {
    const l = S.logs[d];
    const first = sessionPlan(d).slice(0, 2).map(it => {
      const a = (l.ex[it.k] || []).filter(x => x.d);
      if (!a.length) return null;
      const kgs = a.map(x => num(x.kg)).filter(x => x != null);
      return `${exInfo(it.k).name} ${kgs.length ? fmt(Math.max(...kgs)) + 'kg' : ''} × ${a.map(x => x.r || '?').join('/')}`;
    }).filter(Boolean);
    const swaps = Object.values(l.swap || {}).map(k => exInfo(k).name);
    const extras = (l.extra || []).map(x => exInfo(x.k).name);
    t += `   • ${nice(d)} ${{ g: '🟢', y: '🟡', r: '🔴' }[l.neck] || ''}: ${first.join('، ') || '—'}${l.cardio ? ` + مشي ${l.cardioMin || cardioFor(w)[0]}د` : ''}`
      + `${swaps.length ? ' (بديل: ' + swaps.join('، ') + ')' : ''}${extras.length ? ' (إضافي: ' + extras.join('، ') + ')' : ''}\n`;
  });
  const acts = (S.acts || []).filter(a => dates.includes(a.d));
  const byType = {};
  acts.forEach(a => { const n = actName(a); byType[n] = (byType[n] || 0) + (+a.min || 0); });
  t += `🚶 النشاط: ${acts.length ? Object.entries(byType).map(([n, mm]) => `${n} ${mm}د`).join(' • ') + ` (المجموع ${acts.reduce((s, a) => s + (+a.min || 0), 0)}د)` : '—'}\n`;
  if (S.meas.length && calWeek(S.meas[S.meas.length - 1].d) === w) t += `📏 الوسط: ${S.meas[S.meas.length - 1].waist || '—'} سم\n`;
  const fd = dates.map(foodOf).filter(f => f.p || f.w);
  if (fd.length) t += `🍗 البروتين: متوسط ${Math.round(fd.reduce((a, f) => a + f.p, 0) / fd.length)} جم/يوم • وصلت للهدف ${dates.filter(x => foodOf(x).p >= proteinTarget()).length} أيام
💧 المية: متوسط ${fmt(fd.reduce((a, f) => a + f.w, 0) / fd.length / 1000)} لتر/يوم
`;
  const nk = sessions.map(x => S.logs[x].neck).filter(Boolean);
  if (nk.length) t += `🦒 الرقبة في التمارين: ${nk.map(x => ({ g: '🟢', y: '🟡', r: '🔴' }[x])).join(' ')}
`;
  const nk7 = dates.filter(x => (S.neck || {})[x]).length; if (nk7) t += `🦒 روتين الرقبة: ${nk7} من 7 أيام\n`;
  const sl = dates.map(x => (S.sleep || {})[x]).filter(x => x != null); if (sl.length) t += `😴 النوم المسجّل: متوسط ${fmt(sl.reduce((a, b) => a + b, 0) / sl.length)} ساعات\n`;
  PROGRAMS.filter(p => isActive(p.id)).forEach(p => { const ps = progStats(p); t += `• ${p.name}: اليوم ${ps.day} من ${p.days} • اتحسب ${ps.kept} • ورا بعض ${ps.streak}\n`; });
  const stp = dates.map(stepsOf).filter(Boolean);
  t += `👣 متوسط الخطوات: ${stp.length ? kfmt(stp.reduce((a, b) => a + b, 0) / stp.length) : m.steps || '—'}\n🍽️ الالتزام بالأكل: ${m.food || '—'}/10\n`;
  t += `⚡ الطاقة: ${m.energy || '—'}/10 • 😋 الجوع: ${m.hunger || '—'}/10\n😴 النوم: ${m.sleep || '—'} ساعات\n🦒 الرقبة: ${m.neck || '—'}/10\n`;
  t += `🎮 مستوى ${st.level} • رتبة ${st.rank[1]}\n`;
  if (m.note) t += `📝 ${m.note}\n`;
  return t;
}
function pWeek() {
  if (viewWeek == null) viewWeek = Math.min(12 + totalShiftWeeks(), Math.max(1, calWeek(today())));
  const w = viewWeek, m = S.weekly[w] || {};
  const f = (k, label, ph) => `<div class="field"><label>${label}</label><input data-wk="${k}" inputmode="decimal" value="${esc(m[k])}" placeholder="${ph}"></div>`;
  return `<div class="weeknav"><button class="iconbtn" id="wkPrev" ${w <= 1 ? 'disabled' : ''}>${ic('back')}</button><b>أسبوع ${w}</b>
    <button class="iconbtn" id="wkNext" ${w >= 12 + totalShiftWeeks() ? 'disabled' : ''}>${ic('chev')}</button></div>
    <p class="small">كل خميس: املا الخانات، انسخ الرسالة، وابعتهالي على الشات.</p>
    <div class="card">${f('steps', 'متوسط الخطوات', '5000')}${f('food', 'الالتزام بالأكل /10', '8')}${f('energy', 'الطاقة /10', '7')}
    ${f('hunger', 'الجوع /10', '5')}${f('sleep', 'النوم (ساعات)', '6.5')}${f('neck', 'الرقبة /10', '5')}
    <div class="field col"><label>ملاحظة</label><input class="wide" data-wk="note" value="${esc(m.note)}" placeholder="أي حاجة عايز تقولها..."></div></div>
    <details class="acc"><summary><span class="ico">${ic('msg')}</span>شوف الرسالة<span class="chev">${ic('chev')}</span></summary><div class="in"><pre class="msg" id="msg">${esc(weekMsg(w))}</pre></div></details>
    <button class="btn" id="copy">${ic('copy')}انسخ الرسالة • ${xpT(30)}</button>
    ${navigator.share ? `<button class="btn ghost" id="share">${ic('share')}ابعت</button>` : ''}`;
}
BIND.progress = () => {
  const d = today();
  bindSeg('ptabs', v => { progTab = v; });
  const dm = $('#delMeas'); if (dm) dm.addEventListener('click', () => { withUndo('اتمسحت آخر مقاسات', () => { S.meas.pop(); }); });
  const ws = $('#wSave');
  if (ws) ws.addEventListener('click', () => {
    const v = num($('#wIn').value);
    if (v == null || v < 30 || v > 300) return toast('اكتب رقم صح');
    S.weights[d] = v; save(); render(true);
  });
  $$('[data-editw]').forEach(b => b.addEventListener('click', () => weighSheet(b.dataset.editw)));
  $$('[data-delw]').forEach(b => b.addEventListener('click', () => { withUndo('اتمسح الوزن', () => { delete S.weights[b.dataset.delw]; }); }));
  fillPhotos();
  bindPhotoInput('phIn', () => render(true));
  bindSlider();
  $$('[data-photo]').forEach(el => el.addEventListener('click', () => viewPhoto(el.dataset.photo)));
  if (progTab === 'week') {
    const w = viewWeek;
    $$('[data-wk]').forEach(inp => inp.addEventListener('input', () => {
      (S.weekly[w] = S.weekly[w] || {})[inp.dataset.wk] = inp.value.trim(); save(); $('#msg').textContent = weekMsg(w);
    }));
    $('#wkPrev').addEventListener('click', () => { viewWeek = Math.max(1, w - 1); render(true); });
    $('#wkNext').addEventListener('click', () => { viewWeek = Math.min(12 + totalShiftWeeks(), w + 1); render(true); });
    const sent = () => { (S.weekly[w] = S.weekly[w] || {}).sent = 1; save(); award(); };
    $('#copy').addEventListener('click', () => { copyText(weekMsg(w)); sent(); });
    const sh = $('#share'); if (sh) sh.addEventListener('click', () => navigator.share({ text: T(weekMsg(w)) }).then(sent).catch(() => {}));
  }
};
function vMeas() {
  const tm = S.meas.find(x => x.d === today()) || {};
  return `<button class="back" data-go="progress">${ic('back')}رجوع</button>${header('سجّل مقاساتك')}
    <p class="small">بالسم • الصبح • الشريط على الجلد من غير ما تشده</p>
    <div class="card">${MEAS.map(([k, l]) => `<div class="field"><label>${l}</label><input id="m-${k}" inputmode="decimal" placeholder="سم" value="${tm[k] != null ? tm[k] : ''}"></div>`).join('')}</div>
    <div class="callout">${ic('camera')}<span>خد كمان صورتين (قدام وجنب) في نفس الإضاءة.</span></div>
    <button class="btn" id="mSave">حفظ • ${xpT(50)}</button>`;
}
BIND.meas = () => {
  $('#mSave').addEventListener('click', () => {
    const m = { d: today() }; let any = false;
    MEAS.forEach(([k]) => { const v = num($('#m-' + k).value); if (v != null) { m[k] = v; any = true; } });
    if (!any) return toast('اكتب مقاس واحد على الأقل');
    S.meas = S.meas.filter(x => x.d !== m.d).concat([m]).sort((a, b) => a.d < b.d ? -1 : 1);
    save(); progTab = 'body'; go('progress');
  });
};

// ------------------------------------------------------------------ ME (3 sections)
const INFO = [
  ['rules', 'القواعد', `<ol><li><b>الأداء قبل الوزن.</b> الحركة النضيفة البطيئة أهم من التقيل.</li>
    <li><b>سيب عدات في الخزان:</b> وقّف وأنت لسه قادر تعمل 2–3 زيادة.</li>
    <li><b>إمتى تزوّد؟</b> التطبيق هيقولك لما تكسّر العدات كلها.</li>
    <li><b>الجهاز مشغول؟</b> دوس "بديل" في شاشة التمرين.</li>
    <li><b>يوم مش طايق؟</b> الإحماء وأول تمرينين بس.</li>
    <li><b>الراحة:</b> دقيقتين للتمارين الكبيرة (Leg Press والصدر والضهر)، ودقيقة للصغيرة. لو لسه نفَسك مش راجع، زوّد 30 ثانية. عادي (ACSM 2009 • Schoenfeld 2016).</li></ol>
    <p class="small">إشارة الرقبة دي قاعدة عملية للمتابعة، مش تشخيص طبي:</p>
    <div class="light g">0–4 • تمرين عادي</div><div class="light y">5–6 • نص الوزن في الجزء العلوي</div><div class="light r">7–10 • مشي + إطالة بس</div>`],
  ['cal', 'جدول الأسبوع', `<table class="tb"><tr><td class="day">السبت</td><td>تمرين</td></tr><tr><td class="day">الحد</td><td>مشي (أو تعويض السبت)</td></tr>
    <tr><td class="day">الاتنين</td><td>تمرين</td></tr><tr><td class="day">التلات</td><td>مشي (أو تعويض الاتنين)</td></tr>
    <tr><td class="day">الأربع</td><td>تمرين</td></tr><tr><td class="day">الخميس</td><td>راحة • رسالة المتابعة</td></tr><tr><td class="day">الجمعة</td><td>راحة</td></tr></table>`],
  ['layers', 'مراحل الـ 12 أسبوع', `<table class="tb c"><tr><th>أسبوع</th><th>المجموعات</th><th>تريدميل</th></tr>
    <tr><td>1–2</td><td>2 • خفيف</td><td>15 د</td></tr><tr><td>3–4</td><td>3</td><td>20 د</td></tr>
    <tr><td>5–8</td><td>3 + دراع</td><td>25 د</td></tr><tr><td>9–12</td><td>Upper/Lower</td><td>30 د</td></tr></table>`],
  ['food', 'الأكل', `<p><b>الطبق:</b> ½ خضار وسلطة • ¼ بروتين • ¼ رز أو عيش</p>
    <p class="small">يوم كامل تقريبًا 2,000 سعر و145–150 جم بروتين (تقدير):</p>
    <table class="tb"><tr><td class="day">فطار</td><td>أومليت 3 بيض بمعلقة زيت صغيرة + رغيف بلدي أسمر + خيار وطماطم <span class="small">(~530 سعر • 26 جم)</span></td></tr>
    <tr><td class="day">غدا</td><td>صدر فراخ مشوي 200 جم بعد الطبخ + <b>طبق رز واحد</b> + طبيخ + سلطة <span class="small">(~770 سعر • 65 جم)</span></td></tr>
    <tr><td class="day">سناك</td><td>زبادي يوناني (كوباية ~170 جم) + فاكهة <span class="small">(~200 سعر • 17 جم)</span></td></tr>
    <tr><td class="day">عشا</td><td>جبنة قريش 200 جم + نص رغيف + سلطة • أو علبة تونة مصفّاة <span class="small">(~365 سعر • 30 جم)</span></td></tr></table>
    <p class="small">الشاي بلبن بمعلقة سكر: كوبايتين في اليوم (~140 سعر) • ناقصك بروتين؟ بيضة زيادة أو كوباية لبن أو رايب • دليفري مرتين بالكتير: مشويات وسلطة بدل البطاطس.</p>`],
  ['shield', 'الرقبة والمكتب', `<ol><li>ارفع اللابتوب لمستوى عينك + كيبورد وماوس خارجي.</li><li>كل 45 دقيقة: قوم دقيقة • 8 ${en('Chin Tucks')} • 10 لف كتف.</li>
    <li>المخدة تملا المسافة بين كتفك وراسك.</li><li>ارفع الموبايل لعينك.</li></ol>
    <div class="light r"><b>ممنوع:</b> Shrugs • ضغط فوق الراس • سحب ورا الرقبة • Barbell Squat • Crunches</div>
    <p class="small">دكتور فورًا لو: ضعف أو تنميل في الدراع • صعوبة في المشي • سخونية مع تيبّس.</p>`],
];
const pv = k => String(S.profile[k] == null ? '' : S.profile[k]);
const ME_MENU = [
  ['profile', 'user', 'بياناتي', () => { const v = ['age', 'height'].map(pv).filter(Boolean).join(' • '); return v ? `<span lang="ar" dir="auto">${esc(v)}</span>` : ''; }],
  ['split', 'layers', 'نظام الجيم', () => S.split === 'focus' ? 'Focus Days' : 'Full Body'],
  ['plan', 'book', 'خطتي', () => ''],
  ['library', 'dumbbell', 'كل التمارين', () => Object.keys(EX).length],
  null,
  ['look', 'sun', 'المظهر والصوت', () => ({ dark: 'غامق', light: 'فاتح', auto: 'تلقائي' })[S.theme] || ''],
  ['notif', 'bolt', 'الإشعارات', () => S.notif && S.notif.on ? 'شغالة' : 'مقفولة'],
  ['data', 'save', 'النسخة الاحتياطية', () => S.cloud ? 'على السحابة' : S.lastBackup ? short(S.lastBackup) : ''],
  ['more', 'rules', 'خيارات تانية', () => ''],
];
function vMe(sub) {
  const item = ME_MENU.find(x => x && x[0] === sub);
  if (!item) {
    const groups = [[], []]; let g = 0;
    ME_MENU.forEach(x => { if (!x) { g = 1; return; } groups[g].push(mrow(`data-go="me:${x[0]}"`, x[1], x[2], x[3]())); });
    return header('أنا') + groups.map(r => `<div class="menu">${r.join('')}</div>`).join('');
  }
  const top = backTo('me', 'أنا') + header(item[2], sub === 'profile' ? `<button class="tlink" data-go="edit">${ic('edit')}تعديل</button>` : '');
  return top + ({ profile: mProfile, split: splitCard, plan: mPlan, library: mLibrary, look: mLook, notif: notifCard, data: mData, more: mMore }[sub])();
}
function mProfile() {
  const empty = !PROFILE.some(([, rows]) => rows.some(([k]) => pv(k)));
  const chips = ['age', 'height', 'sex'].map(pv).filter(Boolean);
  let h = `<div class="card"><div class="profile"><div class="avatar">${ic('user')}</div><div><b style="font-size:19px">بياناتي</b>
    <div class="pchips">${chips.map(c => `<span class="chip" lang="ar" dir="auto">${esc(c)}</span>`).join('')}</div></div></div></div>`;
  if (empty) return h + `<div class="empty">${ic('up')}<b>بياناتك لسه مش هنا</b><span>استرجع ملف بياناتك من الإعدادات، أو دوس تعديل.</span>
    <button class="btn" data-go="me:data">افتح النسخة الاحتياطية</button></div>`;
  const n = k => num(pv(k).replace(/[^\d.]/g, ''));
  const ws = Object.keys(S.weights).sort(), sw = startWeight(), cur = ws.length ? S.weights[ws[ws.length - 1]] : sw, ht = n('height');
  const g = (pv('goal12').match(/\d+(?:\.\d+)?/g) || []).map(Number).filter(x => x > 30 && x < 300).slice(0, 2);
  const goalTxt = g.length ? g.join('–') : '', goalHi = g.length ? Math.max(...g) : null;
  // live numbers from your weigh-ins (not typed)
  if (cur != null) {
    const lost = sw != null ? sw - cur : 0, bmi = ht ? cur / Math.pow(ht / 100, 2) : null;
    h += `<div class="tiles"><div class="tile"><b>${fmt(cur)}</b><span>وزنك دلوقتي</span></div>
      <div class="tile"><b class="${lost > 0 ? 'neg' : lost < 0 ? 'pos' : ''}">${lost > 0 ? '−' : lost < 0 ? '+' : ''}${fmt(Math.abs(lost))}</b><span>من البداية</span></div>
      <div class="tile"><b>${bmi ? fmt(bmi) : '—'}</b><span>BMI</span></div></div>`;
    if (goalHi && sw != null && sw > goalHi) {
      const pct = Math.max(0, Math.min(100, Math.round((sw - cur) / (sw - goalHi) * 100)));
      h += `<div class="card goalcard"><div class="gl"><span>البداية <b class="ltr">${fmt(sw)}</b></span><span>هدف 12 أسبوع <b class="ltr">${goalTxt}</b></span></div>
        <div class="xpbar"><i data-k="goal" data-w="${pct}" style="width:0"></i></div>
        <div class="small" style="margin-top:6px">${pct >= 100 ? 'وصلت لهدفك! 🎉' : `خلّصت ${pct}% من الطريق`}${pv('goalFar') ? ` • الهدف البعيد: <span lang="ar">${esc(pv('goalFar'))}</span>` : ''}</div></div>`;
    }
  }
  const daily = [[n('kcal'), 'سعرات'], [proteinTarget(), 'جم بروتين'], [waterTarget() / 1000, 'لتر مية']].concat(S.stepsOn ? [[STEPS_GOAL, 'خطوة']] : []).filter(([v]) => v);
  h += `<h2>كل يوم</h2><div class="tiles ${daily.length === 4 ? 't2' : ''}">${daily.map(([v, l]) => `<div class="tile"><b>${v >= 1000 ? kfmt(v) : fmt(v)}</b><span>${l}</span></div>`).join('')}</div>`;
  const shown = ['age', 'sex', 'height', 'startW', 'bmi', 'goal12', 'goalFar', 'kcal', 'protein', 'water'];
  const icons = { 'الصحة': 'shield', 'حياتي': 'user', 'أكلي': 'food', 'تمريني': 'dumbbell' };
  PROFILE.slice(1).forEach(([sec, rows]) => {
    const list = rows.filter(([k]) => !shown.includes(k) && pv(k));
    if (!list.length) return;
    h += `<details class="acc"><summary><span class="ico">${ic(icons[sec] || 'info')}</span>${sec}<span class="chev">${ic('chev')}</span></summary><div class="in"><div class="list-plain flat">${list.map(([k, l]) => {
      const v = pv(k), long = v.length > 22;
      return `<div class="r ${long ? 'col' : ''}"><span class="k">${l}</span><span class="v ${long ? 'wrap' : ''}" lang="ar" dir="auto">${esc(v).split(' • ').map(nr).join('<br>')}</span></div>`;
    }).join('')}</div></div></details>`;
  });
  return h;
}
const SPLITS = [
  ['full', 'Full Body', 'الجسم كله في كل تمرين', 'أسابيع 1–8: تمرين A وB بالتبادل، وبعدين Upper/Lower. كل عضلة 3 مرات في الأسبوع بمجموعات أقل.'],
  ['focus', 'Focus Days', 'كل يوم عضلة في الصورة', 'السبت رجل ومؤخرة • الاتنين ضهر ووضعية • الأربع صدر ودراع. وكل يوم فيه شوية من الباقي، فكل عضلة بتشتغل مرتين في الأسبوع.'],
];
function splitCard() {
  const cur = S.split === 'focus' ? 'focus' : 'full';
  return `${SPLITS.map(([v, e, t, sub]) => `<button class="choice ${cur === v ? 'sel' : ''}" data-split="${v}">
      <span class="dot" style="background:${cur === v ? 'var(--ok)' : 'var(--surface-3)'}">${cur === v ? ic('check') : ''}</span>
      <span><b>${t}</b> ${en(e)}<small>${sub}</small></span></button>`).join('')}
    <div class="callout">${ic('info')}<span>الاتنين مبنيين على نفس العلم: اللي بيفرق فعلًا هو إن كل عضلة تاخد مجموعات كفاية في الأسبوع وتشتغل مرتين. تقسيمة «عضلة واحدة في اليوم» بـ 3 أيام بس مش مناسبة: كل عضلة هتشتغل مرة واحدة في الأسبوع، ولو فوّت يوم هتفضل أسبوعين من غيرها.<br><small>المصادر: Schoenfeld وزمايله 2016 • مراجعات 2018–2019 عن عدد مرات التمرين</small></span></div>`;
}
function mPlan() {
  return INFO.map(([icn, t, body]) => `<details class="acc"><summary><span class="ico">${ic(icn)}</span>${t}<span class="chev">${ic('chev')}</span></summary><div class="in">${nr(body)}</div></details>`).join('');
}
const MUSCLES = [['legs', 'رجل', ['legpress', 'hack', 'goblet', 'splitsquat', 'stepup', 'legcurl', 'lyingcurl', 'rdl', 'legext', 'bridge', 'abductor', 'adductor', 'calfpress', 'seatcalf']],
  ['back', 'ضهر وكتف', ['pulldown', 'underpull', 'vbar', 'assistpull', 'row', 'onearmcable', 'machinerow', 'inclinerow', 'dbrow', 'sapull', 'facepull', 'revfly', 'rearcable', 'backext']],
  ['chest', 'صدر', ['chestpress', 'inclinemach', 'dbbench', 'inclinedb', 'pecfly', 'crossover', 'dbfly', 'pushup']],
  ['arms', 'دراع', ['triceps', 'revpush', 'triext', 'dipmach', 'curl', 'preacher', 'dbcurl', 'ezcurl', 'hammer']],
  ['core', 'بطن', ['deadbug', 'pallof', 'plank', 'sideplank', 'revcrunch']]];
// How hard an exercise is to do well, scored from what research says adds skill:
//  f free weights: you steady the path yourself (instability raises stabilizer demand and lowers force: Behm & Anderson 2006)
//  m more than one joint (ACSM 2009: single-joint lifts need less skill)
//  b balance on one leg / one side (Behm & Anderson 2006)
//  w your own body weight is the load (hard to make lighter)
//  d rated above beginner in free-exercise-db, the open database the photos come from
// 0–1 points = beginner, 2 = intermediate, 3+ = advanced
const LVF = { legpress: 'm', goblet: 'fm', legcurl: '', lyingcurl: '', legext: '', bridge: '', abductor: '', adductor: '', calfpress: '', seatcalf: '', hack: 'm', stepup: 'fmbd', splitsquat: 'fmb', rdl: 'fm',
  pulldown: 'm', underpull: 'm', vbar: 'md', row: 'm', machinerow: 'm', revfly: '', backext: '', onearmcable: 'md', inclinerow: 'fm', dbrow: 'fm', facepull: 'md', sapull: '', rearcable: '', assistpull: 'mw',
  chestpress: 'm', inclinemach: 'm', pecfly: '', crossover: '', dbbench: 'fm', inclinedb: 'fm', pushup: 'mw', dbfly: 'f',
  triceps: '', revpush: '', triext: '', dipmach: 'm', curl: '', preacher: '', dbcurl: 'f', hammer: 'f', ezcurl: 'f',
  deadbug: 'm', plank: '', pallof: '', sideplank: 'bw', revcrunch: '' };
const L2 = (ar, en) => LANG === 'en' ? en : ar;
const LVF_T = { f: ['أوزان حرة', 'Free weights'], m: ['أكتر من مفصل', 'Multi-joint'], b: ['توازن على ناحية', 'Balance on one side'], w: ['وزن جسمك', 'Your body weight'], d: ['أصعب في قاعدة البيانات', 'Rated harder in the database'] };
const LVL_T = [, ['مبتدئ', 'Beginner'], ['متوسط', 'Intermediate'], ['متقدم', 'Advanced']];
const lvOf = k => { const p = (LVF[k] || '').length; return LVF[k] == null ? 2 : p <= 1 ? 1 : p === 2 ? 2 : 3; };
const byLevel = ks => ks.map((k, i) => [k, i]).sort((a, b) => lvOf(a[0]) - lvOf(b[0]) || a[1] - b[1]).map(x => x[0]);
const lvChip = k => { const n = lvOf(k); return `<i class="lvl l${n}"><span class="bars">${[1, 2, 3].map(x => `<b class="${x <= n ? 'on' : ''}"></b>`).join('')}</span>${L2(...LVL_T[n])}</i>`; };
const lvWhy = k => (LVF[k] || '').split('').map(c => L2(...LVF_T[c])).join(' • ') || L2('جهاز أو كابل بمسار ثابت • مفصل واحد', 'Machine or cable with a set path • one joint');
// unlock by rank: beginner is always open, intermediate opens at rank D (level 5), advanced at rank C (level 10).
// Exercises in your program, or ones you've already done, are always open.
const UNLOCK = [, 1, 5, 10];
const PLAN_EX = new Set([...Object.values(WORKOUTS).flat(), ...UPPER.map(x => x[0]), ...LOWER.map(x => x[0]), ...Object.values(FOCUS).flat().map(x => x[0])]);
function openSet() {
  const key = saveN + ':' + today();
  if (openSet.k === key) return openSet.v;
  const lv = stats().level, done = new Set();
  Object.values(S.logs || {}).forEach(l => Object.keys((l && l.ex) || {}).forEach(k => { if ((l.ex[k] || []).some(x => x.d)) done.add(k); }));
  openSet.k = key; openSet.v = new Set(Object.keys(EX).filter(k => lv >= UNLOCK[lvOf(k)] || PLAN_EX.has(k) || done.has(k)));
  return openSet.v;
}
const isOpenEx = k => !EX[k] || openSet().has(k);
const lockRank = k => rankOf(UNLOCK[lvOf(k)]);
const lockChip = k => `<i class="lock">${ic('lock')}${L2('رتبة', 'Rank')} <b class="ltr">${lockRank(k)[1]}</b></i>`;
let libTab = 'legs';
function mLibrary() {   // all exercises, one muscle group per tab
  const g = MUSCLES.find(x => x[0] === libTab) || MUSCLES[0];
  return segs('libtabs', g[0], MUSCLES.map(([v, l]) => [v, l])) + `<div class="card flush">${byLevel(g[2].filter(k => EX[k])).map(k => `<button class="exrow${isOpenEx(k) ? '' : ' locked'}" data-go="exi:${k}">
    <img loading="lazy" decoding="async" src="${img(EX[k].img)}" alt=""><div class="n"><b>${EX[k].name}</b><span>${EX[k].ar}</span><span class="lvrow">${lvChip(k)}${isOpenEx(k) ? '' : lockChip(k)}${xrChip(k)}${lastPill(k)}</span></div><span class="muted">${ic('chev')}</span></button>`).join('')}</div>
    <p class="small lvnote">${L2('المستوى محسوب من الحاجات اللي بتصعّب التمرين حسب الأبحاث: أوزان حرة، أكتر من مفصل، توازن على ناحية، ووزن جسمك (ACSM 2009 و Behm & Anderson 2006)، ومعاها تقييم قاعدة بيانات free-exercise-db. المتوسط بيفتح في رتبة D والمتقدم في رتبة C. تمارين برنامجك مفتوحة دايمًا.',
      'Levels count what research says makes an exercise harder: free weights, more than one joint, balance on one side, and your body weight (ACSM 2009, Behm & Anderson 2006), plus the free-exercise-db rating. Intermediate opens at rank D, advanced at rank C. Exercises in your program are always open.')}</p>`;
}
function mLook() {
  return `<div class="card">
    <div class="seg">${[['dark', 'moon', 'غامق'], ['light', 'sun', 'فاتح'], ['auto', 'auto', 'تلقائي']].map(([v, i, l]) => `<button data-theme-set="${v}" class="${S.theme === v ? 'on' : ''}">${ic(i)}${l}</button>`).join('')}</div>
    <div class="seg">${[['ar', 'العربي'], ['en', 'English']].map(([v, l]) => `<button data-lang="${v}" lang="${v}" class="${(S.lang || 'ar') === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="card"><div class="nrow" style="border:0;padding:0"><label class="switch"><input type="checkbox" id="sndToggle" ${S.sound === false ? '' : 'checked'}><span></span></label>
      <div class="nlab"><b>صوت العدادات</b><small>خلّي الموبايل مش صامت</small></div><button class="tlink" id="sndTest">${ic('play')}جرّب</button></div></div>`;
}
function mData() {
  return `${cloudCard()}
    <div class="row2b"><button class="btn ghost" id="exp">${ic('down')}حفظ نسخة</button><label class="btn ghost">${ic('up')}استرجاع<input type="file" id="imp" accept=".json,application/json" hidden></label></div>
    <p class="small center">كل بياناتك وصورك على الموبايل ده. النسخة بتحميها لو غيّرت الموبايل.</p>`;
}
function mMore() {
  return `<div class="card">
    <div class="field" style="margin:0"><label>أول يوم في البرنامج</label><input type="date" id="start" value="${S.start}" style="width:160px;font-size:15px"></div></div>
    <div class="card"><div class="nrow" style="border:0;padding:0"><label class="switch"><input type="checkbox" id="stToggle" ${S.stepsOn ? 'checked' : ''}><span></span></label>
      <div class="nlab"><b>مهمة الخطوات</b><small>هدف ${kfmt(STEPS_GOAL)} خطوة في اليوم • بتكتبها بإيدك</small></div></div></div>
    <button class="btn ghost danger" id="resetAll">${ic('undo')}ابدأ من الأول</button>
    <p class="small center" style="margin-top:20px">صور التمارين من free-exercise-db (Unlicense)<br>التطبيق مش بديل عن الدكتور أو العلاج الطبيعي</p>`;
}
BIND.me = () => {
  bindSeg('libtabs', v => { libTab = v; });
  $$('[data-split]').forEach(b => b.addEventListener('click', () => {
    if ((S.split || 'full') === b.dataset.split) return;
    S.split = b.dataset.split; const l = S.logs[today()]; if (l && !started(today())) delete l.w;
    save(); toast(S.split === 'focus' ? 'Focus Days • من التمرين الجاي' : 'Full Body • من التمرين الجاي'); render(true);
  }));
  $$('[data-theme-set]').forEach(b => b.addEventListener('click', () => { S.theme = b.dataset.themeSet; save(); applyTheme(); render(true); }));
  const sn = $('#sndToggle'); if (sn) sn.addEventListener('change', () => { S.sound = sn.checked; save(); if (sn.checked) { unlockAudio(); sound('done'); } });
  const stt = $('#sndTest'); if (stt) stt.addEventListener('click', () => { unlockAudio(); sound('tick'); setTimeout(() => sound('tick'), 1000); setTimeout(() => sound('tick'), 2000); setTimeout(() => sound('done'), 3000); });
  $$('[data-lang]').forEach(b => b.addEventListener('click', async () => { if ((S.lang || 'ar') === b.dataset.lang) return; S.lang = b.dataset.lang; save(); await syncPush(); location.reload(); }));
  const st = $('#start'); if (st) st.addEventListener('change', e => { if (e.target.value) { S.start = e.target.value; save(); toast('اتحفظ'); syncPush(); } });
  bindNotif();
  bindSteps();
  bindCloud();
  const ra = $('#resetAll'); if (ra) ra.addEventListener('click', resetSheet);
  const ex = $('#exp'); if (ex) ex.addEventListener('click', exportData);
  const im = $('#imp'); if (im) im.addEventListener('change', importData);
};
function vEdit() {
  let h = `${backTo('me:profile', 'بياناتي')}${header('تعديل بياناتي')}`;
  PROFILE.forEach(([sec, rows]) => {
    h += `<h2>${sec}</h2><div class="card">` + rows.map(([k, l]) => `<div class="field col"><label>${l}</label><input class="wide" data-pk="${k}" value="${esc(pv(k))}"></div>`).join('') + '</div>';
  });
  return h + `<div class="stickybar"><button class="btn" id="pSave">${ic('check')}حفظ</button></div>`;
}
BIND.edit = () => {
  $('#pSave').addEventListener('click', () => { $$('[data-pk]').forEach(i => { S.profile[i.dataset.pk] = i.value.trim(); }); save(); toast('اتحفظ'); go('me:profile'); });
};
function vExi(k) {
  const e = exInfo(k), back = `<button class="back" data-go="${exiFrom}">${ic('back')}رجوع</button>`;
  if (!EX[k]) return back + media(null, esc(e.name), e.ar, 'big') + lastLine(k) + exRankCard(k) + (strengthCard(k) || '<p class="small center">لسه مفيش جلسات</p>');   // your own exercise
  return `${back}
    ${media(e.img, e.name, e.ar + ' • ' + e.machine, 'big').replace('<span class="chip glass cap">', lvChip(k) + '<span class="chip glass cap">')}
    ${lastLine(k)}
    ${exRankCard(k)}
    ${strengthCard(k)}
    <div class="tiles" style="grid-template-columns:1fr 1fr"><div class="tile"><b>${nr(e.sets)}</b><span>مجموعات</span></div><div class="tile"><b>${nr(e.rest)}</b><span>راحة</span></div></div>
    <p class="xr-src">${L2('2–3 مجموعات × 8–15 عدة (ACSM 2009). الراحة: دقيقتين للتمارين الكبيرة اللي بتشغّل أكتر من مفصل، ودقيقة ونص للمتوسطة، ودقيقة للصغيرة (ACSM 2009 • Schoenfeld 2016 • Grgic 2018).',
      '2–3 sets × 8–15 reps (ACSM 2009). Rest: 2 min for big multi-joint lifts, 90 s for medium ones, 1 min for small ones (ACSM 2009 • Schoenfeld 2016 • Grgic 2018).')}</p>
    ${isOpenEx(k) ? '' : `<div class="callout lockcall">${ic('lock')}<span>${L2(`مقفول لحد رتبة ${lockRank(k)[1]} (مستوى ${UNLOCK[lvOf(k)]}). ابني الأساس بتمارين أسهل الأول، وهو هيفتح لوحده.`, `Locked until rank ${lockRank(k)[1]} (level ${UNLOCK[lvOf(k)]}). Build the base with easier exercises first; it opens by itself.`)}</span></div>`}
    <div class="card"><div class="lvwhy">${lvChip(k)}<span>${lvWhy(k)}</span></div><div class="small">${e.muscles}</div><ol class="steps-ol">${e.steps.map(x => `<li>${nr(x)}</li>`).join('')}</ol>
    <h3 style="color:var(--bad)">تجنّب</h3><ul class="steps-ol">${e.avoid.map(x => `<li>${x}</li>`).join('')}</ul>
    ${e.neck ? `<div class="callout">${ic('shield')}<span>${e.neck}</span></div>` : ''}
    ${ALT[k] ? `<button class="act wide" data-go="exi:${ALT[k]}">${ic('swap')}<span>البديل<small class="ltr">${EX[ALT[k]].name}</small></span></button>` : ''}</div>`;
}
BIND.exi = () => startFlip();

// ------------------------------------------------------------------ steps (optional task: type today's steps from the Health app)
const STEPS_GOAL = 7000;
const stepsOf = d => +(S.steps || {})[d] || 0;
const kfmt = n => Math.round(n).toLocaleString('en-US');
function stepsSheet(d) {
  const v = stepsOf(d);
  sheet(`<h3 class="sh-t">خطوات ${d === today() ? 'النهارده' : nice(d)}</h3><p class="small">الهدف ${kfmt(STEPS_GOAL)} خطوة • انسخ الرقم من تطبيق Health</p>
    <div class="winput"><input id="stIn" inputmode="numeric" placeholder="—" value="${v || ''}"><button class="btn" id="stSave">حفظ</button></div>
    ${v ? `<button class="tlink muted" id="stDel" style="width:100%;justify-content:center">${ic('trash')}امسح</button>` : ''}`, (m, close) => {
    const inp = m.querySelector('#stIn'); setTimeout(() => inp.focus(), 250);
    m.querySelector('#stSave').addEventListener('click', () => {
      const x = num(inp.value.replace(/[,،٬\s]/g, '')); if (x == null || x < 0 || x > 150000) return toast('اكتب رقم صح');
      (S.steps = S.steps || {})[d] = Math.round(x); save(); close(); render(true);
    });
    const del = m.querySelector('#stDel'); if (del) del.addEventListener('click', () => { delete S.steps[d]; save(); close(); render(true); });
  });
}
function bindSteps() {
  const t = $('#stToggle'); if (t) t.addEventListener('change', () => { S.stepsOn = t.checked; save(); toast(t.checked ? 'هتلاقيها في مهام النهارده' : 'اتشالت من المهام'); });
}

// ------------------------------------------------------------------ cloud backup (encrypted on the phone, the server only keeps the locked copy)
// Your password makes two things on the phone: where the copy is kept, and the key that locks it. The password itself never leaves the phone.
const b64 = buf => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1] || ''); fr.readAsDataURL(new Blob([buf])); });
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function cloudKeys(pw) {
  const e = new TextEncoder(), base = await crypto.subtle.importKey('raw', e.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = async salt => new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: e.encode(salt), iterations: 250000, hash: 'SHA-256' }, base, 256));
  return { id: [...await bits('rankup-cloud-id')].map(x => x.toString(16).padStart(2, '0')).join(''), k: await b64(await bits('rankup-cloud-key')) };
}
async function seal(obj, k) {
  const key = await crypto.subtle.importKey('raw', unb64(k), 'AES-GCM', false, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
  return await b64(iv) + '.' + await b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(obj))));
}
async function unseal(str, k) {
  const [iv, ct] = str.split('.'), key = await crypto.subtle.importKey('raw', unb64(k), 'AES-GCM', false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(ct))));
}
async function backupData() {   // everything + the photos in your list (never the cloud key itself)
  const ids = new Set((S.photos || []).map(p => p.id));
  const photosData = (await pall().catch(() => [])).filter(p => ids.has(p.id));
  return Object.assign({}, S, { photosData, cloud: undefined });
}
async function applyBackup(s, cloud) {   // replaces everything on this phone, then reopens the app
  const photos = s.photosData || []; delete s.photosData;
  await Promise.all(photos.map(pput));
  s.cloud = cloud || S.cloud || null;
  localStorage.setItem(KEY, JSON.stringify(s));
  location.reload();
}
let cloudBusy = false;
async function cloudSync(force) {   // weekly by itself, or now when asked
  const c = S.cloud; if (!c || !self.PUSH_URL || cloudBusy) return;
  if (!force && c.at && diffDays(today(), c.at) < 7) return;
  cloudBusy = true;
  try {
    const r = await pushFetch('/backup/put', { id: c.id, data: await seal(await backupData(), c.k) });
    if (!r.ok) throw new Error('server ' + r.status);
    c.at = today(); S.lastBackup = today(); save();
    if (force) toast('اتعملت نسخة على السحابة ✓'); else if (route === 'me') render(true);
  } catch (e) { if (force) toast('مقدرتش أعمل النسخة. اتأكد من النت'); report('cloud', e); }
  cloudBusy = false;
}
function cloudCard() {
  const c = S.cloud;
  if (!c) return `<div class="card"><b>نسخة على السحابة</b>
    <p class="small" style="margin:4px 0 10px">كل أسبوع لوحدها: كل بياناتك وصورك، متقفولة بكلمة سر انت بس اللي تعرفها. لو غيّرت الموبايل، اكتب نفس كلمة السر وهترجعلك.</p>
    <input class="pw" id="cbPw" type="password" placeholder="كلمة سر (8 حروف على الأقل)" autocomplete="new-password">
    <button class="btn" id="cbOn">${ic('up')}فعّل (أو رجّع نسختك)</button>
    <p class="small" style="margin-bottom:0">لو نسيت كلمة السر، محدش يقدر يفتح النسخة. اكتبها في مكان آمن.</p></div>`;
  return `<div class="card"><b>نسخة على السحابة ✓</b>
    <p class="small" style="margin:4px 0 10px">${c.at ? 'آخر نسخة: ' + nice(c.at) : 'أول نسخة هتتعمل دلوقتي'} • بتتعمل لوحدها كل أسبوع</p>
    <button class="btn ghost" id="cbNow">${ic('up')}اعمل نسخة دلوقتي</button>
    <button class="tlink muted" id="cbOff" style="width:100%;justify-content:center">${ic('x')}وقّف وامسح النسخة من السحابة</button></div>`;
}
function bindCloud() {
  const on = $('#cbOn');
  if (on) on.addEventListener('click', async () => {
    const pw = $('#cbPw').value; if (pw.length < 8) return toast('كلمة السر 8 حروف على الأقل');
    on.disabled = true; toast('لحظة...');
    try {
      const keys = await cloudKeys(pw);
      const r = await pushFetch('/backup/get', { id: keys.id });
      if (r.ok) {   // there is already a copy with this password (a new phone?)
        const { data, at } = await r.json();
        let s = null; try { s = await unseal(data, keys.k); } catch (e) { s = null; }
        if (s && await ask(`لقيت نسخة بكلمة السر دي من يوم ${nice(iso(new Date(at)))}. ترجّعها مكان بياناتك الحالية؟`, { yes: 'رجّعها' })) return applyBackup(s, Object.assign(keys, { at: today() }));
        if (!(await ask('هتتعمل نسخة جديدة مكان القديمة اللي على السحابة. تكمّل؟', { yes: 'كمّل' }))) { on.disabled = false; return; }
      } else if (r.status !== 404) throw new Error('server ' + r.status);
      S.cloud = keys; save(); render(true); cloudSync(true);
    } catch (e) { toast('مفيش نت أو السيرفر مش راد'); report('cloud-on', e); on.disabled = false; }
  });
  const now = $('#cbNow'); if (now) now.addEventListener('click', () => { toast('لحظة...'); cloudSync(true); });
  const off = $('#cbOff');
  if (off) off.addEventListener('click', async () => {
    if (!(await ask('توقف النسخة على السحابة؟ النسخة اللي هناك هتتمسح.', { yes: 'وقّف وامسح', danger: true }))) return;
    try { await pushFetch('/backup/del', { id: S.cloud.id }); } catch (e) { /* offline: it expires by itself */ }
    S.cloud = null; save(); render(true); toast('اتوقفت');
  });
}

// ------------------------------------------------------------------ neck pain alert (a week of pain 5+ → see a physiotherapist)
function painAlert(t) {
  if (S.painAck && diffDays(t, S.painAck) < 7) return false;
  const r = [...Array(7)].map((_, i) => addDays(t, -i)).map(d => {
    const p = (S.pain || {})[d]; if (p != null) return p >= 5;
    const l = S.logs[d]; return l && l.neck ? l.neck !== 'g' : null;   // the neck check before a workout (yellow = 5–6, red = 7–10)
  }).filter(x => x != null);
  return r.length >= 3 && r.every(Boolean);
}
const painCard = () => `<div class="note bad"><span class="ic">${ic('shield')}</span><span><b>رقبتك بتوجعك بقالها أسبوع</b><br>كل تقييماتك 5 أو أكتر. اكشف عند دكتور علاج طبيعي، وخلّي التمرين خفيف لحد ما تكشف. لو في تنميل أو ضعف في دراعك، روح فورًا.</span><button class="go" id="painOk">حاضر</button></div>`;

// ------------------------------------------------------------------ undo a quick task, start everything over
function undoQuest(id, d) {
  withUndo(id === 'water' ? 'اتشالت كوباية' : id === 'breaks' ? 'اتشالت استراحة' : 'اتلغى', () => {
    if (id === 'water') foodRec(d).water = Math.max(0, (+foodRec(d).water || 0) - 250);
    else if (id === 'breaks') { const b = recOf('breaks'); b[d] = Math.max(0, (+b[d] || 0) - 1); if (!b[d]) delete b[d]; }
    else if (id === 'neck') delete recOf('neck')[d];
  });
}
function resetSheet() {
  sheet(`<h3 class="sh-t">تبدأ من الأول؟</h3>
    <p class="small">هيتمسح كل التقدّم: التمارين والأوزان والصور والبرامج والـ XP. بياناتك الشخصية والإعدادات بتفضل زي ما هي.</p>
    <button class="btn ghost" id="rsBackup">${ic('down')}احفظ نسخة الأول</button>
    <div class="field"><label>أول يوم في البداية الجديدة</label><input type="date" id="rsStart" value="${today()}" style="width:160px;font-size:15px"></div>
    <button class="btn danger" id="rsGo">${ic('trash')}امسح وابدأ من جديد</button>
    <button class="btn ghost" data-close>لأ، رجوع</button>`, (m, close) => {
    m.querySelector('#rsBackup').addEventListener('click', exportData);
    m.querySelector('#rsGo').addEventListener('click', async () => {
      if (!(await ask('متأكد؟ مش هترجع غير من نسخة احتياطية.', { yes: 'امسح كله', danger: true }))) return;
      const keep = { profile: S.profile, theme: S.theme, notif: S.notif, lang: S.lang, stepsOn: S.stepsOn, cloud: S.cloud, lastBackup: S.lastBackup };
      try { (await pall()).forEach(p => pdel(p.id)); } catch (e) { /* no photos */ }
      localStorage.setItem(KEY, JSON.stringify(Object.assign(keep, { start: m.querySelector('#rsStart').value || today() })));
      S = load(); QUEUE.length = 0; Object.keys(ANIM).forEach(k => delete ANIM[k]); qDay = null;
      close(); toast('بداية جديدة 🚀'); syncPush(); go('today', { top: true });
    });
  });
}

// ------------------------------------------------------------------ before / after photo slider
let cmpA = null, cmpB = null;
function baSlider(ph) {
  const a = ph.find(p => p.id === cmpA) || ph[0], b = ph.find(p => p.id === cmpB) || ph[ph.length - 1];
  const opts = sel => ph.map(p => `<option value="${p.id}" ${p.id === sel.id ? 'selected' : ''}>${nice(p.d)}</option>`).join('');
  return `<div class="ba" id="ba" style="--x:50%"><img data-pid="${b.id}" alt=""><div class="ba-before"><img data-pid="${a.id}" alt=""></div>
      <div class="ba-line"><span>${ic('swap')}</span></div><span class="chip glass ba-l">قبل</span><span class="chip glass ba-r">بعد</span></div>
    <div class="ba-pick"><label>قبل<select id="baA">${opts(a)}</select></label><label>بعد<select id="baB">${opts(b)}</select></label></div>`;
}
function bindSlider() {
  const ba = $('#ba'); if (!ba) return;
  let drag = false;
  const set = e => { const r = ba.getBoundingClientRect(); ba.style.setProperty('--x', Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)) + '%'); };
  ba.addEventListener('pointerdown', e => { drag = true; try { ba.setPointerCapture(e.pointerId); } catch (x) { /* old browser */ } set(e); });
  ba.addEventListener('pointermove', e => { if (drag) set(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => ba.addEventListener(t, () => { drag = false; }));
  $('#baA').addEventListener('change', e => { cmpA = e.target.value; render(true); });
  $('#baB').addEventListener('change', e => { cmpB = e.target.value; render(true); });
}

// ------------------------------------------------------------------ misc
function copyText(t, msg = 'اتنسخت • ابعتهالي') {
  t = T(t);
  const done = () => toast(msg);
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).then(done).catch(() => fallbackCopy(t, done));
  fallbackCopy(t, done);
}
function fallbackCopy(t, done) {
  const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length);
  try { document.execCommand('copy'); done(); } catch (e) { toast('انسخها يدوي'); }
  ta.remove();
}
function exportData() {   // backup = all data + the photos
  const ids = new Set((S.photos || []).map(p => p.id));
  pall().catch(() => []).then(all => all.filter(p => ids.has(p.id))).then(photosData => {   // only photos that are in your list
    const name = 'rankup-backup-' + today() + '.json';
    const blob = new Blob([JSON.stringify(Object.assign({}, S, { photosData, cloud: undefined }))], { type: 'application/json' });
    const file = new File([blob], name, { type: 'application/json' });
    S.lastBackup = today(); save();
    if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
}
function importData(e) {
  const f = e.target.files[0]; if (!f) return;
  f.text().then(async t => {
    const s = JSON.parse(t);
    if (!s || !s.start || !s.logs) throw new Error('bad');
    if (!(await ask('ده هيستبدل كل البيانات الحالية بالنسخة دي. تكمّل؟', { yes: 'استبدل' }))) return;
    toast('اترجعت'); return applyBackup(s);
  }).catch(() => toast('الملف ده مش نسخة صح'));
}
// screen stays on during a workout (where the phone supports it)
let wake = null, wantWake = false;
function keepAwake(on) {
  wantWake = on;
  if (!('wakeLock' in navigator)) return;
  if (on && !wake) navigator.wakeLock.request('screen').then(l => { wake = l; l.addEventListener('release', () => { wake = null; }); }).catch(() => {});
  if (!on && wake) { wake.release().catch(() => {}); wake = null; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; if (wantWake) keepAwake(true); });
// ------------------------------------------------------------------ timer sounds (iPhone allows sound only after the first tap)
// tick = each of the last 3 seconds • go = start • side = switch sides • next = next move • done = finished (chime + flash)
let actx = null;
function unlockAudio() {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    if (!unlockAudio.done) { const b = actx.createBuffer(1, 1, 22050), src = actx.createBufferSource(); src.buffer = b; src.connect(actx.destination); src.start(0); unlockAudio.done = true; }
  } catch (e) { /* no audio */ }
}
document.addEventListener('pointerdown', unlockAudio, { passive: true });
document.addEventListener('touchend', unlockAudio, { passive: true });
function tone(freq, at, dur, vol, type = 'sine') {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(actx.destination); o.start(at); o.stop(at + dur + 0.03);
}
function sweep(f0, f1, at, dur, vol) {
  const o = actx.createOscillator(), g = actx.createGain(), lp = actx.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dur);
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, at); lp.frequency.exponentialRampToValueAtTime(4200, at + dur);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + dur * 0.85); g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.08);
  o.connect(lp).connect(g).connect(actx.destination); o.start(at); o.stop(at + dur + 0.12);
}
function flash() { const f = document.createElement('div'); f.className = 'flash'; document.body.appendChild(f); setTimeout(() => f.remove(), 700); }
function sound(kind) {
  if (kind === 'done') { flash(); if (navigator.vibrate) navigator.vibrate([250, 120, 250]); }
  if (S.sound === false || !actx) return;
  try {
    if (actx.state === 'suspended') actx.resume();
    const t = actx.currentTime + 0.02;
    if (kind === 'tick') tone(1000, t, 0.09, 0.4, 'triangle');
    else if (kind === 'go') { tone(880, t, 0.16, 0.55); tone(1320, t + 0.15, 0.22, 0.55); }
    else if (kind === 'side') { tone(988, t, 0.12, 0.5); tone(988, t + 0.18, 0.12, 0.5); }
    else if (kind === 'next') { tone(784, t, 0.14, 0.5); tone(1047, t + 0.14, 0.2, 0.5); }
    else if (kind === 'coin') { tone(1568, t, 0.09, 0.3, 'triangle'); tone(2349, t + 0.06, 0.26, 0.22); }
    else if (kind === 'rankup') { tone(784, t, 0.1, 0.4, 'triangle'); tone(1047, t + 0.08, 0.1, 0.4, 'triangle'); tone(1568, t + 0.16, 0.4, 0.35, 'triangle'); tone(2093, t + 0.2, 0.5, 0.08); }
    else if (kind === 'chest') [0, 0.36, 0.72].forEach((d, k) => { tone(160 + k * 30, t + d, 0.09, 0.6, 'square'); tone(90, t + d, 0.12, 0.5); });
    else if (kind === 'slam') { tone(60, t, 0.6, 0.85); tone(120, t, 0.35, 0.5, 'triangle'); tone(1568, t + 0.05, 0.5, 0.12); tone(2093, t + 0.12, 0.6, 0.08); }
    else if (kind === 'level' || kind === 'rank') {
      const R = kind === 'rank';
      sweep(130, R ? 1300 : 900, t, 0.55, 0.13);   // power charging up
      tone(55, t + 0.52, 1.2, 0.75); tone(110, t + 0.52, 0.9, 0.45);   // impact
      const ch = R ? [[440, 0], [554, 0.08], [659, 0.16], [880, 0.24], [1109, 0.32], [1319, 0.4]] : [[523, 0], [659, 0.09], [784, 0.18], [1047, 0.27]];
      ch.forEach(([f, d], k) => tone(f, t + 0.54 + d, k === ch.length - 1 ? 1.2 : 0.5, 0.32, 'triangle'));
      tone(2093, t + 0.95, 1.3, 0.07); tone(2637, t + 1.05, 1.1, 0.05);   // shimmer
    }
    else if (kind === 'done') [[784, 0], [988, 0.13], [1319, 0.26], [784, 0.6], [988, 0.73], [1319, 0.86]].forEach(([f, d], k) => tone(f, t + d, k % 3 === 2 ? 0.4 : 0.16, 0.65));
  } catch (e) { /* no audio */ }
}
const beep = () => sound('done');
// ------------------------------------------------------------------ push notifications (sent by the RANK UP push server)
const NOTIF = [['gym', 'الجيم', 'سبت • اتنين • أربع', '18:00', 30], ['walk', 'المشي', 'حد • تلات', '19:00', 0], ['weigh', 'الوزن', 'كل يوم', '10:30', 0],
  ['report', 'رسالة الخميس', 'كل خميس', '20:00', 0], ['backup', 'النسخة الاحتياطية', 'كل أسبوعين (جمعة)', '12:00', 0],
  ['neck', 'روتين الرقبة', 'كل يوم', '13:00', 0], ['quests', 'مهام اليوم', 'كل يوم بالليل', '21:30', 0],
  ['desk', 'استراحة المكتب', 'الحد–الخميس', '11:00', 0]];
function notifPrefs() {
  const p = (S.notif && S.notif.prefs) || {}, o = {};
  NOTIF.forEach(([k, , , t, b]) => { o[k] = Object.assign({ on: true, time: t, before: b }, k === 'desk' ? { to: '19:00', every: 60 } : {}, p[k] || {}); });
  return o;
}
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const pushFetch = (path, body) => fetch(self.PUSH_URL + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
function b64uBytes(s) {
  const t = s.split('-').join('+').split('_').join('/');
  const b = atob(t + '='.repeat((4 - t.length % 4) % 4));
  return Uint8Array.from(b, c => c.charCodeAt(0));
}
async function currentSub() { try { return await (await navigator.serviceWorker.ready).pushManager.getSubscription(); } catch (e) { return null; } }
function notifCard() {
  const on = S.notif && S.notif.on;
  if (!self.PUSH_URL) return `<div class="note info"><span class="ic">${ic('info')}</span><span>الإشعارات لسه بتتجهز.</span></div>`;
  if (!pushSupported() || (isIOS() && !standalone()))
    return `<div class="note warn"><span class="ic">${ic('info')}</span><span>${isIOS() ? 'الإشعارات بتشتغل بس لما تفتح RANK UP من أيقونته على الشاشة الرئيسية (مش من Safari).' : 'المتصفح ده مش بيدعم الإشعارات.'}</span></div>`;
  if (Notification.permission === 'denied')
    return `<div class="note warn"><span class="ic">${ic('info')}</span><span>الإشعارات مقفولة. افتحها من إعدادات الآيفون: Settings ← Notifications ← RANK UP.</span></div>`;
  if (!on) return `<div class="card"><p class="small" style="margin-top:0">تفكير بمواعيد الجيم والمشي والوزن ورسالة الخميس، حتى لو التطبيق مقفول.</p><button class="btn" id="nOn">${ic('bolt')}فعّل الإشعارات</button><div class="small ltr" id="nStatus" style="text-align:center;font-size:11.5px"></div></div>`;
  const p = notifPrefs();
  return `<div class="card"><div class="nrow" style="border:0;padding:0 0 8px"><span class="nok">${ic('check')}</span><div class="nlab"><b>الإشعارات شغالة</b><small>${NOTIF.filter(([k]) => p[k].on).length} تنبيهات متفعّلة</small></div></div>
    <button class="btn ghost" id="nTest">${ic('bolt')}جرّب إشعار دلوقتي</button>
    <details class="acc flat"><summary><span class="ico">${ic('cal')}</span>المواعيد<span class="chev">${ic('chev')}</span></summary><div class="in">${NOTIF.map(([k, l, sub]) => `<div class="nrow">
      <label class="switch"><input type="checkbox" data-non="${k}" ${p[k].on ? 'checked' : ''}><span></span></label>
      <div class="nlab"><b>${l}</b><small>${sub}${k === 'gym' ? ` • قبلها <select data-nbefore="gym">${[0, 15, 30, 60].map(m => `<option value="${m}" ${+p.gym.before === m ? 'selected' : ''}>${m} د</option>`).join('')}</select>` : ''}${k === 'desk' ? ` • كل <select data-nevery="desk">${[45, 60, 90, 120].map(m => `<option value="${m}" ${+p.desk.every === m ? 'selected' : ''}>${m} د</option>`).join('')}</select>` : ''}</small></div>
      ${k === 'desk' ? '' : `<input type="time" data-ntime="${k}" value="${p[k].time}" ${p[k].on ? '' : 'disabled'}>`}</div>
      ${k === 'desk' ? `<div class="nrow nsub"><span>من</span><input type="time" data-ntime="desk" value="${p.desk.time}" ${p.desk.on ? '' : 'disabled'}><span>لحد</span><input type="time" data-nto="desk" value="${p.desk.to}" ${p.desk.on ? '' : 'disabled'}></div>` : ''}`).join('')}
    <button class="tlink muted" id="nOff" style="width:100%;justify-content:center">${ic('x')}وقّف كل الإشعارات</button>
    <div class="small ltr" id="nStatus" style="text-align:center;font-size:11.5px"></div></div></details></div>`;
}
const APP_VERSION = '2026.12.03-b';
// send a short error report to the push server (no personal data), so problems on the phone can be found
function report(step, e, info = '') {
  if (!self.PUSH_URL) return;
  fetch(self.PUSH_URL + '/log', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ step, err: e ? (e.name || '') + ': ' + (e.message || String(e)) : '', info: APP_VERSION + ' ' + info }) }).catch(() => {});
}
async function syncPush() {
  if (!self.PUSH_URL || !(S.notif && S.notif.on)) return false;
  const sub = await currentSub(); if (!sub) { report('sync', null, 'no subscription on phone'); return false; }
  try {
    const r = await pushFetch('/subscribe', { subscription: sub.toJSON(), prefs: notifPrefs(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, start: S.start, lang: S.lang || 'ar' });
    if (!r.ok) throw new Error('server ' + r.status);
    return true;
  } catch (e) { report('sync', e); toast('مقدرتش أوصل لسيرفر الإشعارات: ' + (e.message || e)); return false; }
}
async function enablePush() {
  let step = 'permission';
  try {
    const perm = await Notification.requestPermission();   // must be the first thing after the tap (iPhone rule)
    if (perm !== 'granted') { report('permission', null, 'answer=' + perm); toast('الإشعارات مش مسموحة (' + perm + ')'); render(true); return; }
    step = 'service-worker';
    const reg = await navigator.serviceWorker.ready;
    step = 'server-key';
    const kr = await fetch(self.PUSH_URL + '/vapid'); if (!kr.ok) throw new Error('server ' + kr.status);
    const { key } = await kr.json();
    step = 'subscribe';
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uBytes(key) });
    S.notif = { on: true, prefs: notifPrefs() }; save();
    step = 'register';
    if (await syncPush()) { report('enabled', null, 'ok ' + new URL(sub.endpoint).host); toast('الإشعارات اتفعّلت ✓'); refreshEndpoint(); }
    render(true);
  } catch (e) { report(step, e); toast('مشكلة في خطوة ' + step + ': ' + (e.message || e)); render(true); }
}
async function notifStatus() {
  const el = $('#nStatus'); if (!el) return;
  const sub = await currentSub();
  el.textContent = `${APP_VERSION} • الإذن: ${'Notification' in window ? Notification.permission : '—'} • ${sub ? 'متسجّل ✓ ' + new URL(sub.endpoint).host : 'مش متسجّل'}`;
}
async function disablePush() {
  const sub = await currentSub();
  if (sub) { try { await pushFetch('/unsubscribe', { endpoint: sub.endpoint }); } catch (e) { /* offline */ } await sub.unsubscribe().catch(() => {}); }
  S.notif = Object.assign({}, S.notif, { on: false }); save(); toast('الإشعارات اتوقفت'); render(true);
}
let notifTimer = null;
let reportedView = false;
function bindNotif() {
  notifStatus();
  if (!reportedView) {   // once per app launch: tell the server what this phone supports (no personal data)
    reportedView = true;
    currentSub().then(sub => report('view', null, ['push=' + pushSupported(), 'ios=' + isIOS(), 'standalone=' + standalone(),
      'perm=' + ('Notification' in window ? Notification.permission : 'none'), 'on=' + !!(S.notif && S.notif.on), 'sub=' + !!sub,
      'sw=' + !!(navigator.serviceWorker && navigator.serviceWorker.controller)].join(' ')));
  }
  const on = $('#nOn'); if (on) on.addEventListener('click', enablePush);
  const off = $('#nOff'); if (off) off.addEventListener('click', async () => { if (await ask('توقف كل الإشعارات؟', { yes: 'وقّف' })) disablePush(); });
  const tst = $('#nTest');
  if (tst) tst.addEventListener('click', async () => {
    const sub = await currentSub(); if (!sub) return toast('فعّل الإشعارات الأول');
    try {
      if (!(await syncPush())) return;
      const r = await (await pushFetch('/test', { endpoint: sub.endpoint })).json();
      if (!r.ok) report('test', null, 'push service ' + r.status + ' ' + (r.error || ''));
      toast(r.ok ? 'اتبعت. اقفل التطبيق وشوف' : 'مقدرتش أبعت (' + (r.status || r.error) + ')');
    } catch (e) { report('test', e); toast('مفيش نت'); }
  });
  const changed = () => { clearTimeout(notifTimer); notifTimer = setTimeout(syncPush, 600); };
  $$('[data-non]').forEach(x => x.addEventListener('change', () => { const p = notifPrefs(); p[x.dataset.non].on = x.checked; S.notif.prefs = p; save(); changed(); render(true); }));
  $$('[data-ntime]').forEach(x => x.addEventListener('change', () => { if (!x.value) return; const p = notifPrefs(); p[x.dataset.ntime].time = x.value; S.notif.prefs = p; save(); changed(); toast('اتحفظ'); }));
  $$('[data-nto]').forEach(x => x.addEventListener('change', () => { if (!x.value) return; const p = notifPrefs(); p.desk.to = x.value; S.notif.prefs = p; save(); changed(); toast('اتحفظ'); }));
  $$('[data-nevery]').forEach(x => x.addEventListener('change', () => { const p = notifPrefs(); p.desk.every = +x.value; S.notif.prefs = p; save(); changed(); toast('اتحفظ'); }));
  $$('[data-nbefore]').forEach(x => x.addEventListener('change', () => { const p = notifPrefs(); p.gym.before = +x.value; S.notif.prefs = p; save(); changed(); toast('اتحفظ'); }));
}
// rest timer push: lock the phone during a rest and the server sends a notification at the exact end (needs notifications on)
let pushEndpoint = null, restPushed = false;
const refreshEndpoint = () => currentSub().then(x => { pushEndpoint = x ? x.endpoint : null; }).catch(() => {});
function restPush(on) {
  if (!self.PUSH_URL || !(S.notif && S.notif.on) || !pushEndpoint) return;
  const send = (path, body) => { try { navigator.sendBeacon(self.PUSH_URL + path, new Blob([JSON.stringify(body)], { type: 'text/plain' })); } catch (e) { /* offline */ } };
  if (on) { send('/timer', { endpoint: pushEndpoint, at: restEnd }); restPushed = true; }
  else if (restPushed) { send('/timer/cancel', { endpoint: pushEndpoint }); restPushed = false; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { if (restEnd > Date.now() + 3000) restPush(true); } else restPush(false); });
// open the right screen from a notification (./#weight, ./#week, ./#settings)
function openFromLink(href) {
  const h = (href ? new URL(href).hash : location.hash).replace('#', '');
  if (!h) return;
  if (h === 'weight' || h === 'week') { progTab = h; go('progress', { top: true }); }
  else if (h === 'settings') go('me:data', { top: true });
  else if (h === 'neck' || h === 'break') { go('today', { top: true }); doQuest(h, today()); }
  history.replaceState(null, '', location.pathname + location.search);
}
window.addEventListener('hashchange', () => openFromLink());
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.open) openFromLink(e.data.open); });

// confirmation dialog (the app's own, not the browser's): resolves to true (yes) or false (no)
function ask(msg, opts = {}) {
  return new Promise(res => {
    const m = document.createElement('div'); m.className = 'cfm';
    m.innerHTML = `<div class="cfm-box" role="alertdialog" aria-modal="true"><p>${msg}</p><div class="cfm-btns">
      <button class="btn ghost" data-no>${opts.no || 'لأ'}</button><button class="btn ${opts.danger ? 'danger-fill' : ''}" data-yes>${opts.yes || 'أيوه'}</button></div></div>`;
    document.body.appendChild(m); requestAnimationFrame(() => m.classList.add('in'));
    const done = v => { m.classList.remove('in'); setTimeout(() => m.remove(), 180); res(v); };
    m.querySelector('[data-yes]').addEventListener('click', () => done(true));
    m.querySelector('[data-no]').addEventListener('click', () => done(false));
    m.addEventListener('click', e => { if (e.target === m) done(false); });
  });
}
// undo bar: a quick change can be taken back for a few seconds
let snackT = null;
function snack(msg, undo, label) {
  $$('.snack').forEach(x => x.remove()); clearTimeout(snackT);
  const el = document.createElement('div'); el.className = 'snack';
  el.innerHTML = `<span>${msg}</span>${undo ? `<button>${label || ic('undo') + 'تراجع'}</button>` : ''}`;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('in'));
  if (undo) el.querySelector('button').addEventListener('click', () => { el.remove(); clearTimeout(snackT); undo(); });
  snackT = setTimeout(() => { el.classList.remove('in'); setTimeout(() => el.remove(), 250); }, label ? 12000 : 4500);
}
function withUndo(msg, change) {
  const snap = JSON.stringify(S);
  change(); save(); render(true);
  snack(msg, () => { S = JSON.parse(snap); saveN++; save(); render(true); });
}
function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 1800); }

render();
openFromLink();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const hadSW = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(reg => {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });   // check for a new version every time you come back
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {   // a new version just took over
    if (!hadSW || updateReload.done) return;
    updateReload.done = true;
    snack('نسخة جديدة جاهزة', quietReload, 'حدّث');
  });
}
function updateReload() { }
function quietReload() { location.reload(); }
// splash: the badge drops in, the chevrons rank up, then the home screen pops in
(function splash() {
  const sp = $('#splash'); if (!sp) return;
  let again = false; try { again = !!(sessionStorage.getItem('rkSplash') || sessionStorage.getItem('rkNoSplash')); sessionStorage.setItem('rkSplash', '1'); sessionStorage.removeItem('rkNoSplash'); } catch (e) { }
  if (again) { sp.remove(); return; }   // already played since you opened the app
  const bye = () => {   // the splash fades off a home screen that's already there: one smooth reveal, no second load
    if (sp.classList.contains('out')) return;
    sp.classList.add('out');
    if (!RM.matches) $('#app').animate([{ transform: 'scale(.97)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    setTimeout(() => sp.remove(), 380);
  };
  sp.addEventListener('click', bye);
  setTimeout(bye, RM.matches ? 250 : Math.max(300, 1650 - performance.now()));
})();
const idle = (f, ms) => setTimeout(() => (window.requestIdleCallback || (g => g()))(f, { timeout: 3000 }), ms);   // only when the phone isn't busy
idle(syncPush, 3000);
idle(refreshEndpoint, 2000);
idle(cloudSync, 4000);   // weekly cloud backup (when it's on)   // keep the server's copy of your reminder times up to date
