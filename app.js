/* האנגלית של נוני: standalone app. All progress lives on the device (localStorage). */
(function () {
'use strict';
const D = window.D;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuf = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pickN = (a, n) => shuf(a).slice(0, n);
const en = (s) => '<bdi class="en">' + esc(s) + '</bdi>';

// ---------- content ----------
const IT = {};
const UNITS = [];
(function build() {
  const u0 = { id: 'u0', n: 0, title: 'המילים של אבא', sub: 'To be', words: [], sents: [], gram: [] };
  D.W.forEach((w, i) => {
    const id = 'w-' + i;
    IT[id] = { id, u: 'u0', k: 'w', en: w[0], he: w[1], alt: (w[2] || '').split('|').filter(Boolean), enAlt: (w[3] || '').split('|').filter(Boolean), au: 'audio/w-' + i + '.mp3' };
    u0.words.push(id);
  });
  D.SENT.forEach((s, i) => {
    const id = 's-' + i;
    IT[id] = { id, u: 'u0', k: 's', en: s[0], he: s[1], au: 'audio/s-' + i + '.mp3' };
    u0.sents.push(id);
  });
  D.EX.forEach((e) => e.it.forEach((x, i) => {
    const id = 't-' + e.id + (i + 1);
    IT[id] = { id, u: 'u0', k: 't', e, x, au: 'audio/t-' + e.id + (i + 1) + '.mp3' };
    u0.gram.push(id);
  }));
  const learnUnit = (U) => {
    const u = { id: U.id, n: U.n || 1, title: U.title, sub: U.sub, words: [], sents: [], gram: [], learn: true };
    U.words.forEach((w) => {
      const id = U.id + 'w-' + w[0], f = w[0].replace(/ /g, '-');
      IT[id] = { id, u: U.id, k: 'w', en: w[0], he: w[1], alt: (w[2] || '').split('|').filter(Boolean), enAlt: [], au: 'audio/' + U.id + 'w-' + f + '.mp3', ex: { en: w[3], he: w[4], au: 'audio/' + U.id + 'x-' + f + '.mp3' } };
      u.words.push(id);
    });
    // grammar row: [sentence, answer] for have/has, or [sentence, answer, [wrong options]] for a missing word
    U.grammar.forEach((g, i) => {
      const id = U.id + 'g-' + i;
      IT[id] = { id, u: U.id, k: 'g', p: g[0], a: g[1], wrong: g[2], head: U.gramHead, au: g[2] ? IT[u.words[i]].ex.au : 'audio/' + U.id + 'g-' + i + '.mp3' };
      u.gram.push(id);
    });
    return u;
  };
  const u1 = learnUnit(D.U1), u64 = learnUnit(D.U64);
  UNITS.push(u0, u1, u64,
    { id: 'u2', n: 2, title: 'הבית שלי', sub: 'there is / there are', soon: true },
    { id: 'u3', n: 3, title: 'היום שלי', sub: 'I play / she plays', soon: true });
})();
const unitOf = (id) => UNITS.find((u) => u.id === id);

// ---------- state ----------
const KEY = 'noni-app-v1';
const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); };
const INT = [0, 1, 3, 7, 14, 30];
let S = load();
function fresh() { return { v: 1, P: {}, days: {}, xp: 0, th: 0, cur: 'u0', bag: [], sess: null, rec: {}, mute: false, prize: '', dadWeek: {}, tests: [], exam: null, lastExam: null, created: Date.now() }; }
function load() {
  try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && j.v === 1) return Object.assign(fresh(), j); } catch (e) { }
  return fresh();
}
let saveOk = true;
function save() {
  S.ts = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); saveOk = true; } catch (e) { saveOk = false; }
}
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }

const P = (id) => S.P[id];
const known = (id) => !!(S.P[id] && S.P[id].b >= 2);
function dayRec() { const t = today(); return (S.days[t] = S.days[t] || { a: 0, r: 0, ms: 0, done: 0 }); }
let lastAct = Date.now();
function tick() { const now = Date.now(); const d = now - lastAct; lastAct = now; if (d < 60000) dayRec().ms += d; }
function grade(id, ok, firstSeen) {
  const p = S.P[id] || (S.P[id] = { b: 0, d: 0, n: 0, r: 0, w: 0 });
  if (p.n === 0 && firstSeen === 'check') p.b = ok ? 2 : 0;
  else if (ok) p.b = Math.min(p.b + 1, 5);
  else p.b = Math.max(0, p.b - 2);
  p.n++; ok ? p.r++ : p.w++;
  p.d = today() + INT[p.b];
  tick();
  const r = dayRec(); r.a++; if (ok) r.r++;
  save();
}
function streak() {
  let t = today(), n = 0;
  if (!(S.days[t] && S.days[t].done)) t--;
  while (S.days[t] && S.days[t].done) { n++; t--; }
  return n;
}
const allWords = () => UNITS.filter((u) => u.words).flatMap((u) => u.words);
const knownCount = (ids) => ids.filter(known).length;
const RANKS = [[0, 'מתחילה'], [300, 'חוקרת מילים'], [1000, 'אלופת אוצר מילים'], [2500, 'מדברת אנגלית'], [5000, 'כוכבת באנגלית'], [9000, 'מלכת האנגלית']];
function rank() { let i = 0; while (i + 1 < RANKS.length && S.xp >= RANKS[i + 1][0]) i++; const next = RANKS[i + 1]; return { name: RANKS[i][1], from: RANKS[i][0], to: next ? next[0] : RANKS[i][0] + 5000 }; }
const STK = ['⭐', '🌈', '🦄', '🎸', '🌻', '🐬', '🎨', '🍭', '🏝️', '🎹', '🦋', '🍉', '🚀', '🐼', '🎈', '🌙', '🦊', '🎀', '🍦', '🏆'];
const stickerCount = () => Math.floor(knownCount(allWords()) / 10);

