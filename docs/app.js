{
'use strict';
// ---------- נתונים ----------
const CATS = {
  history_il: ['היסטוריה של ישראל', 3], israel: ['מדינת ישראל', 2], neighbors: ['שכנות ואויבות', 2], leaders: ['מנהיגים לפי הסדר', 2],
  capitals: ['ערי בירה', 2], flags: ['דגלים', 2], geography: ['גיאוגרפיה', 2], history_world: ['היסטוריה עולמית', 2],
  music: ['מוזיקה', 2], literature: ['ספרות', 2], theater: ['תיאטרון', 1], entertainment: ['עולם הבידור', 2],
  sports: ['ספורט', 2], chemistry: ['כימיה', 1.5], journalism: ['עיתונות ואתיקה', 1.5], reading: ['הבנת הנקרא', 1], culture: ['תרבות כללית', 2]
};
const ALL = (window.QB || []).filter(q => CATS[q.c] && q.a && q.a.length === 4);
const BY_ID = {}; ALL.forEach(q => BY_ID[q.id] = q);
const BY_CAT = {}; ALL.forEach(q => (BY_CAT[q.c] = BY_CAT[q.c] || []).push(q));
// תחום בלי שאלות לא מוצג בכלל (לא בבחירת תחומים, לא בסטטיסטיקה ולא במבחנים)
Object.keys(CATS).forEach(c => { if (!BY_CAT[c] || !BY_CAT[c].length) delete CATS[c]; });
const LEVEL_SIZE = 10, EXAM_SIZE = 20, BLOCK = 5, PASS_LEVEL = 6, PASS_EXAM = 0.7;
const RANKS = [[0, 'טירון/ית'], [300, 'סקרן/ית'], [800, 'חובב/ת טריוויה'], [1600, 'ידען/ית'], [3000, 'מלומד/ת'], [5000, 'מומחה/ית'], [8000, 'פרופסור'], [12000, 'גאון/ית'], [18000, 'אנציקלופדיה מהלכת']];
const PRESETS = [
  { k: 'il', name: 'מבחן ישראלי', desc: 'היסטוריה, מדינת ישראל, מנהיגים, שכנות', cats: ['history_il', 'israel', 'leaders', 'neighbors'] },
  { k: 'order', name: 'לפי הסדר', desc: 'רמטכ״לים, ראשי ממשלה ונשיאים + היסטוריה', cats: ['leaders', 'history_il', 'history_world'] },
  { k: 'geo', name: 'מסביב לעולם', desc: 'ערי בירה, דגלים, גיאוגרפיה, שכנות', cats: ['capitals', 'flags', 'geography', 'neighbors'] },
  { k: 'arts', name: 'תרבות ובידור', desc: 'מוזיקה, ספרות, תיאטרון, בידור', cats: ['music', 'literature', 'theater', 'entertainment'] },
  { k: 'media', name: 'עיתונות וקריאה', desc: 'עיתונות ואתיקה, הבנת הנקרא, תרבות', cats: ['journalism', 'reading', 'culture'] },
  { k: 'sci', name: 'מדע וספורט', desc: 'כימיה, ספורט, היסטוריה עולמית', cats: ['chemistry', 'sports', 'history_world'] }
];
PRESETS.forEach(p => p.cats = p.cats.filter(c => CATS[c]));
for (let i = PRESETS.length - 1; i >= 0; i--) if (PRESETS[i].cats.length < 2) PRESETS.splice(i, 1);
const ACH = [
  ['first', 'צעד ראשון', 'סיימת שלב ראשון'], ['star3', 'מושלם!', '3 כוכבים בשלב'], ['lvl10', 'מטפס/ת', 'עברת 10 שלבים'], ['lvl30', 'הר אוורסט', 'עברת 30 שלבים'],
  ['exam1', 'עברת מבחן', 'עברת מבחן שלב ראשון'], ['examP', 'ציון 100', 'מבחן בלי אף טעות'], ['s3', 'בוער/ת', 'רצף של 3 ימים'], ['s7', 'שבוע שלם', 'רצף של 7 ימים'],
  ['s30', 'חודש של ידע', 'רצף של 30 ימים'], ['a100', 'מאה שאלות', 'ענית על 100 שאלות'], ['a500', 'חמש מאות', 'ענית על 500 שאלות'], ['a1000', 'אלף!', 'ענית על 1000 שאלות'],
  ['c10', 'קומבו 10', '10 תשובות נכונות ברצף'], ['fix20', 'לומד/ת מטעויות', 'תיקנת 20 טעויות'], ['daily', 'יעד יומי', 'השלמת את היעד היומי'], ['allcats', 'רב-תחומי/ת', 'ענית נכון בכל התחומים']
];
const DAILY_GOAL = 20;

// ---------- מצב ----------
const KEY = 'yedaonim_v1';
const fresh = () => ({ v: 1, xp: 0, coins: 50, unlocked: 1, levels: {}, exams: {}, seen: {}, stats: {}, mistakes: {}, fixed: 0,
  streak: { cur: 0, best: 0, last: null, freeze: 0 }, day: { date: null, answered: 0, goal: false }, ach: {}, answered: 0, correct: 0,
  bestCombo: 0, history: [], settings: { sound: true }, dailyDone: null });
let S;
try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || 'null') || {}); } catch (e) { S = fresh(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };

// ---------- כלים ----------
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rankOf = xp => { let i = 0; RANKS.forEach((r, k) => { if (xp >= r[0]) i = k; }); return i; };
const starsHTML = n => `<div class="stars">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;
const ICON = {
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  trophy: '<svg viewBox="0 0 24 24"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>'
};
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2600); }

// צלילים קצרים
let AC;
function beep(ok) {
  if (!S.settings.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const notes = ok ? [660, 880] : [220, 180];
    notes.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = ok ? 'sine' : 'square'; o.frequency.value = f; g.gain.setValueAtTime(.0001, AC.currentTime + i * .09); g.gain.exponentialRampToValueAtTime(ok ? .18 : .06, AC.currentTime + i * .09 + .01); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + i * .09 + .16); o.connect(g).connect(AC.destination); o.start(AC.currentTime + i * .09); o.stop(AC.currentTime + i * .09 + .2); });
  } catch (e) { }
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = $('#confetti'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const P = Array.from({ length: 140 }, () => ({ x: innerWidth / 2, y: innerHeight / 3, vx: (Math.random() - .5) * 12, vy: Math.random() * -12 - 3, s: 5 + Math.random() * 6, c: ['#ffc83d', '#ff6b4a', '#16a865', '#ffffff', '#5b8cff'][Math.floor(Math.random() * 5)], r: Math.random() * 6 }));
  let t = 0; (function f() { x.clearRect(0, 0, c.width, c.height); P.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .35; p.r += .2; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .6); x.restore(); }); if (++t < 110) requestAnimationFrame(f); else x.clearRect(0, 0, c.width, c.height); })();
}

// ---------- רצף יומי ----------
function checkStreak() {
  const t = today(), st = S.streak;
  if (st.last && st.cur > 0) {
    const gap = dayDiff(st.last, t);
    if (gap > 1) {
      const missed = gap - 1;
      if (st.freeze >= missed) { st.freeze -= missed; st.last = today(new Date(Date.now() - 864e5)); toast(`הגנת רצף נוצלה — הרצף שלך נשמר! 🔥`); }
      else { st.cur = 0; }
    }
  }
  if (S.day.date !== t) S.day = { date: t, answered: 0, goal: false };
  save();
}
function markPlayedToday() {
  const t = today(), st = S.streak;
  if (st.last === t) return false;
  st.cur = (st.last && dayDiff(st.last, t) === 1) ? st.cur + 1 : 1;
  st.last = t; st.best = Math.max(st.best, st.cur);
  return true;
}

// ---------- בחירת שאלות ----------
function diffWeights(level) {
  if (level <= 3) return [.75, .25, 0];
  if (level <= 8) return [.5, .4, .1];
  if (level <= 15) return [.35, .45, .2];
  if (level <= 30) return [.25, .45, .3];
  return [.15, .4, .45];
}
function pickDiff(w) { const r = Math.random(); return r < w[0] ? 1 : r < w[0] + w[1] ? 2 : 3; }
function weightedCat(cats, counts, max) {
  const opts = cats.filter(c => (counts[c] || 0) < (c === 'reading' ? 1 : max) && BY_CAT[c] && BY_CAT[c].length);
  if (!opts.length) return null;
  const tot = opts.reduce((s, c) => s + CATS[c][1], 0); let r = Math.random() * tot;
  for (const c of opts) { r -= CATS[c][1]; if (r <= 0) return c; } return opts[opts.length - 1];
}
function pickQuestion(cat, d, used) {
  const pool = BY_CAT[cat].filter(q => !used.has(q.id) && !S.mistakes[q.id]);
  const unseen = pool.filter(q => !S.seen[q.id]);
  let cand = unseen.filter(q => q.d === d);
  if (!cand.length) cand = unseen.filter(q => Math.abs(q.d - d) === 1);
  if (!cand.length) cand = unseen;
  if (!cand.length) { cand = pool.slice().sort((a, b) => (S.seen[a.id] || 0) - (S.seen[b.id] || 0)).slice(0, 12); }
  if (!cand.length) return null;
  return cand[Math.floor(Math.random() * cand.length)];
}
// בונה סט שאלות מעורב: לפחות כמה תחומים שונים, ושילוב טעויות מהעבר
function buildSet({ size, level, cats = Object.keys(CATS), mistakesMax = 3, diff = null }) {
  const used = new Set(), out = [], counts = {};
  const due = Object.entries(S.mistakes).filter(([id]) => BY_ID[id] && cats.includes(BY_ID[id].c)).sort((a, b) => a[1].at - b[1].at).slice(0, mistakesMax);
  due.forEach(([id]) => { out.push(id); used.add(id); counts[BY_ID[id].c] = (counts[BY_ID[id].c] || 0) + 1; });
  const minCats = Math.min(cats.length, size >= 20 ? 8 : 5);
  const max = Math.max(2, Math.ceil(size / minCats));
  const w = diffWeights(level);
  let guard = 0;
  while (out.length < size && guard++ < 500) {
    const distinct = Object.keys(counts).length, left = size - out.length;
    let c;
    if (minCats - distinct >= left) c = weightedCat(cats.filter(x => !counts[x]), counts, max);
    if (!c) c = weightedCat(cats, counts, max);
    if (!c) c = weightedCat(cats, counts, 99);
    if (!c) break;
    const q = pickQuestion(c, diff || pickDiff(w), used);
    if (!q) { counts[c] = 99; continue; }
    out.push(q.id); used.add(q.id); counts[c] = (counts[c] || 0) + 1;
  }
  return shuffle(out);
}

// ערבוב מלא: כל זוג שלבים (1–2, 3–4, ...) מכסה את כל התחומים, ובכל שלב כל שאלה מתחום אחר.
// כל מבחן מכסה את כל התחומים.
function buildMixed({ size, level, covered = [], mistakesMax = 2 }) {
  const all = Object.keys(CATS), used = new Set(), out = [], inLevel = new Set();
  let queue = shuffle(all.filter(c => !covered.includes(c)));
  const w = diffWeights(level);
  // טעויות מהעבר — רק מתחומים שעדיין צריך לכסות, כדי לא לפגוע בפיזור
  Object.entries(S.mistakes).filter(([id]) => BY_ID[id]).sort((a, b) => a[1].at - b[1].at).forEach(([id]) => {
    const c = BY_ID[id].c;
    if (out.length < mistakesMax && queue.includes(c) && !inLevel.has(c)) { out.push(id); used.add(id); inLevel.add(c); queue = queue.filter(x => x !== c); }
  });
  const take = c => { const q = pickQuestion(c, pickDiff(w), used); if (q) { out.push(q.id); used.add(q.id); inLevel.add(c); } return !!q; };
  while (out.length < size && queue.length) take(queue.shift());
  let extra = shuffle(all.filter(c => !inLevel.has(c) && c !== 'reading'));
  while (out.length < size && extra.length) take(extra.shift());
  let guard = 0;
  while (out.length < size && guard++ < 50) take(all[Math.floor(Math.random() * all.length)]);
  return shuffle(out);
}
function levelCovered(n) {
  // בשלב זוגי — משלימים את התחומים שלא הופיעו בשלב שלפניו
  if (n % 2 === 0 && S.levels[n - 1]) return [...new Set(S.levels[n - 1].ids.map(id => BY_ID[id] && BY_ID[id].c).filter(Boolean))];
  return [];
}

// ---------- ניווט ----------
let route = 'map', RUN = null;
function go(r) {
  closeMenu(); closeSheet();
  if (RUN && !RUN.finished && r !== 'quiz') { RUN = null; }
  route = r; render(); scrollTo(0, 0);
  document.querySelectorAll('.nav-item').forEach(a => a.classList.toggle('on', a.dataset.go === r));
}
function openMenu() { document.body.classList.add('menu'); }
function closeMenu() { document.body.classList.remove('menu'); }
function openSheet(html) { $('#sheet').innerHTML = html; document.body.classList.add('sheet-open'); }
function closeSheet() { document.body.classList.remove('sheet-open'); }

function updateTop() {
  $('#streakNum').textContent = S.streak.cur; $('#streakPill').classList.toggle('cold', S.streak.last !== today());
  $('#coinNum').textContent = S.coins; $('#xpNum').textContent = S.xp;
  $('#drawerRank').textContent = `${RANKS[rankOf(S.xp)][1]} · ${S.xp} XP`;
  const m = Object.keys(S.mistakes).length; $('#mistakeBadge').textContent = m || '';
  $('#bankSize').textContent = `${ALL.length} שאלות במאגר · ${Object.keys(S.seen).length} כבר נשאלו`;
}

function render() {
  updateTop();
  const v = $('#view');
  const views = { map: viewMap, exams: viewExams, custom: viewCustom, review: viewReview, stats: viewStats, ach: viewAch, shop: viewShop, settings: viewSettings, quiz: viewQuiz, result: viewResult, daily: viewDaily };
  v.innerHTML = (views[route] || viewMap)();
  (afterRender[route] || (() => { }))();
}
const afterRender = {};

// ---------- מסך מפה ----------
function viewMap() {
  const ri = rankOf(S.xp), next = RANKS[ri + 1], cur = RANKS[ri];
  const pct = next ? Math.round((S.xp - cur[0]) / (next[0] - cur[0]) * 100) : 100;
  const dp = Math.min(100, Math.round(S.day.answered / DAILY_GOAL * 100));
  let nodes = '';
  const maxLevel = Math.max(S.unlocked + 6, 10);
  const xs = [0, 60, 90, 60, 0, -60, -90, -60];
  let k = 0;
  for (let n = 1; n <= maxLevel; n++) {
    if ((n - 1) % BLOCK === 0) nodes += `<div class="block-title">חלק ${Math.ceil(n / BLOCK)} · שלבים ${n}–${n + BLOCK - 1}</div>`;
    const L = S.levels[n], open = n <= S.unlocked, isCur = n === S.unlocked && !(L && L.best >= 1);
    nodes += `<div class="node ${L && L.best ? 'done' : ''} ${isCur ? 'cur' : ''} ${open ? '' : 'lock'}" style="--x:${xs[k++ % 8]}px">
      <button data-level="${n}" aria-label="שלב ${n}">${open ? n : ICON.lock}</button>${open && L ? starsHTML(L.best) : '<div class="stars"></div>'}</div>`;
    if (n % BLOCK === 0) {
      const e = n / BLOCK, E = S.exams[e], eOpen = S.levels[n] && S.levels[n].best >= 1;
      nodes += `<div class="node exam ${eOpen ? '' : 'lock'} ${E && E.passed ? 'passed' : ''}" style="--x:0px"><button data-exam="${e}" aria-label="מבחן ${e}">${eOpen ? ICON.trophy : ICON.lock}</button><span class="lbl">מבחן ${e}${E ? ` · ${E.best}%` : ''}</span></div>`;
    }
  }
  return `
  <div class="card hero">
    <div class="ring" style="--p:${dp}"><div>${S.day.answered}/${DAILY_GOAL}<br><small class="mute" style="font-size:10px">היום</small></div></div>
    <div><div class="rankname">${esc(cur[1])}</div>
      <div class="mute" style="font-size:14px">${next ? `עוד ${next[0] - S.xp} XP לדרגת ${esc(next[1])}` : 'הדרגה הגבוהה ביותר!'}</div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="mute" style="font-size:13px;margin-top:6px">${S.streak.last === today() ? `🔥 רצף של ${S.streak.cur} ימים — נשמר להיום` : S.streak.cur ? `🔥 שחק/י היום כדי לשמור על רצף של ${S.streak.cur} ימים` : 'סיים/י שלב היום כדי להתחיל רצף'}</div>
    </div>
  </div>
  <div class="row" style="margin-top:12px">
    <button class="btn" id="playNext">${atExam() ? `למבחן ${S.unlocked / BLOCK}` : `המשך לשלב ${S.unlocked}`}</button>
  </div>
  <div class="map">${nodes}</div>`;
}
afterRender.map = () => {
  $('#playNext').onclick = () => atExam() ? examSheet(S.unlocked / BLOCK) : levelSheet(S.unlocked);
  document.querySelectorAll('[data-level]').forEach(b => b.onclick = () => { const n = +b.dataset.level; if (n > S.unlocked) { toast(n % BLOCK === 1 ? `עבור/י את מבחן ${(n - 1) / BLOCK} כדי לפתוח` : 'השלב עדיין נעול'); return; } levelSheet(n); });
  document.querySelectorAll('[data-exam]').forEach(b => b.onclick = () => { const e = +b.dataset.exam; if (!(S.levels[e * BLOCK] && S.levels[e * BLOCK].best >= 1)) { toast(`סיים/י את שלב ${e * BLOCK} כדי לפתוח את המבחן`); return; } examSheet(e); });
  const cur = document.querySelector('.node.cur'); if (cur) cur.scrollIntoView({ block: 'center' });
};
function atExam() { const n = S.unlocked; return n % BLOCK === 0 && S.levels[n] && S.levels[n].best >= 1; }
function levelSheet(n) {
  const L = S.levels[n];
  const cats = L ? [...new Set(L.ids.map(id => BY_ID[id] && BY_ID[id].c).filter(Boolean))] : null;
  openSheet(`<h3>שלב ${n}</h3>
    <p class="mute">${L ? `התוצאה הטובה ביותר: ${L.bestScore}/${LEVEL_SIZE}` : `10 שאלות מעורבות מכמה תחומים. צריך ${PASS_LEVEL} תשובות נכונות כדי לעבור.`}</p>
    ${L ? starsHTML(L.best).replace('class="stars"', 'class="stars" style="height:22px;margin-bottom:10px"') : ''}
    ${cats ? `<div class="chips" style="margin-bottom:14px">${cats.map(c => `<span class="chip">${CATS[c][0]}</span>`).join('')}</div>` : ''}
    <div style="display:grid;gap:12px">
      ${L ? `<button class="btn" id="sReplay">שחק/י שוב את אותו שלב</button><button class="btn ghost" id="sNew">גרסה חדשה של השלב</button>` : `<button class="btn" id="sPlay">התחל</button>`}
      <button class="btn ghost" id="sClose">סגור</button></div>`);
  const b = id => $('#' + id);
  if (b('sPlay')) b('sPlay').onclick = () => startLevel(n);
  if (b('sReplay')) b('sReplay').onclick = () => startLevel(n, 'replay');
  if (b('sNew')) b('sNew').onclick = () => startLevel(n, 'new');
  b('sClose').onclick = closeSheet;
}
function examSheet(e) {
  const E = S.exams[e];
  openSheet(`<h3>מבחן ${e}</h3>
    <p class="mute">${EXAM_SIZE} שאלות מכל התחומים של שלבים ${(e - 1) * BLOCK + 1}–${e * BLOCK}, כולל שאלות שטעית בהן. אין רמזים ואין משוב באמצע — רק בסוף. ציון עובר: ${PASS_EXAM * 100}.</p>
    ${E ? `<p><b>ציון הכי טוב: ${E.best}</b> ${E.passed ? '· עבר ✓' : ''}</p>` : ''}
    <div style="display:grid;gap:12px"><button class="btn" id="eGo">${E ? 'גש/י שוב למבחן' : 'התחל מבחן'}</button><button class="btn ghost" id="eClose">סגור</button></div>`);
  $('#eGo').onclick = () => startExam(e); $('#eClose').onclick = closeSheet;
}

// ---------- התחלת משחק ----------
function startRun(opts) {
  RUN = Object.assign({ i: 0, answers: [], combo: 0, maxCombo: 0, xp: 0, coins: 0, feedback: true, lifelines: true, finished: false }, opts);
  RUN.order = RUN.ids.map(id => shuffle([0, 1, 2, 3]));
  if (!RUN.ids.length) { toast('אין מספיק שאלות לבחירה הזו'); return; }
  closeSheet(); route = 'quiz'; render(); scrollTo(0, 0);
}
function startLevel(n, mode) {
  let ids;
  if (mode === 'replay' && S.levels[n]) ids = S.levels[n].ids.filter(id => BY_ID[id]);
  else { ids = buildMixed({ size: LEVEL_SIZE, level: n, covered: levelCovered(n) }); }
  startRun({ type: 'level', n, ids, title: `שלב ${n}`, replay: mode === 'replay' });
}
function startExam(e) {
  const ids = buildMixed({ size: EXAM_SIZE, level: e * BLOCK + 2, mistakesMax: 3 });
  startRun({ type: 'exam', n: e, ids, title: `מבחן ${e}`, feedback: false, lifelines: false });
}

// ---------- מסך שאלה ----------
function viewQuiz() {
  if (!RUN) return viewMap();
  const q = BY_ID[RUN.ids[RUN.i]], ord = RUN.order[RUN.i], ans = RUN.answers[RUN.i];
  const total = RUN.ids.length, answered = ans !== undefined;
  const letters = ['א', 'ב', 'ג', 'ד'];
  const opts = ord.map((k, j) => {
    let cls = '';
    if (answered && RUN.feedback) { if (k === 0) cls = 'ok'; else if (ans === k) cls = 'bad'; }
    else if (answered && ans === k) cls = 'sel';
    if (RUN.hidden && RUN.hidden.includes(k) && !answered) cls = 'gone';
    return `<button class="opt ${cls}" data-k="${k}" ${answered ? 'disabled' : ''}><span class="k">${letters[j]}</span><span>${esc(q.a[k])}</span></button>`;
  }).join('');
  const isOk = ans === 0;
  return `
  <div class="qtop"><button class="icon-btn" id="qQuit" aria-label="יציאה">${ICON.x}</button>
    <div class="prog"><i style="width:${(RUN.i + (answered ? 1 : 0)) / total * 100}%"></i></div><span class="qcount">${RUN.i + 1}/${total}</span></div>
  <div class="card">
    <div class="qmeta"><span class="chip">${CATS[q.c][0]}</span><span class="dots" title="רמת קושי">${[1, 2, 3].map(d => `<i class="${d <= q.d ? 'on' : ''}"></i>`).join('')}</span></div>
    ${q.p ? `<div class="passage">${esc(q.p)}</div>` : ''}
    ${q.big ? `<div class="bigflag">${q.big}</div>` : ''}
    <div class="qtext">${esc(q.q)}</div>
    <div class="opts">${opts}</div>
    ${answered && RUN.feedback ? `<div class="explain ${isOk ? 'ok' : 'bad'}"><b>${isOk ? pickPraise() : 'לא נכון'}</b>${isOk ? '' : `התשובה הנכונה: <b style="display:inline">${esc(q.a[0])}</b><br>`}${q.e ? esc(q.e) : ''}</div>` : ''}
  </div>
  ${answered ? `<div style="margin-top:14px"><button class="btn" id="qNext">${RUN.i + 1 < total ? 'הבא' : 'לתוצאות'}</button></div>` :
    RUN.lifelines ? `<div class="lifelines"><button class="btn ghost small" id="l50" ${RUN.used50 || S.coins < 20 ? 'disabled' : ''}>50:50 · <i class="coin"></i>20</button><button class="btn ghost small" id="lSkip" ${S.coins < 40 ? 'disabled' : ''}>החלף שאלה · <i class="coin"></i>40</button></div>` : ''}`;
}
const PRAISE = ['נכון!', 'מצוין!', 'יפה מאוד!', 'בדיוק!', 'אלופה!', 'כל הכבוד!'];
function pickPraise() { return RUN.combo >= 3 ? `נכון! רצף של ${RUN.combo} 🔥` : PRAISE[RUN.i % PRAISE.length]; }
afterRender.quiz = () => {
  if (!RUN) return;
  $('#qQuit').onclick = () => openSheet(`<h3>לצאת?</h3><p class="mute">ההתקדמות בסבב הזה לא תישמר.</p><div style="display:grid;gap:12px"><button class="btn" id="qStay">להמשיך לשחק</button><button class="btn ghost" id="qLeave">לצאת</button></div>`) || bindQuit();
  bindQuit();
  document.querySelectorAll('.opt').forEach(b => b.onclick = () => answer(+b.dataset.k));
  const nx = $('#qNext'); if (nx) nx.onclick = next;
  const l5 = $('#l50'); if (l5) l5.onclick = () => { S.coins -= 20; RUN.used50 = true; RUN.hidden = shuffle([1, 2, 3]).slice(0, 2); save(); render(); };
  const ls = $('#lSkip'); if (ls) ls.onclick = () => {
    const used = new Set(RUN.ids), q = BY_ID[RUN.ids[RUN.i]];
    const alt = pickQuestion(q.c, q.d, used) || pickQuestion(Object.keys(CATS)[Math.floor(Math.random() * Object.keys(CATS).length)], q.d, used);
    if (!alt) return toast('אין שאלה חלופית');
    S.coins -= 40; RUN.ids[RUN.i] = alt.id; RUN.hidden = null; save(); render();
  };
};
function bindQuit() {
  const st = $('#qStay'), lv = $('#qLeave');
  if (st) st.onclick = closeSheet;
  if (lv) lv.onclick = () => { RUN = null; go(route === 'quiz' ? 'map' : route); };
}
function answer(k) {
  if (RUN.answers[RUN.i] !== undefined) return;
  const id = RUN.ids[RUN.i], q = BY_ID[id], ok = k === 0;
  RUN.answers[RUN.i] = k;
  if (ok) { RUN.combo++; RUN.maxCombo = Math.max(RUN.maxCombo, RUN.combo); RUN.xp += 5 + 5 * q.d + (RUN.combo >= 3 ? 5 : 0); }
  else RUN.combo = 0;
  if (RUN.feedback) { beep(ok); if (ok && RUN.combo >= 3 && RUN.combo % 3 === 0) comboPop(RUN.combo); }
  if (navigator.vibrate) try { navigator.vibrate(ok ? 15 : [30, 40, 30]); } catch (e) { }
  RUN.hidden = null;
  if (!RUN.feedback) { setTimeout(next, 180); render(); return; }
  render();
}
function comboPop(n) { const d = document.createElement('div'); d.className = 'combo'; d.textContent = `קומבו ×${n}!`; document.body.appendChild(d); setTimeout(() => d.remove(), 1000); }
function next() {
  if (RUN.i + 1 < RUN.ids.length) { RUN.i++; render(); scrollTo(0, 0); }
  else finish();
}

// ---------- סיום ותגמולים ----------
function finish() {
  const R = RUN; R.finished = true;
  const total = R.ids.length, correct = R.answers.filter(a => a === 0).length;
  const now = Date.now();
  let fixedNow = 0;
  R.ids.forEach((id, i) => {
    const q = BY_ID[id], ok = R.answers[i] === 0;
    S.seen[id] = now;
    const st = S.stats[q.c] = S.stats[q.c] || { r: 0, w: 0 }; ok ? st.r++ : st.w++;
    if (ok) { if (S.mistakes[id]) { delete S.mistakes[id]; S.fixed++; fixedNow++; } }
    else { const m = S.mistakes[id] || { n: 0 }; m.n++; m.at = now; S.mistakes[id] = m; }
  });
  S.answered += total; S.correct += correct; S.bestCombo = Math.max(S.bestCombo, R.maxCombo);
  S.day.answered += total;
  const newDay = markPlayedToday();
  let msgs = [];
  if (newDay) { R.coins += 10; msgs.push(`🔥 רצף: ${S.streak.cur} ימים`); }
  if (!S.day.goal && S.day.answered >= DAILY_GOAL) { S.day.goal = true; R.coins += 30; R.xp += 50; msgs.push('🎯 יעד יומי הושלם! +30 מטבעות'); unlock('daily'); }
  if (R.type === 'level') {
    const stars = correct >= 10 ? 3 : correct >= 8 ? 2 : correct >= PASS_LEVEL ? 1 : 0;
    R.stars = stars;
    const L = S.levels[R.n] || { ids: R.ids, best: 0, bestScore: 0 };
    if (!R.replay) L.ids = R.ids;
    if (stars > L.best) R.coins += (stars - L.best) * 10;
    R.coins += stars * 3;
    L.best = Math.max(L.best, stars); L.bestScore = Math.max(L.bestScore, correct);
    S.levels[R.n] = L;
    if (stars === 3) { R.xp += 30; unlock('star3'); }
    if (stars >= 1) {
      unlock('first');
      if (R.n === S.unlocked && R.n % BLOCK !== 0) S.unlocked = R.n + 1;
      if (R.n % BLOCK === 0 && R.n === S.unlocked) msgs.push(`🏆 מבחן ${R.n / BLOCK} נפתח!`);
    }
    const passedLevels = Object.values(S.levels).filter(l => l.best >= 1).length;
    if (passedLevels >= 10) unlock('lvl10'); if (passedLevels >= 30) unlock('lvl30');
  } else if (R.type === 'exam') {
    const pct = Math.round(correct / total * 100); R.pct = pct; R.passed = pct >= PASS_EXAM * 100;
    const E = S.exams[R.n] || { best: 0, passed: false };
    E.best = Math.max(E.best, pct);
    if (R.passed) {
      if (!E.passed) { R.coins += 60; R.xp += 100; }
      E.passed = true; unlock('exam1'); if (pct === 100) unlock('examP');
      if (S.unlocked === R.n * BLOCK) { S.unlocked = R.n * BLOCK + 1; msgs.push(`🔓 חלק ${R.n + 1} נפתח!`); }
    }
    S.exams[R.n] = E;
  } else {
    R.pct = Math.round(correct / total * 100);
    R.coins += Math.round(correct / 2);
    if (R.type === 'daily') { if (S.dailyDone !== today()) { S.dailyDone = today(); R.coins += 25; R.xp += 40; msgs.push('⭐ אתגר יומי הושלם! +25 מטבעות'); } }
  }
  const prevRank = rankOf(S.xp);
  S.xp += R.xp; S.coins += R.coins;
  if (rankOf(S.xp) > prevRank) msgs.push(`🎖️ דרגה חדשה: ${RANKS[rankOf(S.xp)][1]}`);
  const s = S.streak.cur; if (s >= 3) unlock('s3'); if (s >= 7) unlock('s7'); if (s >= 30) unlock('s30');
  if (S.answered >= 100) unlock('a100'); if (S.answered >= 500) unlock('a500'); if (S.answered >= 1000) unlock('a1000');
  if (S.bestCombo >= 10) unlock('c10'); if (S.fixed >= 20) unlock('fix20');
  if (Object.keys(CATS).every(c => S.stats[c] && S.stats[c].r > 0)) unlock('allcats');
  S.history.unshift({ d: today(), t: R.type, n: R.n || 0, c: correct, of: total }); S.history = S.history.slice(0, 60);
  R.msgs = msgs.concat((R.newAch || []).map(a => `🏅 הישג חדש: ${a}`)); R.correct = correct; R.fixedNow = fixedNow;
  save(); route = 'result'; render(); scrollTo(0, 0);
  if ((R.stars === 3) || R.passed || (R.type !== 'level' && R.type !== 'exam' && R.pct >= 80)) confetti();
}
function unlock(k) { if (S.ach[k]) return; S.ach[k] = today(); const a = ACH.find(x => x[0] === k); if (RUN && a) (RUN.newAch = RUN.newAch || []).push(a[1]); }

function viewResult() {
  const R = RUN; if (!R) return viewMap();
  const total = R.ids.length, wrong = R.ids.map((id, i) => ({ q: BY_ID[id], a: R.answers[i] })).filter(x => x.a !== 0);
  const perCat = {}; R.ids.forEach((id, i) => { const c = BY_ID[id].c; perCat[c] = perCat[c] || [0, 0]; perCat[c][1]++; if (R.answers[i] === 0) perCat[c][0]++; });
  let head, sub;
  if (R.type === 'level') { head = R.stars ? (R.stars === 3 ? 'מושלם!' : 'עברת את השלב!') : 'כמעט…'; sub = R.stars ? `${R.title} הושלם` : `צריך ${PASS_LEVEL} תשובות נכונות כדי לעבור. נסה/י שוב!`; }
  else if (R.type === 'exam') { head = R.passed ? 'עברת את המבחן!' : 'לא עברת הפעם'; sub = `ציון ${R.pct} · ציון עובר ${PASS_EXAM * 100}`; }
  else { head = R.title; sub = `ציון ${R.pct}`; }
  const nextBtn = R.type === 'level' && R.stars ? (R.n % BLOCK === 0 ? `<button class="btn" id="rExam">למבחן ${R.n / BLOCK}</button>` : `<button class="btn" id="rNext">לשלב ${R.n + 1}</button>`)
    : R.type === 'exam' && R.passed ? `<button class="btn" id="rNext2">לשלב ${R.n * BLOCK + 1}</button>` : '';
  return `
  <div class="card score">
    <div style="font-weight:800;font-size:24px">${head}</div>
    <div class="mute">${sub}</div>
    ${R.type === 'level' ? starsHTML(R.stars) : '<div style="height:10px"></div>'}
    <div class="big">${R.correct}/${total}</div>
    <div class="split"><div class="o"><span>${R.correct}</span>נכונות</div><div class="x"><span>${total - R.correct}</span>שגויות</div></div>
    <div class="rewards"><span class="reward">+${R.xp} XP</span><span class="reward"><i class="coin"></i>+${R.coins}</span>${R.maxCombo >= 3 ? `<span class="reward">קומבו מקסימלי ${R.maxCombo}</span>` : ''}${R.fixedNow ? `<span class="reward">תיקנת ${R.fixedNow} טעויות</span>` : ''}</div>
    ${R.msgs.length ? `<div style="margin-top:12px;display:grid;gap:6px;font-weight:600">${R.msgs.map(m => `<div>${esc(m)}</div>`).join('')}</div>` : ''}
  </div>
  <div style="display:grid;gap:12px;margin-top:14px">${nextBtn}
    <button class="btn ghost" id="rRetry">${R.type === 'exam' ? 'לגשת שוב למבחן' : 'לשחק שוב'}</button>
    <button class="btn ghost" id="rMap">למפת השלבים</button></div>
  <h2>לפי תחום</h2>
  <div class="card">${Object.entries(perCat).map(([c, [r, t]]) => `<div class="list-item"><div class="t">${CATS[c][0]}<div class="statbar"><i style="width:${r / t * 100}%"></i></div></div><b>${r}/${t}</b></div>`).join('')}</div>
  <h2>${wrong.length ? `מה היה לא נכון (${wrong.length})` : 'אין אף טעות — כל הכבוד!'}</h2>
  ${wrong.length ? `<div class="card">${wrong.map(w => `<div class="wrong"><div class="q">${esc(w.q.q)}${w.q.big ? ` <span style="font-size:28px">${w.q.big}</span>` : ''}</div>
    <div class="ans y"><small>התשובה שלך</small>${esc(w.q.a[w.a])}</div><div class="ans c"><small>התשובה הנכונה</small>${esc(w.q.a[0])}</div>
    ${w.q.e ? `<div class="mute" style="font-size:14px;margin-top:6px">${esc(w.q.e)}</div>` : ''}</div>`).join('')}
    <p class="mute" style="font-size:13px;margin:10px 0 0">השאלות האלה נשמרו ויחזרו בשלבים הבאים ובמסך ״חזרה על טעויות״.</p></div>` : ''}`;
}
afterRender.result = () => {
  const R = RUN, b = id => $('#' + id);
  if (b('rNext')) b('rNext').onclick = () => startLevel(R.n + 1);
  if (b('rExam')) b('rExam').onclick = () => startExam(R.n / BLOCK);
  if (b('rNext2')) b('rNext2').onclick = () => startLevel(R.n * BLOCK + 1);
  b('rRetry').onclick = () => {
    if (R.type === 'level') startLevel(R.n, 'replay'); else if (R.type === 'exam') startExam(R.n);
    else if (R.type === 'review') go('review'); else if (R.type === 'daily') go('daily'); else startRun(Object.assign({}, R.base, { ids: buildSet(R.base.build) }));
  };
  b('rMap').onclick = () => { RUN = null; go('map'); };
};

// ---------- מבחנים ----------
function viewExams() {
  const total = Math.max(1, Math.floor((S.unlocked - 1) / BLOCK) + 1);
  let rows = '';
  for (let e = 1; e <= total + 1; e++) {
    const open = S.levels[e * BLOCK] && S.levels[e * BLOCK].best >= 1, E = S.exams[e];
    rows += `<div class="list-item"><div class="t">מבחן ${e}<small>שלבים ${(e - 1) * BLOCK + 1}–${e * BLOCK} · ${EXAM_SIZE} שאלות</small></div>
      ${E ? `<b style="color:${E.passed ? 'var(--ok)' : 'var(--bad)'}">${E.best}</b>` : ''}
      <button class="btn small ${open ? '' : 'ghost'}" data-ex="${e}" ${open ? '' : 'disabled'}>${open ? (E ? 'שוב' : 'התחל') : 'נעול'}</button></div>`;
  }
  return `<h1>מבחנים</h1><p class="sub">אחרי כל ${BLOCK} שלבים יש מבחן מסכם. כל מבחן משלב כמה תחומים, ובלי משוב באמצע.</p>
  <div class="card">${rows}</div>
  <h2>מבחנים משולבים</h2><p class="sub">כל אחד מערבב כמה תחומים קרובים.</p>
  <div class="grid2">${PRESETS.map(p => `<button class="card" data-pre="${p.k}" style="text-align:start;margin:0"><b style="display:block;font-size:17px">${p.name}</b><span class="mute" style="font-size:13px">${p.desc}</span></button>`).join('')}</div>
  <div style="margin-top:14px"><button class="btn ghost" id="toCustom">בנה/י מבחן משלך</button></div>`;
}
afterRender.exams = () => {
  document.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => startExam(+b.dataset.ex));
  document.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => { const p = PRESETS.find(x => x.k === b.dataset.pre); runCustom({ cats: p.cats, size: 15, diff: 0, title: p.name, feedback: false }); });
  $('#toCustom').onclick = () => go('custom');
};
let CUSTOM = { cats: Object.keys(CATS), size: 20, diff: 0, feedback: false };
function runCustom(o) {
  const build = { size: o.size, level: o.diff === 3 ? 40 : o.diff === 2 ? 15 : o.diff === 1 ? 2 : Math.max(5, S.unlocked), cats: o.cats, diff: o.diff || null, mistakesMax: 4 };
  const base = { type: 'custom', title: o.title || 'מבחן מותאם', feedback: !!o.feedback, lifelines: false, build };
  startRun(Object.assign({}, base, { ids: buildSet(build), base }));
}
function viewCustom() {
  return `<h1>מבחן מותאם</h1><p class="sub">בחר/י תחומים (כמה שרוצים — מומלץ כמה ביחד), אורך ורמת קושי.</p>
  <div class="card">
    <b>תחומים</b><div class="chips" style="margin:10px 0 6px">${Object.keys(CATS).map(c => `<button class="chip ${CUSTOM.cats.includes(c) ? 'on' : ''}" data-c="${c}">${CATS[c][0]}</button>`).join('')}</div>
    <div class="row" style="margin-bottom:14px"><button class="btn ghost small" id="cAll">הכל</button><button class="btn ghost small" id="cNone">נקה</button></div>
    <b>מספר שאלות</b><div class="seg" style="margin:8px 0 14px">${[10, 20, 30, 50].map(n => `<button data-n="${n}" class="${CUSTOM.size === n ? 'on' : ''}">${n}</button>`).join('')}</div>
    <b>רמת קושי</b><div class="seg" style="margin:8px 0 14px">${[[0, 'מעורב'], [1, 'קל'], [2, 'בינוני'], [3, 'קשה']].map(([d, t]) => `<button data-d="${d}" class="${CUSTOM.diff === d ? 'on' : ''}">${t}</button>`).join('')}</div>
    <b>מצב</b><div class="seg" style="margin:8px 0 4px"><button data-f="0" class="${!CUSTOM.feedback ? 'on' : ''}">מבחן (משוב בסוף)</button><button data-f="1" class="${CUSTOM.feedback ? 'on' : ''}">תרגול (משוב מיידי)</button></div>
  </div>
  <div style="margin-top:14px"><button class="btn" id="cGo" ${CUSTOM.cats.length ? '' : 'disabled'}>התחל</button></div>`;
}
afterRender.custom = () => {
  document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const c = b.dataset.c; CUSTOM.cats = CUSTOM.cats.includes(c) ? CUSTOM.cats.filter(x => x !== c) : CUSTOM.cats.concat(c); render(); });
  document.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { CUSTOM.size = +b.dataset.n; render(); });
  document.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { CUSTOM.diff = +b.dataset.d; render(); });
  document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { CUSTOM.feedback = b.dataset.f === '1'; render(); });
  $('#cAll').onclick = () => { CUSTOM.cats = Object.keys(CATS); render(); };
  $('#cNone').onclick = () => { CUSTOM.cats = []; render(); };
  $('#cGo').onclick = () => runCustom(CUSTOM);
};

// ---------- אתגר יומי ----------
function dailyIds() {
  // אותן 10 שאלות לכל היום (נבחרות לפי התאריך), מתחומים שונים
  let h = 0; for (const ch of today()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const r = () => { h = (h * 1103515245 + 12345) >>> 0; return h / 4294967296; };
  const cats = Object.keys(CATS).filter(c => c !== 'reading').sort(() => r() - .5).slice(0, 10).sort();
  return cats.map(c => { const pool = BY_CAT[c].filter(q => q.d >= 2) ; const p = pool.length ? pool : BY_CAT[c]; return p[Math.floor(r() * p.length)].id; });
}
function viewDaily() {
  const done = S.dailyDone === today();
  return `<h1>אתגר יומי</h1><p class="sub">10 שאלות מ-10 תחומים שונים, ברמה בינונית-קשה. מתחלף כל יום.</p>
  <div class="card" style="text-align:center;padding:24px">
    <div style="font-size:48px;font-weight:800">${new Date().toLocaleDateString('he-IL', { day: 'numeric', month: 'long' })}</div>
    <p class="mute">${done ? 'כבר השלמת את האתגר של היום ✓ אפשר לשחק שוב לתרגול.' : 'פרס: 25 מטבעות + 40 XP'}</p>
    <button class="btn" id="dGo">${done ? 'שחק/י שוב' : 'התחל אתגר'}</button></div>`;
}
afterRender.daily = () => { $('#dGo').onclick = () => startRun({ type: 'daily', title: 'אתגר יומי', ids: dailyIds(), feedback: true, lifelines: false }); };

// ---------- חזרה על טעויות ----------
function viewReview() {
  const ids = Object.entries(S.mistakes).filter(([id]) => BY_ID[id]).sort((a, b) => b[1].n - a[1].n);
  return `<h1>חזרה על טעויות</h1><p class="sub">כל שאלה שטעית בה נשמרת כאן וגם משתלבת בשלבים הבאים. תשובה נכונה מוציאה אותה מהרשימה.</p>
  ${ids.length ? `<button class="btn" id="rvGo">תרגל/י ${Math.min(10, ids.length)} טעויות</button>
  <h2>${ids.length} שאלות ממתינות</h2>
  <div class="card">${ids.slice(0, 40).map(([id, m]) => { const q = BY_ID[id]; return `<div class="list-item"><div class="t">${esc(q.q)}${q.big ? ' ' + q.big : ''}<small>${CATS[q.c][0]} · טעית ${m.n} ${m.n === 1 ? 'פעם' : 'פעמים'}</small></div></div>`; }).join('')}</div>`
    : `<div class="card" style="text-align:center;padding:28px"><b style="font-size:20px">אין טעויות לתרגל 🎉</b><p class="mute">כששאלה תיענה לא נכון, היא תופיע כאן.</p></div>`}`;
}
afterRender.review = () => { const b = $('#rvGo'); if (b) b.onclick = () => { const ids = shuffle(Object.keys(S.mistakes).filter(id => BY_ID[id])).slice(0, 10); startRun({ type: 'review', title: 'חזרה על טעויות', ids, feedback: true, lifelines: false }); }; };

// ---------- סטטיסטיקה ----------
function viewStats() {
  const acc = S.answered ? Math.round(S.correct / S.answered * 100) : 0;
  const rows = Object.keys(CATS).map(c => { const s = S.stats[c] || { r: 0, w: 0 }, t = s.r + s.w; return { c, t, p: t ? Math.round(s.r / t * 100) : 0, seen: BY_CAT[c] ? BY_CAT[c].filter(q => S.seen[q.id]).length : 0, size: (BY_CAT[c] || []).length }; });
  return `<h1>סטטיסטיקה</h1><p class="sub">איפה את/ה חזק/ה ואיפה כדאי להתחזק.</p>
  <div class="kpis"><div class="kpi"><b>${S.answered}</b><span>שאלות</span></div><div class="kpi"><b>${acc}%</b><span>דיוק</span></div><div class="kpi"><b>${S.streak.best}</b><span>רצף שיא</span></div>
  <div class="kpi"><b>${Object.values(S.levels).filter(l => l.best).length}</b><span>שלבים</span></div><div class="kpi"><b>${Object.values(S.exams).filter(e => e.passed).length}</b><span>מבחנים</span></div><div class="kpi"><b>${S.bestCombo}</b><span>קומבו שיא</span></div></div>
  <h2>לפי תחום</h2>
  <div class="card">${rows.map(r => `<div class="list-item"><div class="t">${CATS[r.c][0]}<small>${r.t ? `${r.t} תשובות · ` : ''}נשאלו ${r.seen} מתוך ${r.size}</small><div class="statbar"><i style="width:${r.p}%;background:${r.p >= 75 ? 'var(--ok)' : r.p >= 50 ? 'var(--gold)' : 'var(--bad)'}"></i></div></div><b>${r.t ? r.p + '%' : '—'}</b></div>`).join('')}</div>
  <h2>משחקים אחרונים</h2>
  <div class="card">${S.history.length ? S.history.slice(0, 12).map(h => `<div class="list-item"><div class="t">${h.t === 'level' ? 'שלב ' + h.n : h.t === 'exam' ? 'מבחן ' + h.n : h.t === 'daily' ? 'אתגר יומי' : h.t === 'review' ? 'חזרה על טעויות' : 'מבחן מותאם'}<small>${h.d}</small></div><b>${h.c}/${h.of}</b></div>`).join('') : '<p class="mute">עוד לא שיחקת.</p>'}</div>`;
}

// ---------- הישגים ----------
function viewAch() {
  const got = ACH.filter(a => S.ach[a[0]]).length;
  return `<h1>הישגים</h1><p class="sub">${got} מתוך ${ACH.length} נפתחו</p>
  <div class="ach">${ACH.map(([k, n, d]) => `<div class="a ${S.ach[k] ? 'got' : ''}"><b>${S.ach[k] ? '🏅 ' : ''}${n}</b><small>${d}</small></div>`).join('')}</div>`;
}

// ---------- חנות ----------
function viewShop() {
  return `<h1>חנות</h1><p class="sub">יש לך <b>${S.coins}</b> מטבעות. מרוויחים מטבעות על כוכבים, מבחנים, רצף ויעד יומי.</p>
  <div class="card">
    <div class="list-item"><div class="t">הגנת רצף<small>שומרת על הרצף אם פספסת יום. יש לך ${S.streak.freeze} (מקסימום 2)</small></div><button class="btn small" id="buyFreeze" ${S.coins < 100 || S.streak.freeze >= 2 ? 'disabled' : ''}><i class="coin"></i>100</button></div>
    <div class="list-item"><div class="t">50:50<small>מוחק שתי תשובות שגויות בזמן שלב</small></div><span class="mute"><i class="coin"></i>20 בשימוש</span></div>
    <div class="list-item"><div class="t">החלפת שאלה<small>מחליף שאלה קשה באחרת מאותו תחום</small></div><span class="mute"><i class="coin"></i>40 בשימוש</span></div>
  </div>`;
}
afterRender.shop = () => { const b = $('#buyFreeze'); if (b) b.onclick = () => { S.coins -= 100; S.streak.freeze++; save(); toast('נקנתה הגנת רצף ❄️'); render(); }; };

// ---------- הגדרות ----------
function viewSettings() {
  return `<h1>הגדרות</h1>
  <div class="card">
    <div class="toggle"><span>צלילים</span><button class="sw ${S.settings.sound ? 'on' : ''}" id="tSound" aria-label="צלילים"></button></div>
  </div>
  <h2>גיבוי</h2>
  <div class="card"><p class="mute" style="margin-top:0">ההתקדמות נשמרת על המכשיר. אפשר להעתיק קוד גיבוי ולשחזר אותו בהמשך.</p>
    <div class="row"><button class="btn ghost small" id="bCopy">העתק גיבוי</button><button class="btn ghost small" id="bLoad">שחזר מהטקסט</button></div>
    <textarea id="bTxt" placeholder="הדבק/י כאן קוד גיבוי" style="margin-top:10px"></textarea></div>
  <h2>איפוס</h2>
  <div class="card"><button class="btn ghost" id="bReset" style="color:var(--bad)">מחיקת כל ההתקדמות</button></div>
  <p class="sub" style="margin-top:18px;font-size:13px">ידעונים · ${ALL.length} שאלות</p>`;
}
afterRender.settings = () => {
  $('#tSound').onclick = () => { S.settings.sound = !S.settings.sound; save(); render(); };
  $('#bCopy').onclick = async () => { const t = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); $('#bTxt').value = t; try { await navigator.clipboard.writeText(t); toast('הגיבוי הועתק'); } catch (e) { toast('הקוד מופיע בתיבה — העתק/י ידנית'); } };
  $('#bLoad').onclick = () => { try { const o = JSON.parse(decodeURIComponent(escape(atob($('#bTxt').value.trim())))); if (!o || o.v !== 1) throw 0; S = Object.assign(fresh(), o); save(); toast('השחזור הצליח'); render(); } catch (e) { toast('קוד הגיבוי לא תקין'); } };
  $('#bReset').onclick = () => openSheet(`<h3>למחוק הכל?</h3><p class="mute">כל השלבים, הנקודות, הרצף והטעויות יימחקו.</p><div style="display:grid;gap:12px"><button class="btn" id="rsYes" style="background:var(--bad);box-shadow:0 5px 0 #a8252a">כן, למחוק</button><button class="btn ghost" id="rsNo">ביטול</button></div>`) || bindReset();
  bindReset();
};
function bindReset() { const y = $('#rsYes'), n = $('#rsNo'); if (y) y.onclick = () => { S = fresh(); save(); closeSheet(); go('map'); toast('ההתקדמות אופסה'); }; if (n) n.onclick = closeSheet; }

// ---------- אתחול ----------
$('#menuBtn').onclick = openMenu;
$('#scrim').onclick = () => { closeMenu(); closeSheet(); };
document.querySelectorAll('[data-go]').forEach(a => a.onclick = () => go(a.dataset.go));
checkStreak();
go('map');
if ('serviceWorker' in navigator && location.protocol === 'https:') { navigator.serviceWorker.register('sw.js').catch(() => { }); }
}