// ---------- audio ----------
const au = new Audio(); au.preload = 'auto'; au.setAttribute('playsinline', '');
function play(src) { if (S.mute || !src) return; try { au.pause(); au.src = src; au.currentTime = 0; const p = au.play(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
const sayIcon = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2F5FD0" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>';
const sayBtn = (src, cls) => '<button class="say ' + (cls || '') + '" data-act="say" data-src="' + esc(src) + '" aria-label="השמעה">' + sayIcon + '</button>';

// ---------- matching ----------
function norm(s) {
  return String(s).toLowerCase().replace(/[’‘`´ʼ]/g, "'").replace(/[.?!,;:"“”]/g, ' ')
    .replace(/\b(is|are)n'?t\b/g, '$1 not').replace(/\bi'?m\b/g, 'i am')
    .replace(/\b(you|we|they)'re\b/g, '$1 are').replace(/\b(he|she|it)'s\b/g, '$1 is')
    .replace(/\s+/g, ' ').trim();
}

// ---------- questions ----------
// A question: {id, t:type, prompt html, opts:[{v,label,au}], ans, src, hint}
function heOpts(it, pool) {
  const others = shuf(pool.filter((x) => x !== it.id && IT[x].he !== it.he)).slice(0, 3).map((x) => IT[x]);
  return shuf([it].concat(others)).map((x) => ({ v: x.id, label: esc(x.he) }));
}
function enOpts(it, pool) {
  const others = shuf(pool.filter((x) => x !== it.id && IT[x].en !== it.en)).slice(0, 3).map((x) => IT[x]);
  return shuf([it].concat(others)).map((x) => ({ v: x.id, label: en(x.en), au: x.au }));
}
function makeQ(id, mode) {
  const it = IT[id];
  const p = S.P[id];
  const b = p ? p.b : 0;
  if (it.k === 'w') {
    const pool = unitOf(it.u).words;
    let t = mode || (b <= 1 ? (Math.random() < 0.6 ? 'en2he' : 'au2he') : b === 2 ? (Math.random() < 0.5 ? 'he2en' : 'spell') : (Math.random() < 0.5 ? 'spell' : 'type'));
    if (t === 'spell' && (/[^a-z]/i.test(it.en) || it.en.length > 11)) t = 'he2en';
    if (t === 'en2he') return { id, t: 'choice', head: 'מה זה אומר?', prompt: '<div class="w en">' + esc(it.en) + '</div>' + sayBtn(it.au), opts: heOpts(it, pool), ans: id, src: it.au, auto: true };
    if (t === 'au2he') return { id, t: 'choice', head: 'מקשיבים ובוחרים', prompt: sayBtn(it.au, 'huge'), opts: heOpts(it, pool), ans: id, src: it.au, auto: true, reveal: it.en };
    if (t === 'he2en') return { id, t: 'choice', head: 'איך אומרים באנגלית?', prompt: '<div class="w">' + esc(it.he) + '</div>', opts: enOpts(it, pool), ans: id, src: it.au };
    if (t === 'spell') {
      const letters = it.en.toLowerCase().split('');
      const extra = pickN('abcdefghilmnoprstuy'.split('').filter((c) => !letters.includes(c)), 2);
      return { id, t: 'spell', head: 'מאייתים באנגלית', prompt: '<div class="s">' + esc(it.he) + '</div>' + sayBtn(it.au), tiles: shuf(letters.concat(extra)), ans: it.en.toLowerCase(), src: it.au, auto: true };
    }
    return { id, t: 'type', head: 'כתבי או אמרי באנגלית', prompt: '<div class="w">' + esc(it.he) + '</div>', accept: [it.en].concat(it.enAlt || []), ans: it.en, src: it.au, mic: true };
  }
  if (it.k === 's') {
    const pool = unitOf(it.u).sents;
    if (mode === 'build' || (mode !== 'mean' && b >= 2 && Math.random() < 0.6)) {
      const words = it.en.replace(/[.?!]$/, '').split(' ');
      return { id, t: 'build', head: 'סדרי את המשפט', prompt: '<div class="s">' + esc(it.he) + '</div>', tiles: shuf(words), ans: words.join(' '), src: it.au, full: it.en };
    }
    const others = shuf(pool.filter((x) => x !== id && IT[x].he !== it.he)).slice(0, 2).map((x) => IT[x]);
    return { id, t: 'choice', head: 'מה פירוש המשפט?', prompt: '<div class="s en">' + esc(it.en) + '</div>' + sayBtn(it.au), opts: shuf([it].concat(others)).map((x) => ({ v: x.id, label: esc(x.he) })), ans: id, src: it.au, auto: true };
  }
  if (it.k === 'g' && it.wrong) {
    return { id, t: 'choice', head: it.head, prompt: '<div class="s en">' + esc(it.p) + '</div>', opts: shuf([it.a].concat(it.wrong)).map((o) => ({ v: o, label: en(o) })), ans: it.a, src: it.au, full: it.p.replace('___', it.a) };
  }
  if (it.k === 'g') {
    return { id, t: 'choice', head: 'have או has?', prompt: '<div class="s en">' + esc(it.p) + '</div>', opts: ['have', 'has'].map((o) => ({ v: o, label: en(o) })), ans: it.a, src: it.au, full: it.p.replace('___', it.a), rule: 'I, you, we, they + <b class="en">have</b> · he, she, it + <b class="en">has</b>' };
  }
  // to be worksheet item
  const e = it.e, x = it.x;
  const rule = e.p === 0 ? 'I + <b class="en">am</b> · he, she, it + <b class="en">is</b> · we, you, they + <b class="en">are</b>' : e.p === 1 ? 'I + <b class="en">am not</b> · he, she, it + <b class="en">isn\'t</b> · we, you, they + <b class="en">aren\'t</b>' : 'שאלה מתחילה ב-<b class="en">Am / Is / Are</b>';
  if (e.t === 'tr') return { id, t: 'choice', head: e.h, prompt: '<div class="s en">' + esc(x[0]) + '</div>' + sayBtn(it.au), opts: shuf(x.slice(1, 4)).map((o) => ({ v: o, label: esc(o) })), ans: x[1], src: it.au, auto: true };
  if (e.t === 'pk') {
    const opts = x[2] || e.o;
    const pr = x[0].includes('___') ? x[0] : x[0] + ' ___';
    return { id, t: 'choice', head: e.h, prompt: '<div class="s en">' + esc(pr) + '</div>', opts: opts.map((o) => ({ v: o, label: en(o) })), ans: x[1], src: it.au, full: x[0].includes('___') ? x[0].replace('___', x[1]) : x[0] + ' ' + x[1], rule };
  }
  if (e.t === 'fl') return { id, t: 'type', head: e.h, prompt: (e.c ? '<div class="soft en">' + esc(e.c) + '</div>' : '') + '<div class="s en">' + esc(x[0]) + '</div>', accept: [x[1], x[0].replace('___', x[1])], ans: x[1], src: it.au, full: x[0].replace('___', x[1]), rule };
  const parts = x[0].join(e.sep ? ' / ' : ' + ');
  return { id, t: 'type', head: e.h, prompt: '<div class="s en">' + esc(parts) + '</div>', accept: [x[1]], ans: x[1], src: it.au, full: x[1], rule };
}

// ---------- session building ----------
function curUnit() { return unitOf(S.cur) || UNITS[0]; }
function dueIds() {
  const t = today();
  return Object.keys(S.P).filter((id) => IT[id] && S.P[id].d <= t).sort((a, b) => S.P[a].d - S.P[b].d || S.P[a].b - S.P[b].b);
}
function newIds(u, kind, n) { return (u[kind] || []).filter((id) => !S.P[id]).slice(0, n); }
function buildSession() {
  const u = curUnit();
  const steps = [{ t: 'dad' }];
  const due = dueIds();
  const rv = due.filter((id) => IT[id].k === 'w' || IT[id].k === 's').slice(0, 10);
  if (rv.length) steps.push({ t: 'q', title: 'חזרה', q: rv });
  if (u.learn) {
    const nw = newIds(u, 'words', 6);
    if (nw.length) { steps.push({ t: 'learn', ids: nw }); steps.push({ t: 'q', title: 'בודקים את המילים החדשות', q: nw.slice(), learn: true }); }
  } else {
    const nw = newIds(u, 'words', 8).concat(newIds(u, 'sents', 2));
    if (nw.length) steps.push({ t: 'q', title: 'מילים חדשות', q: nw, check: true });
  }
  const pairs = Array.from(new Set(steps.filter((s) => s.q || s.ids).flatMap((s) => s.q || s.ids))).filter((id) => IT[id].k === 'w');
  let mp = pairs.slice(0, 5);
  if (mp.length < 4) mp = mp.concat(pickN(u.words.filter((id) => !mp.includes(id) && S.P[id]), 5 - mp.length));
  if (mp.length < 4) mp = mp.concat(pickN(u.words.filter((id) => !mp.includes(id)), 4 - mp.length));
  steps.push({ t: 'match', ids: mp.slice(0, 5) });
  const gdue = due.filter((id) => IT[id].k === 't' || IT[id].k === 'g');
  const gnew = (u.gram || []).filter((id) => !S.P[id]);
  const g = gdue.slice(0, 3).concat(gnew.slice(0, 6 - Math.min(3, gdue.length)));
  if (g.length) steps.push({ t: 'q', title: 'אתגר דקדוק', q: g, check: true });
  steps.push({ t: 'done' });
  return { day: today(), steps, i: 0, j: 0, right: 0, total: 0, xp: 0, retry: {} };
}

// ---------- rendering ----------
const V = { s: 'home', q: null, ans: null, built: [], game: null };
function setTheme() { const c = ['#C9531F', '#2F5FD0', '#7A3FC4'][S.th || 0]; document.documentElement.style.setProperty('--acc', c); }
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2200); }
function render() {
  setTheme();
  const f = SCREENS[V.s] || SCREENS.home;
  $('#app').innerHTML = f();
  window.scrollTo(0, 0);
  const inp = $('#answer'); if (inp) inp.focus();
}
const xIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2B2440" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const backIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2B2440" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const flame = '<svg width="18" height="18" viewBox="0 0 24 24" fill="#E0652F" aria-hidden="true"><path d="M12 2c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/></svg>';
const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const MONTHS = ['בינואר', 'בפברואר', 'במרץ', 'באפריל', 'במאי', 'ביוני', 'ביולי', 'באוגוסט', 'בספטמבר', 'באוקטובר', 'בנובמבר', 'בדצמבר'];

const SCREENS = {
  home() {
    const d = new Date();
    const r = rank();
    const pct = Math.min(100, Math.round((S.xp - r.from) / (r.to - r.from) * 100));
    const sess = S.sess && S.sess.day === today() && S.sess.steps[S.sess.i].t !== 'done' && S.sess.i > 0 ? S.sess : null;
    const doneToday = S.days[today()] && S.days[today()].done;
    const units = UNITS.map((u) => {
      if (u.soon) return '<div class="card unit lock"><div class="n">' + u.n + '</div><div style="flex:1"><b>' + esc(u.title) + ' · ' + en(u.sub) + '</b><div class="small">בקרוב</div></div></div>';
      const all = u.words.length, k = knownCount(u.words);
      return '<button class="card unit ' + (u.id === S.cur ? 'cur' : '') + '" data-act="unit" data-u="' + u.id + '"><div class="n">' + u.n + '</div><div style="flex:1"><b>' + esc(u.title) + ' · ' + en(u.sub) + '</b><div class="small soft">' + k + ' מתוך ' + all + ' מילים' + (u.id === S.cur ? ' · עכשיו' : '') + '</div></div></button>';
    }).join('');
    return '<div class="between"><div><div class="small soft">יום ' + DAYS[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + '</div><h1>היי נוני</h1></div>' +
      '<div class="row"><span class="pill">' + flame + streak() + ' ימים</span><button class="swatch" style="background:var(--acc)" data-act="theme" aria-label="החלפת צבע"></button></div></div>' +
      (saveOk ? '' : '<div class="warn">ההתקדמות לא נשמרת בטלפון הזה. כדאי לפתוח את האפליקציה ממסך הבית.</div>') +
      '<div class="card" style="display:flex;flex-direction:column;gap:8px"><div class="between small"><b>דרגה: ' + esc(r.name) + '</b><span class="soft en">' + S.xp + ' / ' + r.to + ' XP</span></div><div class="bar"><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="hero"><div class="between"><h2>' + (doneToday ? 'האימון של היום הושלם!' : 'האימון של היום') + '</h2><span class="small">15 עד 20 דקות</span></div>' +
      '<div class="steps"><span>1. משפט מאבא</span><span>2. חזרה</span><span>3. מילים חדשות</span><span>4. משחק זוגות</span><span>5. אתגר דקדוק</span><span>6. סיכום ופרס</span></div>' +
      (sess ? '<button class="big white" data-act="resume">להמשיך מאיפה שעצרתי</button>' : '<button class="big white" data-act="start">' + (doneToday ? 'עוד אימון' : 'יאללה!') + '</button>') + '</div>' +
      '<h2>משחקים</h2><div class="games">' +
      '<button class="game" data-act="play" data-g="match"><b>זוגות</b><span>מילה ופירוש</span></button>' +
      '<button class="game" data-act="play" data-g="listen"><b>שומעים ובוחרים</b><span>10 מילים</span></button>' +
      '<button class="game" data-act="play" data-g="spell"><b>מאייתים</b><span>אות אחרי אות</span></button>' +
      '<button class="game" data-act="play" data-g="speed"><b>מהירות</b><span>60 שניות' + (S.rec.speed ? ' · שיא ' + S.rec.speed : '') + '</span></button>' +
      '<button class="game" data-act="play" data-g="say"><b>אומרים באנגלית</b><span>במיקרופון של המקלדת</span></button>' +
      '<button class="game" data-act="play" data-g="gram"><b>דקדוק</b><span>' + en(curUnit().sub) + '</span></button>' +
      '<button class="game" data-act="play" data-g="sent"><b>משפטים</b><span>' + en('I am, you are') + '</span></button>' +
      '<button class="game" data-act="go" data-s="dadteach"><b>מלמדת את אבא</b><span>5 מילים בשבוע</span></button>' +
      '</div>' + examCard() + '<h2>המסלול שלי</h2><div class="list">' + units + '</div>' +
      '<div class="between"><button class="link" data-act="go" data-s="stickers">המדבקות שלי (' + stickerCount() + ')</button><button class="link" data-act="go" data-s="report">הדוח של אבא</button></div>';
  },
  dad() {
    let bag = Array.isArray(S.bag) ? S.bag.filter((n) => n >= 0 && n < D.LINES.length) : [];
    if (V.line == null) { if (!bag.length) bag = shuf(D.LINES.map((_, i) => i)); V.line = bag.shift(); S.bag = bag; save(); }
    return '<div style="min-height:70vh;display:flex;flex-direction:column;justify-content:center;gap:24px"><div class="card pop" style="padding:30px 22px;display:flex;flex-direction:column;gap:12px"><div style="text-align:center;font-weight:700;color:var(--acc)">מאבא לנוני</div><p class="dad">' + esc(D.LINES[V.line]) + '</p></div><button class="big" data-act="next">יאללה, מתחילים!</button></div>';
  },
  q() { return qScreen(); },
  learn() {
    const st = S.sess.steps[S.sess.i];
    const it = IT[st.ids[S.sess.j]];
    return topBar() + '<div class="small soft" style="font-weight:600">מילה חדשה ' + (S.sess.j + 1) + ' מתוך ' + st.ids.length + '</div>' +
      '<div class="card prompt pop"><div class="row" style="justify-content:center"><span class="w en">' + esc(it.en) + '</span>' + sayBtn(it.au) + '</div><div style="font-size:24px;font-weight:700;color:var(--acc)">' + esc(it.he) + '</div>' +
      (it.ex ? '<div class="row" style="justify-content:center"><span class="en" style="font-size:19px">' + esc(it.ex.en) + '</span>' + sayBtn(it.ex.au) + '</div><div class="soft">' + esc(it.ex.he) + '</div>' : '') + '</div>' +
      (it.id === 'u1w-have' || it.id === 'u1w-has' ? '<div class="rule">I, you, we, they + <b class="en">have</b>. he, she, it + <b class="en">has</b>.</div>' : '') +
      '<button class="big" data-act="learnNext">הבנתי, הבא</button>';
  },
  match() { return matchScreen(); },
  done() {
    const s = S.sess;
    return '<div style="display:flex;flex-direction:column;gap:16px;text-align:center;padding-top:20px"><div class="pop" style="font-size:90px">' + STK[Math.max(0, stickerCount() - 1) % STK.length] + '</div><h1>כל הכבוד, נוני!</h1>' +
      '<div class="grid3"><div class="card stat"><b class="en">' + s.right + '/' + s.total + '</b><span>נכון בפעם הראשונה</span></div><div class="card stat"><b class="en">+' + s.xp + '</b><span>XP</span></div><div class="card stat"><b>' + streak() + '</b><span>ימים ברצף</span></div></div>' +
      '<div class="rule">' + tomorrowLine() + '</div><button class="big" data-act="home">לבית</button></div>';
  },
  game() { return V.game.kind === 'match' ? matchScreen() : qScreen(); },
  gameDone() {
    const g = V.game;
    return '<div style="display:flex;flex-direction:column;gap:16px;text-align:center;padding-top:30px"><h1>' + (g.kind === 'speed' ? g.right + ' תשובות נכונות!' : 'סיימת!') + '</h1>' +
      (g.kind === 'speed' ? '<div class="soft">השיא שלך: ' + (S.rec.speed || 0) + (g.newRec ? ' · שיא חדש!' : '') + '</div>' : '<div class="soft">' + g.right + ' מתוך ' + g.total + ' נכון בפעם הראשונה</div>') +
      '<button class="big" data-act="play" data-g="' + g.kind + '">עוד סיבוב</button><button class="big ghost" data-act="home">לבית</button></div>';
  },
  stickers() {
    const n = stickerCount();
    return head('המדבקות שלי') + '<div class="card"><div class="small soft" style="margin-bottom:10px">מדבקה על כל 10 מילים שאת יודעת. יש לך ' + n + '.</div><div class="stickers">' + STK.map((s, i) => '<span class="' + (i < n ? '' : 'empty') + '" aria-label="' + (i < n ? 'מדבקה' : 'עוד לא') + '">' + s + '</span>').join('') + '</div></div>' +
      (S.prize ? '<div class="rule"><b>הפרס מאבא:</b> ' + esc(S.prize) + '</div>' : '');
  },
  dadteach() {
    const wk = Math.floor((today() + 4) / 7);
    const pool = allWords().filter(known);
    const src = pool.length >= 5 ? pool : allWords().filter((id) => S.P[id]).concat(UNITS[0].words);
    const ids = [];
    let k = wk * 7;
    while (ids.length < 5 && ids.length < src.length) { const id = src[k % src.length]; if (!ids.includes(id)) ids.push(id); k += 13; }
    const done = S.dadWeek[wk];
    return head('מלמדת את אבא') + '<div class="small soft">5 המילים של השבוע. תלמדי את אבא איך אומרים אותן, ותבדקי אם הוא זוכר.</div><div class="list">' +
      ids.map((id) => '<div class="li"><span><b class="en">' + esc(IT[id].en) + '</b> · ' + esc(IT[id].he) + '</span>' + sayBtn(IT[id].au) + '</div>').join('') + '</div>' +
      (done ? '<div class="rule">אבא כבר למד את המילים של השבוע. כל הכבוד למורה!</div>' : '<button class="big green" data-act="taught" data-w="' + wk + '">לימדתי את אבא! (+30 XP)</button>');
  },
  report() { return reportScreen(); },
  examIntro() { return examIntroScreen(); },
  exam() { return qScreen(); },
  examDone() { return S.lastExam && (S.tests || []).length ? examDoneScreen() : SCREENS.home(); },
  examHist() { return examHistScreen(); },
};
function head(t) { return '<div class="row"><button class="x" data-act="home" aria-label="חזרה לבית">' + backIcon + '</button><h1 style="font-size:24px">' + t + '</h1></div>'; }
function topBar() {
  const s = S.sess;
  let pr = 0, lab = '';
  if (V.s === 'exam') { const x = S.exam; pr = x.j / x.qs.length; lab = 'שאלה ' + (x.j + 1) + '/' + x.qs.length; }
  else if (V.s === 'game') { const g = V.game; pr = g.kind === 'speed' ? (1 - Math.max(0, g.end - Date.now()) / 60000) : g.j / Math.max(1, g.q.length); lab = g.kind === 'speed' ? Math.max(0, Math.ceil((g.end - Date.now()) / 1000)) + ' שנ׳' : (g.j + 1) + '/' + g.q.length; }
  else if (s) { const n = s.steps.length - 2; pr = Math.max(0, s.i - 1) / n; lab = 'שלב ' + Math.max(1, s.i) + ' מתוך ' + n; }
  return '<div class="top"><button class="x" data-act="home" aria-label="יציאה. ההתקדמות נשמרת">' + xIcon + '</button><div class="bar"><i style="width:' + Math.round(pr * 100) + '%"></i></div><span class="small soft" style="min-width:66px">' + lab + '</span></div>';
}
function tomorrowLine() {
  const u = curUnit();
  const left = u.words.filter((id) => !S.P[id]).length;
  const due = Object.keys(S.P).filter((id) => S.P[id].d <= today() + 1).length;
  return 'מחר: ' + (left ? 'עוד מילים חדשות מ"' + esc(u.title) + '"' : 'יחידה חדשה בקרוב') + (due ? ', וחזרה על ' + due + ' דברים שכדאי לזכור' : '');
}

// ---------- question screen ----------
function curQ() {
  if (V.s === 'game') return V.game.q[V.game.j];
  const st = S.sess.steps[S.sess.i];
  return st.q[S.sess.j];
}
function qScreen() {
  const q = V.q;
  const st = V.s === 'game' || V.s === 'exam' ? null : S.sess.steps[S.sess.i];
  let body = '';
  const answered = V.ans !== null;
  if (q.t === 'choice') {
    body = '<div class="' + (q.opts.length > 3 || q.opts.every((o) => o.label.length < 40) ? 'grid2' : 'list') + '">' + q.opts.map((o, i) => {
      let c = '';
      if (answered && q.exam) { if (o.v === V.ans) c = 'sel'; }
      else if (answered) { if (o.v === q.ans) c = 'ok'; else if (o.v === V.ans) c = 'bad'; }
      return '<button class="opt ' + c + '" data-act="pick" data-i="' + i + '" ' + (answered ? 'disabled' : '') + '>' + o.label + '</button>';
    }).join('') + '</div>';
  } else if (q.t === 'spell' || q.t === 'build') {
    const sep = q.t === 'spell' ? '' : ' ';
    body = '<div class="card slot" aria-label="התשובה שלך">' + V.built.map((k, i) => '<button class="tile" data-act="unbuild" data-i="' + i + '" ' + (answered ? 'disabled' : '') + '>' + esc(q.tiles[k]) + '</button>').join('') + '</div>' +
      '<div class="tiles">' + q.tiles.map((t, i) => V.built.includes(i) ? '' : '<button class="tile" data-act="build" data-i="' + i + '" ' + (answered ? 'disabled' : '') + '>' + esc(t) + '</button>').join('') + '</div>' +
      (answered ? '' : '<div class="grid2"><button class="big ghost" data-act="clear">ניקוי</button><button class="big" data-act="checkBuilt" ' + (V.built.length ? '' : 'disabled') + '>' + (q.exam ? 'הבא' : 'בדיקה') + '</button></div>');
    void sep;
  } else {
    body = '<input id="answer" type="text" dir="ltr" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="type here" aria-label="התשובה באנגלית" ' + (answered ? 'disabled value="' + esc(V.typed || '') + '"' : '') + '>' +
      (answered ? '' : '<div class="small soft">אפשר לדבר: לחצי על המיקרופון במקלדת (כשהמקלדת באנגלית).</div><div class="grid2"><button class="big ghost" data-act="giveup">' + (q.exam ? 'לא יודעת' : 'תגלי לי') + '</button><button class="big" data-act="checkTyped">' + (q.exam ? 'הבא' : 'בדיקה') + '</button></div>');
  }
  let fb = '';
  if (answered && q.exam) fb = '<div class="fb soft">נשמר</div>';
  else if (answered) {
    const ok = V.ok;
    const right = q.t === 'choice' ? (q.opts.find((o) => o.v === q.ans) || {}).label : q.t === 'type' ? en(q.ans) : en(q.full || q.ans);
    fb = '<div class="fb ' + (ok ? 'ok' : 'bad') + '">' + (ok ? pickN(['נכון!', 'מעולה!', 'יפה מאוד!', 'בדיוק!', 'אלופה!'], 1)[0] : 'כמעט. התשובה: ' + right) + '</div>' +
      (q.full ? '<div class="row"><span class="en" style="font-size:19px">' + esc(q.full) + '</span>' + sayBtn(q.src) + '</div>' : q.reveal ? '<div class="row"><b class="en" style="font-size:22px">' + esc(q.reveal) + '</b>' + sayBtn(q.src) + '</div>' : '') +
      (!ok && q.rule ? '<div class="rule">' + q.rule + '</div>' : '') +
      '<button class="big" data-act="nextQ">הבא</button>';
  }
  const title = V.s === 'exam' ? 'מבחן בקיאות · ' + (EXSEC.find((e) => e.k === S.exam.qs[S.exam.j].sec) || {}).name : V.s === 'game' ? V.game.title : st.title;
  return topBar() + '<div class="small soft" style="font-weight:600">' + esc(title) + ' · ' + esc(q.head) + '</div><div class="card prompt">' + q.prompt + '</div>' + body + fb;
}
function answer(ok, val) {
  const q = V.q;
  if (q.exam) { if (V.ans !== null) return; V.ans = val; V.ok = ok; render(); return examAnswer(ok, val); }
  V.ans = val; V.ok = ok;
  play(q.src);
  const inGame = V.s === 'game';
  const ctx = inGame ? V.game : S.sess;
  const first = !ctx.retry[q.id];
  if (first) { ctx.total++; if (ok) ctx.right++; }
  const st = inGame ? null : S.sess.steps[S.sess.i];
  const checkMode = st && st.check ? 'check' : (inGame ? 'check' : null);
  grade(q.id, ok, checkMode);
  const gain = ok ? (first ? 10 : 3) : 0;
  S.xp += gain; ctx.xp = (ctx.xp || 0) + gain;
  if (!ok && !ctx.retry[q.id] && !(inGame && ctx.kind === 'speed')) { ctx.retry[q.id] = 1; (inGame ? ctx.q : st.q).push(q.id); }
  if (inGame && ctx.kind === 'speed') {
    if (ok) ctx.score = (ctx.score || 0) + 1;
    if (!inGame) { }
  }
  save();
  render();
}
function nextQ() {
  if (V.s === 'game') {
    const g = V.game;
    g.j++;
    if (g.kind === 'speed') {
      if (Date.now() >= g.end) return finishGame();
      if (g.j >= g.q.length) g.q = g.q.concat(speedPool(20));
    }
    if (g.j >= g.q.length) return finishGame();
    return showQ();
  }
  S.sess.j++;
  const st = S.sess.steps[S.sess.i];
  if (S.sess.j >= st.q.length) return nextStep();
  save();
  showQ();
}
function showQ() {
  const id = curQ();
  const mode = V.s === 'game' ? V.game.mode : null;
  V.q = makeQ(id, mode);
  V.ans = null; V.ok = null; V.built = []; V.typed = '';
  if (V.s !== 'game') V.s = 'q';
  render();
  if (V.q.auto) play(V.q.src);
}

// ---------- session flow ----------
function startSession(resume) {
  if (!resume || !S.sess || S.sess.day !== today()) S.sess = buildSession();
  save();
  V.line = null;
  gotoStep();
}
function gotoStep() {
  const st = S.sess.steps[S.sess.i];
  if (st.t === 'dad') { V.s = 'dad'; return render(); }
  if (st.t === 'q') { if (S.sess.j >= st.q.length) return nextStep(); return showQ(); }
  if (st.t === 'learn') { V.s = 'learn'; render(); return play(IT[st.ids[S.sess.j]].au); }
  if (st.t === 'match') { V.game = null; V.m = newMatch(st.ids); V.s = 'match'; return render(); }
  if (st.t === 'done') {
    const r = dayRec();
    if (!r.done) { S.xp += 50; S.sess.xp += 50; }
    r.done = (r.done || 0) + 1;
    V.s = 'done'; save(); render();
  }
}
function nextStep() { S.sess.i++; S.sess.j = 0; save(); gotoStep(); }

// ---------- match game ----------
function newMatch(ids) {
  const ws = ids.map((id) => IT[id]);
  return { en: shuf(ws.map((w) => w.id)), he: shuf(ws.map((w) => w.id)), sel: null, done: {}, err: false };
}
function matchScreen() {
  const m = V.m;
  const n = Object.keys(m.done).length, all = m.en.length;
  const col = (arr, side) => '<div class="list">' + arr.map((id) => {
    const d = m.done[id], sel = side === 'en' && m.sel === id;
    return '<button class="opt ' + (d ? 'done' : sel ? 'sel' : '') + '" data-act="m' + side + '" data-id="' + id + '" ' + (d ? 'disabled' : '') + '>' + (side === 'en' ? en(IT[id].en) : esc(IT[id].he)) + '</button>';
  }).join('') + '</div>';
  return (V.s === 'game' ? '<div class="top"><button class="x" data-act="home" aria-label="יציאה">' + xIcon + '</button><b>זוגות</b></div>' : topBar()) +
    '<div class="small soft" style="font-weight:600">משחק זוגות: לחצי על מילה באנגלית ואז על הפירוש</div><div class="grid2">' + col(m.en, 'en') + col(m.he, 'he') + '</div>' +
    '<div class="fb ' + (m.err ? 'bad' : 'ok') + '">' + (n === all ? 'כל הזוגות נמצאו!' : m.err ? 'לא זה, נסי שוב' : n + ' מתוך ' + all + ' זוגות') + '</div>' +
    (n === all ? '<button class="big" data-act="matchDone">המשך</button>' : '');
}

// ---------- free games ----------
function seenWords() { return allWords().filter((id) => S.P[id]); }
function wordPool(n, prefer) {
  const u = curUnit();
  let pool = prefer === 'seen' ? seenWords() : [];
  if (pool.length < n) pool = pool.concat(u.words.filter((id) => !pool.includes(id)));
  const weak = pool.filter((id) => !known(id));
  return shuf(weak).slice(0, Math.ceil(n / 2)).concat(shuf(pool.filter((id) => known(id)))).concat(shuf(pool)).filter((v, i, a) => a.indexOf(v) === i).slice(0, n);
}
function speedPool(n) { return pickN(seenWords().length >= 8 ? seenWords() : UNITS[0].words, n); }
function startGame(kind) {
  const u = curUnit();
  let g = { kind, j: 0, right: 0, total: 0, retry: {}, xp: 0 };
  if (kind === 'match') { g.title = 'זוגות'; V.game = g; V.m = newMatch(wordPool(5, 'seen')); V.s = 'game'; return render(); }
  if (kind === 'listen') { g.title = 'שומעים ובוחרים'; g.mode = 'au2he'; g.q = wordPool(10, 'seen'); }
  if (kind === 'spell') { g.title = 'מאייתים'; g.mode = 'spell'; g.q = wordPool(30, 'seen').filter((id) => /^[a-z]{2,11}$/i.test(IT[id].en)).slice(0, 8); }
  if (kind === 'say') { g.title = 'אומרים באנגלית'; g.mode = 'type'; g.q = wordPool(8, 'seen'); }
  if (kind === 'speed') { g.title = 'מהירות'; g.mode = 'en2he'; g.q = speedPool(30); g.end = Date.now() + 60000; g.retry = {}; }
  if (kind === 'gram') { g.title = 'דקדוק'; const gr = u.gram.length ? u.gram : UNITS[0].gram; g.q = shuf(gr.filter((id) => !known(id))).slice(0, 8); if (g.q.length < 8) g.q = g.q.concat(pickN(gr.filter((id) => !g.q.includes(id)), 8 - g.q.length)); }
  if (kind === 'sent') { g.title = 'משפטים'; const s = UNITS[0].sents; g.q = shuf(s.filter((id) => !known(id))).slice(0, 8); if (g.q.length < 8) g.q = g.q.concat(pickN(s.filter((id) => !g.q.includes(id)), 8 - g.q.length)); }
  V.game = g; V.s = 'game';
  showQ();
}
function finishGame() {
  const g = V.game;
  if (g.kind === 'speed') { g.right = g.score || 0; if (g.right > (S.rec.speed || 0)) { S.rec.speed = g.right; g.newRec = true; } }
  save();
  V.s = 'gameDone'; render();
}

// ---------- proficiency test (מבחן בקיאות) ----------
// 30 questions over all the material, no hints and no right/wrong until the end.
// The result feeds the learning plan: right = known, wrong = back to review today.
const EXSEC = [
  { k: 'read', name: 'הבנת מילים', n: 7 },
  { k: 'listen', name: 'הקשבה', n: 5 },
  { k: 'write', name: 'כתיבה ואיות', n: 6 },
  { k: 'sent', name: 'משפטים', n: 4 },
  { k: 'gram', name: 'דקדוק', n: 8 },
];
function buildExam() {
  const words = allWords();
  const used = new Set();
  const take = (pool, n) => { const out = shuf(pool.filter((id) => !used.has(id))).slice(0, n); out.forEach((id) => used.add(id)); return out; };
  const qs = [];
  const add = (sec, ids, mode) => ids.forEach((id) => qs.push({ id, sec, mode }));
  add('read', take(words, 7), 'en2he');
  add('listen', take(words, 5), 'au2he');
  add('write', take(words, 3), 'he2en');
  add('write', take(words.filter((id) => /^[a-z]{3,9}$/i.test(IT[id].en)), 2), 'spell');
  add('write', take(words.filter((id) => /^[a-z ]{2,12}$/i.test(IT[id].en)), 1), 'type');
  const sents = UNITS[0].sents;
  add('sent', take(sents, 2), 'mean');
  add('sent', take(sents.filter((id) => IT[id].en.split(' ').length <= 7), 2), 'build');
  const tb = (ids) => UNITS[0].gram.filter((id) => ids.includes(IT[id].e.id));
  add('gram', take(tb(['B', 'C', 'D']), 2), null);
  add('gram', take(tb(['F', 'G']), 2), null);
  add('gram', take(tb(['J', 'K', 'L']), 2), null);
  add('gram', take(UNITS[1].gram, 2), null);
  return { day: today(), at: Date.now(), qs, j: 0, res: [] };
}
function startExam(resume) {
  if (!resume || !S.exam) S.exam = buildExam();
  save();
  V.s = 'exam';
  showExamQ();
}
function showExamQ() {
  const x = S.exam;
  if (x.j >= x.qs.length) return finishExam();
  const e = x.qs[x.j];
  V.q = makeQ(e.id, e.mode);
  V.q.exam = true;
  V.ans = null; V.ok = null; V.built = []; V.typed = '';
  V.s = 'exam';
  render();
  if (V.q.auto) play(V.q.src);
}
function examAnswer(ok, val) {
  const x = S.exam, e = x.qs[x.j], q = V.q, it = IT[e.id];
  let right;
  if (it.k === 'w') right = it.en + ' = ' + it.he;
  else if (it.k === 's') right = it.en + ' = ' + it.he;
  else right = q.full || q.ans;
  const given = q.t === 'choice' ? ((q.opts.find((o) => o.v === val) || {}).label || '') : String(val || '');
  x.res.push({ id: e.id, sec: e.sec, ok: !!ok, right, given: unesc(given.replace(/<[^>]+>/g, '')), src: q.src });
  grade(e.id, ok, 'check');
  if (!ok && S.P[e.id]) S.P[e.id].d = today();
  if (ok) S.xp += 5;
  x.j++;
  save();
  setTimeout(showExamQ, 250);
}
function unesc(s) { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; }
function examGrade(p) {
  if (p >= 95) return 'מצטיינת';
  if (p >= 85) return 'מצוין';
  if (p >= 70) return 'טוב מאוד';
  if (p >= 55) return 'טוב';
  return 'צריך עוד תרגול';
}
function examSecs(res) {
  return EXSEC.map((s) => { const r = res.filter((x) => x.sec === s.k); return { k: s.k, name: s.name, ok: r.filter((x) => x.ok).length, n: r.length }; }).filter((s) => s.n);
}
function finishExam() {
  const x = S.exam;
  const ok = x.res.filter((r) => r.ok).length;
  const pct = Math.round(ok / Math.max(1, x.res.length) * 100);
  const rec = { day: x.day, at: x.at, pct, ok, n: x.res.length, sec: examSecs(x.res).map((s) => [s.k, s.ok, s.n]) };
  S.tests = (S.tests || []).concat([rec]).slice(-20);
  S.xp += 50;
  S.lastExam = x;
  S.exam = null;
  tick(); save();
  V.s = 'examDone'; render();
}
function examText(rec, res) {
  const d = new Date(rec.at);
  const lines = ['מבחן הבקיאות של נוני, ' + d.getDate() + '.' + (d.getMonth() + 1) + ':', 'ציון: ' + rec.pct + ' (' + rec.ok + ' מתוך ' + rec.n + '), ' + examGrade(rec.pct)];
  rec.sec.forEach((s) => lines.push((EXSEC.find((e) => e.k === s[0]) || {}).name + ': ' + s[1] + ' מתוך ' + s[2]));
  const bad = (res || []).filter((r) => !r.ok);
  if (bad.length) lines.push('לחזור על: ' + bad.map((r) => r.right.split(' = ')[0]).join(', '));
  return lines.join('\n');
}
function examIntroScreen() {
  const last = (S.tests || []).slice(-1)[0];
  const resume = S.exam && S.exam.j > 0;
  return head('מבחן בקיאות') +
    '<div class="card" style="display:flex;flex-direction:column;gap:10px;line-height:1.55"><b>30 שאלות על כל מה שלמדת</b>' +
    '<div class="list">' + EXSEC.map((s) => '<div class="li"><span>' + s.name + '</span><span class="soft small">' + s.n + ' שאלות</span></div>').join('') + '</div>' +
    '<div class="small soft">בלי רמזים ובלי "תגלי לי". רואים מה נכון רק בסוף. לוקח בערך 10 דקות. מה שתטעי בו יחזור אלייך באימון של היום.</div></div>' +
    (last ? '<div class="rule">הציון הקודם: <b class="en">' + last.pct + '</b> (' + examGrade(last.pct) + ')</div>' : '') +
    (resume ? '<button class="big" data-act="examResume">להמשיך את המבחן (שאלה ' + (S.exam.j + 1) + ')</button><button class="big ghost" data-act="examStart">להתחיל מבחן חדש</button>' : '<button class="big" data-act="examStart">מתחילים!</button>') +
    ((S.tests || []).length ? '<button class="link" data-act="go" data-s="examHist">כל הציונים</button>' : '');
}
function examDoneScreen() {
  const x = S.lastExam, rec = S.tests[S.tests.length - 1];
  const secs = examSecs(x.res);
  const prev = S.tests.length > 1 ? S.tests[S.tests.length - 2] : null;
  const bad = x.res.filter((r) => !r.ok);
  const emoji = rec.pct >= 85 ? '🏆' : rec.pct >= 70 ? '🌟' : rec.pct >= 55 ? '👍' : '💪';
  return '<div style="display:flex;flex-direction:column;gap:16px;padding-top:12px">' +
    '<div style="text-align:center;display:flex;flex-direction:column;gap:6px"><div class="pop" style="font-size:76px">' + emoji + '</div><div class="en" style="font-size:56px;font-weight:800;color:var(--acc)">' + rec.pct + '</div><h1>' + examGrade(rec.pct) + '!</h1>' +
    '<div class="soft">' + rec.ok + ' מתוך ' + rec.n + ' נכון' + (prev ? ' · בפעם הקודמת ' + prev.pct + (rec.pct > prev.pct ? ', עלית ב-' + (rec.pct - prev.pct) + '!' : '') : '') + '</div></div>' +
    '<div class="card" style="display:flex;flex-direction:column;gap:12px">' + secs.map((s) => '<div style="display:flex;flex-direction:column;gap:5px"><div class="between small"><b>' + s.name + '</b><span class="en">' + s.ok + '/' + s.n + '</span></div><div class="bar"><i style="width:' + Math.round(s.ok / s.n * 100) + '%"></i></div></div>').join('') + '</div>' +
    (bad.length ? '<h2>מה כדאי לחזור עליו</h2><div class="list">' + bad.map((r) => '<div class="li"><span><b class="en">' + esc(r.right.split(' = ')[0]) + '</b>' + (r.right.includes(' = ') ? ' · ' + esc(r.right.split(' = ')[1]) : '') + (r.given ? '<div class="small soft">ענית: <bdi>' + esc(r.given) + '</bdi></div>' : '<div class="small soft">לא ענית</div>') + '</span>' + (r.src ? sayBtn(r.src) : '') + '</div>').join('') + '</div><div class="rule">המילים האלה יחכו לך בחזרה של האימון היומי.</div>' : '<div class="rule">אפס טעויות. מושלם!</div>') +
    '<button class="big green" data-act="examShare">שליחת הציון לאבא</button><button class="big ghost" data-act="home">לבית</button></div>';
}
function examHistScreen() {
  const t = (S.tests || []).slice().reverse();
  return head('כל הציונים') + '<div class="list">' + t.map((r) => { const d = new Date(r.at); return '<div class="li"><span>' + d.getDate() + '.' + (d.getMonth() + 1) + '.' + d.getFullYear() + '<div class="small soft">' + r.sec.map((s) => (EXSEC.find((e) => e.k === s[0]) || {}).name + ' ' + s[1] + '/' + s[2]).join(' · ') + '</div></span><b class="en" style="font-size:22px">' + r.pct + '</b></div>'; }).join('') + '</div>';
}

// ---------- report & backup ----------
function backupCode() { return 'NONI1.' + btoa(unescape(encodeURIComponent(JSON.stringify(Object.assign({}, S, { sess: null }))))); }
function restore(code) {
  try {
    const s = String(code).trim().replace(/^NONI1\./, '');
    const j = JSON.parse(decodeURIComponent(escape(atob(s))));
    if (!j || j.v !== 1 || !j.P) throw new Error('bad');
    S = Object.assign(fresh(), j); save(); return true;
  } catch (e) { return false; }
}
function weekStats() {
  const t = today();
  const days = [];
  for (let i = 6; i >= 0; i--) days.push({ t: t - i, r: S.days[t - i] });
  const mins = Math.round(days.reduce((a, d) => a + (d.r ? d.r.ms : 0), 0) / 60000);
  const act = days.filter((d) => d.r && d.r.a).length;
  const ans = days.reduce((a, d) => a + (d.r ? d.r.a : 0), 0), rt = days.reduce((a, d) => a + (d.r ? d.r.r : 0), 0);
  return { days, mins, act, acc: ans ? Math.round(rt / ans * 100) : 0, ans };
}
function gramPct(ids) { let r = 0, n = 0; ids.forEach((id) => { const p = S.P[id]; if (p) { r += p.r; n += p.r + p.w; } }); return n ? Math.round(r / n * 100) + '%' : '-'; }
function hardWords() { return Object.keys(S.P).filter((id) => IT[id] && IT[id].k === 'w' && S.P[id].w > 0 && S.P[id].b < 3).sort((a, b) => S.P[b].w - S.P[a].w).slice(0, 6); }
function reportText() {
  const w = weekStats();
  const lines = ['הדוח של נוני, השבוע:', 'ימי תרגול: ' + w.act + ' מתוך 7, ' + w.mins + ' דקות', 'רצף: ' + streak() + ' ימים, ' + S.xp + ' XP (' + rank().name + ')'];
  UNITS.filter((u) => u.words).forEach((u) => lines.push(u.title + ': ' + knownCount(u.words) + ' מתוך ' + u.words.length + ' מילים, דקדוק ' + u.sub + ' ' + gramPct(u.gram)));
  const lt = (S.tests || []).slice(-1)[0]; if (lt) lines.push('מבחן בקיאות אחרון: ' + lt.pct + ' (' + examGrade(lt.pct) + ')');
  const h = hardWords(); if (h.length) lines.push('עדיין קשה: ' + h.map((id) => IT[id].en).join(', '));
  return lines.join('\n');
}
function reportScreen() {
  const w = weekStats();
  const dn = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];
  const h = hardWords();
  return head('הדוח של אבא') +
    '<div class="card" style="display:flex;flex-direction:column;gap:10px"><b>ימי תרגול: ' + w.act + ' מתוך 7 · ' + w.mins + ' דקות</b><div class="week">' +
    w.days.map((d) => { const dt = new Date((d.t) * 86400000); return '<div><i class="' + (d.r && d.r.a ? 'on' : '') + '"></i>' + dn[dt.getUTCDay()] + '</div>'; }).join('') + '</div></div>' +
    '<div class="grid2">' + UNITS.filter((u) => u.words).map((u) => '<div class="card stat"><b class="en">' + knownCount(u.words) + ' / ' + u.words.length + '</b><span>מילים: ' + esc(u.title) + '</span></div><div class="card stat"><b class="en">' + gramPct(u.gram) + '</b><span>נכון ב-' + en(u.sub) + '</span></div>').join('') + '</div>' +
    examReportLine() +
    (h.length ? '<div class="rule"><b>עדיין קשה:</b> ' + en(h.map((id) => IT[id].en).join(', ')) + '</div>' : '') +
    '<button class="big green" data-act="share">שליחת הדוח לאבא</button>' +
    '<h2 style="margin-top:8px">הגדרות של אבא</h2>' +
    '<div class="card" style="display:flex;flex-direction:column;gap:10px"><label for="prize"><b>הפרס על כל המילים</b></label><input id="prize" type="text" style="font-size:17px" value="' + esc(S.prize || '') + '" placeholder="למשל: יום כיף עם אבא"><button class="big ghost" data-act="savePrize">שמירת הפרס</button></div>' +
    '<div class="card between"><b>קול</b><button class="big ghost" style="width:auto;padding:0 18px" data-act="mute">' + (S.mute ? 'כבוי, להדליק' : 'דולק, לכבות') + '</button></div>' +
    '<div class="card" style="display:flex;flex-direction:column;gap:10px"><b>גיבוי</b><div class="small soft">ההתקדמות שמורה בטלפון של נועם. כדאי לשלוח לאבא קוד גיבוי פעם בשבוע, כדי שאפשר יהיה לשחזר בטלפון אחר.</div>' +
    '<button class="big ghost" data-act="backup">שליחת קוד גיבוי</button><label for="restore" class="small soft">שחזור: הדביקי כאן קוד גיבוי</label><textarea id="restore" dir="ltr"></textarea><button class="big ghost" data-act="restore">שחזור מהקוד</button></div>' +
    '<div class="small soft" style="text-align:center">גרסה ' + APPV + '</div>';
}
async function shareText(text, title) {
  try { if (navigator.share) { await navigator.share({ title, text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast('הועתק. אפשר להדביק בוואטסאפ'); } catch (e) { toast('לא הצלחתי להעתיק'); }
}

// ---------- events ----------
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const a = b.dataset.act;
  lastAct = Math.max(lastAct, Date.now() - 59000);
  if (a === 'say') return play(b.dataset.src);
  if (a === 'home') { V.s = 'home'; V.game = null; return render(); }
  if (a === 'go') { V.s = b.dataset.s; return render(); }
  if (a === 'theme') { S.th = ((S.th || 0) + 1) % 3; save(); return render(); }
  if (a === 'unit') { S.cur = b.dataset.u; if (S.sess && S.sess.day === today() && S.sess.i <= 1) S.sess = null; save(); toast('עוברים ל"' + unitOf(S.cur).title + '"'); return render(); }
  if (a === 'start') return startSession(false);
  if (a === 'resume') return startSession(true);
  if (a === 'next') return nextStep();
  if (a === 'learnNext') {
    const st = S.sess.steps[S.sess.i];
    const id = st.ids[S.sess.j];
    if (!S.P[id]) { S.P[id] = { b: 1, d: today(), n: 0, r: 0, w: 0 }; }
    S.sess.j++; tick(); save();
    if (S.sess.j >= st.ids.length) return nextStep();
    render(); return play(IT[st.ids[S.sess.j]].au);
  }
  if (a === 'pick') { const o = V.q.opts[+b.dataset.i]; if (o.au && !V.q.exam) play(o.au); return answer(o.v === V.q.ans, o.v); }
  if (a === 'build') { V.built.push(+b.dataset.i); if (V.q.t === 'spell' && V.built.length === V.q.ans.length) return checkBuilt(); return render(); }
  if (a === 'unbuild') { V.built.splice(+b.dataset.i, 1); return render(); }
  if (a === 'clear') { V.built = []; return render(); }
  if (a === 'checkBuilt') return checkBuilt();
  if (a === 'checkTyped') return checkTyped();
  if (a === 'giveup') { V.typed = ''; return answer(false, ''); }
  if (a === 'nextQ') return nextQ();
  if (a === 'play') return startGame(b.dataset.g);
  if (a === 'examStart') { if (S.exam && S.exam.j > 0 && !confirm('להתחיל מבחן חדש? המבחן שהתחלת יימחק.')) return; return startExam(false); }
  if (a === 'examResume') return startExam(true);
  if (a === 'examShare') return shareText(examText(S.tests[S.tests.length - 1], S.lastExam && S.lastExam.res), 'מבחן הבקיאות של נוני');
  if (a === 'men') { const id = b.dataset.id; V.m.sel = id; V.m.err = false; play(IT[id].au); return render(); }
  if (a === 'mhe') {
    const m = V.m, id = b.dataset.id;
    if (!m.sel) { toast('קודם מילה באנגלית'); return; }
    if (m.sel === id) { m.done[id] = 1; m.sel = null; m.err = false; S.xp += 5; if (V.s !== 'game') S.sess.xp += 5; tick(); save(); }
    else { m.err = true; }
    return render();
  }
  if (a === 'matchDone') { if (V.s === 'game') { V.game.right = V.game.total = V.m.en.length; return finishGame(); } return nextStep(); }
  if (a === 'taught') { S.dadWeek[b.dataset.w] = 1; S.xp += 30; save(); toast('+30 XP'); return render(); }
  if (a === 'share') return shareText(reportText(), 'הדוח של נוני');
  if (a === 'backup') return shareText(backupCode(), 'קוד גיבוי של נוני');
  if (a === 'restore') { const v = $('#restore').value; if (!v.trim()) return toast('אין קוד להדביק'); if (confirm('לשחזר מהקוד? ההתקדמות הנוכחית בטלפון תוחלף.')) { toast(restore(v) ? 'שוחזר!' : 'הקוד לא תקין'); render(); } return; }
  if (a === 'savePrize') { S.prize = $('#prize').value.trim(); save(); return toast('נשמר'); }
  if (a === 'mute') { S.mute = !S.mute; save(); return render(); }
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.id === 'answer') { ev.preventDefault(); checkTyped(); } });
document.addEventListener('input', (ev) => {
  if (ev.target.id !== 'answer' || V.ans !== null || V.q.exam) return;
  const q = V.q; const n = norm(ev.target.value);
  if (n && q.accept.some((x) => norm(x) === n)) { V.typed = ev.target.value; answer(true, ev.target.value); }
});
function checkBuilt() {
  const q = V.q;
  const val = V.built.map((k) => q.tiles[k]).join(q.t === 'spell' ? '' : ' ');
  answer(norm(val) === norm(q.ans), val);
}
function checkTyped() {
  const el = $('#answer'); if (!el) return;
  const v = el.value; if (!v.trim()) return toast('כתבי תשובה, או "תגלי לי"');
  V.typed = v;
  answer(V.q.accept.some((x) => norm(x) === norm(v)), v);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { tick(); save(); } else lastAct = Date.now(); });

const APPV = '1.2';
function examCard() {
  const last = (S.tests || []).slice(-1)[0];
  return '<button class="card exam" data-act="go" data-s="examIntro"><div style="flex:1;text-align:start"><b>מבחן בקיאות</b><div class="small soft">' + (S.exam && S.exam.j > 0 ? 'באמצע, שאלה ' + (S.exam.j + 1) + ' מתוך ' + S.exam.qs.length : '30 שאלות על כל מה שלמדת') + '</div></div>' + (last ? '<div class="score en">' + last.pct + '</div>' : '<div class="score">📝</div>') + '</button>';
}
function examReportLine() {
  const t = (S.tests || []);
  if (!t.length) return '';
  const l = t[t.length - 1];
  return '<button class="card between" data-act="go" data-s="examHist" style="width:100%"><span><b>מבחן בקיאות אחרון</b><div class="small soft">' + examGrade(l.pct) + ' · ' + t.length + ' מבחנים עד היום</div></span><b class="en" style="font-size:26px;color:var(--acc)">' + l.pct + '</b></button>';
}
window.NONI = { S: () => S, q: () => V.q, buildExam, IT, UNITS, makeQ, buildSession, restore, backupCode, today };
render();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
})();
