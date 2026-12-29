/* The tests ("מבחנים"): one engine for the app and for Noam's hub page.
   Exams.init(host) once, then Exams.open('list') inside an element that host.root() returns.
   host: { D items from noniItems, st(): object that holds tests/exams/lastExam, save(), play(src), has(src),
           muted(), unmute(), onAnswer(id, ok), onStart(), onDone(rec), share(text), home() }
   Answers are checked only at the end, so she can go back and change them. An unfinished test is kept in st().exams. */
window.Exams = (function () {
  'use strict';
  let H = null, X = null, IT, UNITS;
  const C = window.NONI_EXAMS;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const shuf = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const heb = (s) => /[\u0590-\u05FF]/.test(s);
  const tx = (s) => heb(s) ? esc(s) : '<bdi class="xen">' + esc(s) + '</bdi>';
  const SEC = { read: 'הבנת מילים', listen: 'הקשבה', write: 'כתיבה ואיות', sent: 'משפטים', gram: 'דקדוק', text: 'הבנת הנקרא', think: 'השלמת משפטים' };
  const LIST = [
    { id: 'p64', em: '🏅', name: 'המילים מעמוד 64', sub: '12 המילים החדשות מהכיתה', n: 16 },
    { id: 'read', em: '📖', name: 'הבנת הנקרא', sub: 'סיפור קצר ושאלות. בכל פעם סיפור אחר', n: 6 },
    { id: 'listen', em: '🎧', name: 'הבנת הנשמע', sub: 'מקשיבים למילים ולמשפטים', n: 12, au: 1 },
    { id: 'dict', em: '✏️', name: 'הכתבה באנגלית', sub: 'שומעים מילה וכותבים אותה', n: 10, au: 1 },
    { id: 'tobe', em: '🧩', name: 'am / is / are', sub: 'חיובי, שלילי ושאלות', n: 16 },
    { id: 'family', em: '👨‍👩‍👧', name: 'המשפחה, have / has', sub: 'מילים ודקדוק', n: 16 },
    { id: 'nums', em: '📅', name: 'מספרים, ימים וחודשים', sub: 'מילים וחשיבה', n: 14 },
    { id: 'house', em: '🏠', name: 'בבית, באוכל ובכיתה', sub: 'מקומות, חפצים ואוכל', n: 14 },
    { id: 'verbs', em: '⚡', name: 'פעלים ותארים', sub: 'מה עושים ואיך זה', n: 14 },
    { id: 'all', em: '🏆', name: 'המבחן הגדול', sub: 'קצת מכל מה שלמדת', n: 30, au: 1 },
  ];
  const def = (id) => LIST.find((e) => e.id === id) || LIST[LIST.length - 1];

  // ---------- questions ----------
  // q: {id, sec, t: choice|spell|build|type, head, big, au (heard now), rv (heard in the review), opts, tiles, ans, acc, show, txt}
  const words = (u) => UNITS.find((x) => x.id === u).words;
  const allWords = () => UNITS.flatMap((u) => u.words);
  const byEn = (names) => UNITS[0].words.filter((id) => names.includes(IT[id].en));
  const spellable = (id) => /^[a-z]{3,9}$/i.test(IT[id].en);
  function others(it, pool, key, n) {
    const out = [];
    for (const id of shuf(pool).concat(shuf(allWords()))) {
      const x = IT[id];
      if (x === it || X.clash(it, x) || x.en.toLowerCase() === it.en.toLowerCase() || out.some((o) => o[key] === x[key])) continue;
      out.push(x); if (out.length === n) break;
    }
    return out;
  }
  function wordQ(id, kind, sec, pool) {
    const it = IT[id], b = { id, sec, rv: it.au, show: it.en, he: it.he };
    pool = pool || UNITS.find((u) => u.id === it.u).words;
    if ((kind === 'hear' || kind === 'dict') && !H.has(it.au)) kind = kind === 'hear' ? 'mean' : 'type';
    if (kind === 'mean' || kind === 'hear') return Object.assign(b, { t: 'choice', head: kind === 'hear' ? 'מקשיבים. מה פירוש המילה?' : 'מה פירוש המילה?', big: kind === 'hear' ? '' : it.en, au: kind === 'hear' ? it.au : '', opts: shuf([it].concat(others(it, pool, 'he', 3)).map((x) => x.he)), ans: it.he });
    if (kind === 'say') return Object.assign(b, { t: 'choice', head: 'איך אומרים באנגלית?', big: it.he, opts: shuf([it].concat(others(it, pool, 'en', 3)).map((x) => x.en)), ans: it.en });
    if (kind === 'spell') {
      const l = it.en.toLowerCase().split('');
      return Object.assign(b, { t: 'spell', head: 'מרכיבים את המילה מאותיות', big: it.he, au: H.has(it.au) ? it.au : '', tiles: shuf(l.concat(shuf('abcdefghilmnoprstuy'.split('').filter((c) => !l.includes(c))).slice(0, 2))), ans: it.en.toLowerCase() });
    }
    // written tests check spelling, so digits ("50") are not an answer
    const acc = [it.en].concat(it.enAlt.filter((x) => !/\d/.test(x)), kind === 'dict' ? [] : X.sameHe(it));
    return Object.assign(b, { t: 'type', head: kind === 'dict' ? 'מקשיבים וכותבים באנגלית' : 'כותבים באנגלית', big: it.he, au: kind === 'dict' ? it.au : '', acc, ans: it.en });
  }
  function sentQ(id, kind, sec) {
    const it = IT[id], b = { id, sec, rv: it.au, show: it.en, he: it.he };
    if (kind === 'hear' && !H.has(it.au)) kind = 'mean';
    if (kind === 'build') { const w = it.en.replace(/[.?!]$/, '').split(' '); return Object.assign(b, { t: 'build', head: 'מסדרים את המילים למשפט', big: it.he, tiles: shuf(w), ans: w.join(' ') }); }
    const o = shuf(UNITS[0].sents.filter((x) => IT[x].he !== it.he)).slice(0, 2).map((x) => IT[x].he);
    return Object.assign(b, { t: 'choice', head: kind === 'hear' ? 'מקשיבים. מה פירוש המשפט?' : 'מה פירוש המשפט?', big: kind === 'hear' ? '' : it.en, au: kind === 'hear' ? it.au : '', opts: shuf([it.he].concat(o)), ans: it.he });
  }
  function gramQ(id) {
    const it = IT[id], b = { id, sec: 'gram', rv: it.au };
    if (it.k === 'g') return Object.assign(b, { sec: it.wrong ? 'think' : 'gram', t: 'choice', head: it.wrong ? 'איזו מילה חסרה?' : 'have או has?', big: it.p, opts: it.wrong ? shuf([it.a].concat(it.wrong)) : ['have', 'has'], ans: it.a, show: it.p.replace('___', it.a) });
    const e = it.e, x = it.x;
    if (e.t === 'tr') return Object.assign(b, { t: 'choice', head: e.h, big: x[0], opts: shuf(x.slice(1, 4)), ans: x[1], show: x[0], he: x[1] });
    if (e.t === 'pk') { const p = x[0].includes('___') ? x[0] : x[0] + ' ___'; return Object.assign(b, { t: 'choice', head: e.h, big: p, opts: x[2] || e.o, ans: x[1], show: p.replace('___', x[1]) }); }
    if (e.t === 'fl') { const f = x[0].replace('___', x[1]); return Object.assign(b, { t: 'type', head: e.h, big: x[0], acc: [x[1], f], ans: x[1], show: f }); }
    return Object.assign(b, { t: 'type', head: e.h, big: x[0].join(e.sep ? ' / ' : ' + '), acc: [x[1]], ans: x[1], show: x[1] });
  }
  function fixedQ(key, i) { const r = C.fixed[key][i]; return { id: 'x-' + key + '-' + i, sec: 'think', t: 'choice', head: 'בוחרים את התשובה הנכונה', big: r[0], opts: shuf([r[1]].concat(r[2])), ans: r[1], show: r[0].includes('___') ? r[0].replace('___', r[1]) : r[0] + ' ' + r[1] }; }
  const tobe = (ids, n) => shuf(UNITS[0].gram.filter((id) => ids.includes(IT[id].e.id))).slice(0, n).map(gramQ);
  // deals each word once, then hands them out to the question kinds in order
  function deal(pool, plan) {
    const left = shuf(pool), qs = [];
    plan.forEach(([kind, sec, n]) => { for (let k = 0; k < n; k++) { let i = kind === 'spell' || kind === 'dict' || kind === 'type' ? left.findIndex(spellable) : 0; if (i < 0) i = 0; if (left.length) qs.push(wordQ(left.splice(i, 1)[0], kind, sec, pool)); } });
    return qs;
  }
  function group(key) { return deal(byEn(C.groups[key]), [['spell', 'write', 1], ['type', 'write', 2], ['mean', 'read', 3], ['hear', 'listen', 2], ['say', 'read', 2]]).concat(shuf(C.fixed[key].map((_, i) => i)).slice(0, 4).map((i) => fixedQ(key, i))); }
  const ORDER = ['read', 'listen', 'write', 'sent', 'think', 'gram', 'text'];
  function make(id) {
    let q = [], txt = null;
    const U1 = UNITS[1], U64 = UNITS[2], S0 = UNITS[0].sents;
    if (id === 'p64') q = deal(U64.words, [['spell', 'write', 2], ['type', 'write', 2], ['mean', 'read', 3], ['hear', 'listen', 3], ['say', 'read', 2]]).concat(shuf(U64.gram).slice(0, 4).map(gramQ));
    else if (id === 'family') q = deal(U1.words.filter((w) => !['have', 'has'].includes(IT[w].en)), [['spell', 'write', 1], ['type', 'write', 2], ['mean', 'read', 3], ['hear', 'listen', 2], ['say', 'read', 2]]).concat(shuf(U1.gram).slice(0, 6).map(gramQ));
    else if (id === 'tobe') q = tobe(['B', 'C'], 4).concat(tobe(['D'], 2), tobe(['F'], 2), tobe(['G', 'H'], 3), tobe(['J'], 2), tobe(['K'], 1), tobe(['M', 'N'], 2));
    else if (id === 'listen') { q = shuf(S0).slice(0, 7).map((s) => sentQ(s, 'hear', 'sent')).concat(deal(allWords().filter((w) => !['have', 'has'].includes(IT[w].en)), [['hear', 'listen', 5]])); }
    else if (id === 'dict') q = deal(allWords().filter(spellable), [['dict', 'write', 10]]);
    else if (id === 'read') {
      // the text she has not had for the longest time
      const seen = tests().filter((t) => t.x === 'read').map((t) => t.txt);
      const age = (i) => seen.lastIndexOf(i);
      txt = shuf(C.texts.map((_, i) => i)).sort((a, b) => age(a) - age(b))[0];
      q = C.texts[txt].q.map((r, i) => ({ id: 'x-text-' + txt + '-' + i, sec: 'text', t: 'choice', head: 'קוראים ועונים', big: r[0], opts: shuf([r[1]].concat(r[2])), ans: r[1], show: r[0], he: r[1], txt }));
    } else if (id === 'all') {
      q = deal(allWords().filter((w) => !['have', 'has'].includes(IT[w].en)), [['spell', 'write', 2], ['type', 'write', 2], ['say', 'write', 2], ['mean', 'read', 7], ['hear', 'listen', 5]])
        .concat(shuf(S0).slice(0, 4).map((s, i) => sentQ(s, i < 2 ? 'mean' : 'build', 'sent')),
          tobe(['B', 'C', 'D'], 2), tobe(['F', 'G'], 1), tobe(['J', 'K'], 1), shuf(U1.gram).slice(0, 2).map(gramQ), shuf(U64.gram).slice(0, 2).map(gramQ));
    } else q = group(id);
    if (id !== 'read' && id !== 'listen' && id !== 'tobe') q = q.map((x, i) => [x, i]).sort((a, b) => ORDER.indexOf(a[0].sec) - ORDER.indexOf(b[0].sec) || a[1] - b[1]).map((x) => x[0]);
    if (id === 'listen') q = shuf(q);
    return { x: id, at: Date.now(), txt, qs: q, j: 0, res: q.map(() => null) };
  }
  // res[j]: null = not answered, '' = skipped, a string = the answer
  const right = (q, v) => v != null && v !== '' && (q.t === 'choice' ? v === q.ans : (q.acc || [q.ans]).some((a) => X.norm(a) === X.norm(v)));

  // ---------- state ----------
  const st = () => { const s = H.st(); if (!Array.isArray(s.tests)) s.tests = []; if (!s.exams || typeof s.exams !== 'object') s.exams = {}; return s; };
  const tests = () => st().tests.map((t) => t.x ? t : Object.assign({ x: 'all' }, t));
  const of = (id) => tests().filter((t) => t.x === id);
  const best = (id) => of(id).reduce((m, t) => Math.max(m, t.pct), -1);
  const medal = (p) => p >= 90 ? '🥇' : p >= 75 ? '🥈' : p >= 55 ? '🥉' : '';
  const word = (p) => p >= 95 ? 'מצטיינת' : p >= 85 ? 'מצוין' : p >= 70 ? 'טוב מאוד' : p >= 55 ? 'טוב' : 'צריך עוד תרגול';
  const run = (id) => { const r = st().exams[id]; return r && Array.isArray(r.qs) && r.qs.length && Array.isArray(r.res) ? r : null; };
  const V = { s: 'list', id: null, r: null, fix: false, chk: null, built: [], ask: false };

  // ---------- drawing ----------
  const spk = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>';
  const say = (src, cls) => src && H.has(src) ? '<button type="button" class="xsay ' + (cls || '') + '" data-x="say" data-src="' + esc(src) + '" aria-label="השמעה">' + spk + '</button>' : '';
  const btn = (act, label, cls, more) => '<button type="button" class="xbig ' + (cls || '') + '" data-x="' + act + '" ' + (more || '') + '>' + label + '</button>';
  const top = (t, act) => '<div class="xtop"><button type="button" class="xx" data-x="' + act + '" aria-label="חזרה"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button><h2>' + t + '</h2></div>';
  const date = (at) => { const d = new Date(at); return d.getDate() + '.' + (d.getMonth() + 1); };

  function listV() {
    const done = LIST.filter((e) => best(e.id) >= 0).length;
    return top('המבחנים שלי', 'home') + '<p class="xsoft">' + (done ? 'עשית ' + done + ' מתוך ' + LIST.length + ' מבחנים. ' : '') + 'בכל פעם מקבלים שאלות אחרות, אז אפשר לחזור ולשפר את הציון.</p><div class="xlist">' +
      LIST.map((e) => {
        const b = best(e.id), r = run(e.id);
        return '<button type="button" class="xrow" data-x="intro" data-id="' + e.id + '"><span class="xem" aria-hidden="true">' + e.em + '</span><span class="xgrow"><b>' + tx(e.name) + '</b><small>' + (r ? 'באמצע, שאלה ' + (r.j + 1) + ' מתוך ' + r.qs.length : esc(e.sub)) + '</small></span>' +
          (r ? '<span class="xtag">להמשיך</span>' : b >= 0 ? '<span class="xscore">' + medal(b) + ' ' + b + '</span>' : '<span class="xsoft xsmall">' + e.n + ' שאלות</span>') + '</button>';
      }).join('') + '</div>' + (tests().length ? '<button type="button" class="xlink" data-x="hist">כל הציונים שלי</button>' : '');
  }
  function introV() {
    const e = def(V.id), r = run(e.id), b = best(e.id), last = of(e.id).slice(-1)[0];
    return top(tx(e.name), 'list') + '<div class="xcard xc"><div class="xhuge">' + e.em + '</div><b class="xbigtx">' + e.n + ' שאלות</b><p>' + esc(e.sub) + '.</p>' +
      '<p class="xsoft">אין רמזים. אפשר לחזור לשאלה קודמת ולשנות. את התשובות הנכונות רואים בסוף.</p>' +
      (last ? '<p>הציון האחרון: <b>' + last.pct + '</b> · השיא: <b>' + b + '</b> ' + medal(b) + '</p>' : '') + '</div>' +
      (H.muted() ? '<div class="xnote">הקול כבוי, ובמבחן יש שאלות שצריך לשמוע. <button type="button" class="xlink" data-x="unmute">להדליק את הקול</button></div>' : '') +
      (r ? btn('resume', 'להמשיך משאלה ' + (r.j + 1)) + btn('start', V.ask ? 'בטוחה? התשובות יימחקו' : 'להתחיל מההתחלה', 'gh') : btn('start', 'מתחילים!'));
  }
  function runV() {
    const r = V.r, q = r.qs[r.j], v = r.res[r.j], c = V.chk;
    let body = '';
    if (q.t === 'choice') {
      body = '<div class="xopts ' + (q.opts.length === 4 && q.opts.every((o) => o.length < 16) || q.opts.length === 2 ? 'two' : q.opts.every((o) => o.length < 9) ? 'three' : '') + '">' + q.opts.map((o, i) => {
        const k = c ? (o === q.ans ? 'ok' : o === v ? 'bad' : '') : o === v ? 'sel' : '';
        return '<button type="button" class="xopt ' + k + '" data-x="pick" data-i="' + i + '" aria-pressed="' + (o === v) + '" ' + (c ? 'disabled' : '') + '>' + tx(o) + '</button>';
      }).join('') + '</div>';
    } else if (q.t === 'type') {
      body = '<input id="xin" type="text" dir="ltr" lang="en" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="type here" aria-label="התשובה באנגלית" value="' + esc(v || '') + '" ' + (c ? 'disabled' : '') + '>';
    } else {
      body = '<div class="xslot" aria-label="התשובה שלך">' + V.built.map((k, i) => '<button type="button" class="xtile" data-x="un" data-i="' + i + '" ' + (c ? 'disabled' : '') + '>' + esc(q.tiles[k]) + '</button>').join('') + '</div><div class="xtiles">' +
        q.tiles.map((t, i) => '<button type="button" class="xtile' + (V.built.includes(i) ? ' off' : '') + '" data-x="add" data-i="' + i + '" ' + (c || V.built.includes(i) ? 'disabled' : '') + '>' + esc(t) + '</button>').join('') + '</div>';
    }
    const T = q.txt != null ? C.texts[q.txt] : null;
    const txt = T ? '<div class="xtext" dir="ltr" lang="en" tabindex="0"><b>' + esc(T.title) + '</b>' + T.text.split('\n').map((p) => '<p>' + esc(p) + '</p>').join('') + '<p class="xsoft xsmall" dir="auto">' + esc(T.gloss) + '</p></div>' : '';
    const foot = c ? '<div class="xfb ' + (c.ok ? 'ok' : 'bad') + '"><b>' + (c.ok ? 'נכון! תיקנת' : 'התשובה: ' + tx(q.ans)) + '</b></div>' + btn('fixnext', 'הבא')
      : '<div class="xfoot">' + (V.fix ? btn('skip', 'תגלי לי', 'gh') + btn('check', 'בדיקה', '', 'id="xgo"') : (r.j ? btn('prev', 'הקודמת', 'gh') : '') + btn('go', r.j + 1 === r.qs.length ? 'סיום המבחן' : 'הבאה', '', 'id="xgo"')) + '</div>' +
        (V.fix ? '' : '<button type="button" class="xlink" data-x="skip" id="xskip">לא יודעת, לדלג</button>');
    return '<div class="xtop"><button type="button" class="xx" data-x="leave" aria-label="יציאה. התשובות נשמרות">✕</button><div class="xbar" role="progressbar" aria-valuemin="0" aria-valuemax="' + r.qs.length + '" aria-valuenow="' + r.j + '"><i style="width:' + Math.round(r.j / r.qs.length * 100) + '%"></i></div><span class="xsmall xsoft">' + (V.fix ? 'נשארו ' + (r.qs.length - r.j) : (r.j + 1) + ' מתוך ' + r.qs.length) + '</span></div>' +
      '<p class="xsmall xsoft"><b>' + (V.fix ? 'מתקנים טעויות' : tx(def(r.x).name)) + '</b> · ' + esc(q.head) + '</p>' + txt +
      '<div class="xcard xq' + (T ? ' low' : '') + '">' + (q.big ? '<div class="' + (q.big.length > 14 ? 'xs' : 'xw') + '">' + tx(q.big) + '</div>' : '') + (q.au ? say(q.au, q.big ? '' : 'huge') : '') + '</div>' + body + foot;
  }
  function secs(r) { const o = []; r.qs.forEach((q, i) => { let s = o.find((x) => x[0] === q.sec); if (!s) o.push(s = [q.sec, 0, 0]); s[2]++; if (right(q, r.res[i])) s[1]++; }); return o; }
  function doneV() {
    const r = st().lastExam, rec = r && of(r.x).slice(-1)[0];
    if (!r || !rec || !Array.isArray(r.qs)) { V.s = 'list'; return listV(); }
    const p = of(r.x).slice(-2, -1)[0], bad = r.qs.map((q, i) => ({ q, v: r.res[i] })).filter((x) => !right(x.q, x.v));
    return top(tx(def(r.x).name), 'list') + '<div class="xcard xc"><div class="xhuge">' + (medal(rec.pct) || '💪') + '</div><div class="xpct">' + rec.pct + '</div><b class="xbigtx">' + word(rec.pct) + '!</b><p class="xsoft">' + rec.ok + ' מתוך ' + rec.n + ' נכון' + (p ? ' · בפעם הקודמת ' + p.pct + (rec.pct > p.pct ? '. עלית!' : '') : '') + '</p></div>' +
      (rec.sec.length > 1 ? '<div class="xcard">' + rec.sec.map((s) => '<div class="xsec"><span>' + (SEC[s[0]] || '') + '</span><b>' + s[1] + ' מתוך ' + s[2] + '</b><div class="xbar"><i style="width:' + Math.round(s[1] / s[2] * 100) + '%"></i></div></div>').join('') + '</div>' : '') +
      (bad.length ? btn('fix', bad.length === 1 ? 'לתקן את הטעות' : 'לתקן את ' + bad.length + ' הטעויות') + '<h3>מה כדאי לחזור עליו</h3><div class="xlist">' + bad.map((x) => '<div class="xrow"><span class="xgrow"><b>' + tx(x.q.show) + '</b>' + (x.q.he ? '<small>' + tx(x.q.he) + '</small>' : '') + '<small class="xbadtx">' + (x.v ? 'ענית: ' + tx(x.v) : 'לא ענית') + '</small></span>' + say(x.q.rv) + '</div>').join('') + '</div>'
        : '<div class="xnote">אפס טעויות. מושלם!</div>') +
      btn('share', 'לשלוח את הציון לאבא', 'gh') + btn('start', 'מבחן חדש באותו נושא', 'gh', 'data-id="' + r.x + '"') + btn('list', 'לכל המבחנים', 'gh');
  }
  function fixedV() { return '<div class="xcard xc"><div class="xhuge">🎯</div><b class="xbigtx">תיקנת את כל הטעויות!</b><p>עכשיו כדאי לנסות שוב את המבחן ולראות את הציון עולה.</p></div>' + btn('start', 'מבחן חדש באותו נושא', '', 'data-id="' + V.id + '"') + btn('list', 'לכל המבחנים', 'gh'); }
  function histV() {
    const t = tests().slice().reverse();
    return top('כל הציונים', 'list') + '<div class="xlist">' + t.map((r) => '<div class="xrow"><span class="xem" aria-hidden="true">' + def(r.x).em + '</span><span class="xgrow"><b>' + tx(def(r.x).name) + '</b><small>' + date(r.at) + ' · ' + r.ok + ' מתוך ' + r.n + '</small></span><span class="xscore">' + medal(r.pct) + ' ' + r.pct + '</span></div>').join('') + '</div>';
  }
  function paint(keep) {
    const el = H.root(); if (!el) return;
    el.classList.add('xm');
    el.innerHTML = { list: listV, intro: introV, run: runV, done: doneV, fixed: fixedV, hist: histV }[V.s]();
    if (V.s === 'run') sync();
    if (!keep) window.scrollTo(0, 0);
  }
  // "next" is open only when there is an answer; skipping has its own button
  function sync() { const g = document.getElementById('xgo'); if (g) g.disabled = !value(); }
  function value() {
    const r = V.r, q = r.qs[r.j];
    if (q.t === 'type') { const i = document.getElementById('xin'); return i ? i.value.trim() : ''; }
    if (q.t === 'choice') return r.res[r.j] || '';
    return V.built.map((k) => q.tiles[k]).join(q.t === 'spell' ? '' : ' ');
  }
  function showQ() {
    const r = V.r, q = r.qs[r.j]; V.s = 'run'; V.chk = null; V.built = [];
    // rebuild the tiles of an answer given before
    if (q.tiles && r.res[r.j]) { const left = q.tiles.map((t, i) => i); (q.t === 'spell' ? r.res[r.j].split('') : r.res[r.j].split(' ')).forEach((t) => { const k = left.findIndex((i) => q.tiles[i] === t); if (k >= 0) V.built.push(left.splice(k, 1)[0]); }); }
    paint();
    if (q.t === 'type') { const i = document.getElementById('xin'); try { i.focus({ preventScroll: true }); } catch (e) { } }
    if (q.au) H.play(q.au);
  }
  const keepAnswer = () => { if (V.s === 'run' && !V.fix && V.r) { const v = value(), j = V.r.j; if (v) V.r.res[j] = v; else if (V.r.qs[j].t === 'type' && V.r.res[j]) V.r.res[j] = null; H.save(); } };
  function move(d) { V.r.j += d; if (!V.fix) H.save(); V.r.j >= V.r.qs.length ? finish() : showQ(); }
  function start(id) {
    const s = st(); V.id = id; V.fix = false; V.ask = false;
    s.exams[id] = V.r = make(id); H.save(); if (H.onStart) H.onStart(); showQ();
  }
  function finish() {
    if (V.fix) { V.s = 'fixed'; return paint(); }
    const r = V.r, s = st(), n = r.qs.length, ok = r.qs.filter((q, i) => right(q, r.res[i])).length;
    const d = new Date(); const rec = { x: r.x, at: r.at, day: Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000), pct: Math.round(ok / n * 100), ok, n, sec: secs(r) };
    if (r.txt != null) rec.txt = r.txt;
    s.tests = s.tests.concat([rec]).slice(-60);
    s.lastExam = r; delete s.exams[r.x];
    r.qs.forEach((q, i) => H.onAnswer(q.id, right(q, r.res[i])));
    H.onDone(rec); H.save();
    V.s = 'done'; paint();
  }
  function shareText() {
    const r = st().lastExam, rec = of(r.x).slice(-1)[0];
    const bad = r.qs.filter((q, i) => !right(q, r.res[i])).map((q) => q.show);
    return ['המבחן של נוני: ' + def(r.x).name + ', ' + date(rec.at), 'ציון: ' + rec.pct + ' (' + rec.ok + ' מתוך ' + rec.n + '), ' + word(rec.pct)]
      .concat(rec.sec.length > 1 ? rec.sec.map((s) => SEC[s[0]] + ': ' + s[1] + ' מתוך ' + s[2]) : [], bad.length ? ['לחזור על: ' + bad.join(', ')] : []).join('\n');
  }
  function act(b) {
    const a = b.dataset.x, r = V.r;
    if (a === 'say') return H.play(b.dataset.src);
    if (a === 'home') return H.home();
    if (a === 'list') { V.s = 'list'; return paint(); }
    if (a === 'hist') { V.s = 'hist'; return paint(); }
    if (a === 'intro') { V.id = b.dataset.id; V.ask = false; V.s = 'intro'; return paint(); }
    if (a === 'unmute') { H.unmute(); return paint(true); }
    if (a === 'start') { const id = b.dataset.id || V.id; if (V.s === 'intro' && run(id) && !V.ask) { V.ask = true; return paint(true); } return start(id); }
    if (a === 'resume') { V.r = run(V.id); V.fix = false; if (H.onStart) H.onStart(); return showQ(); }
    if (a === 'share') return H.share(shareText());
    if (a === 'fix') {
      const l = st().lastExam, qs = l.qs.filter((q, i) => !right(q, l.res[i]));
      V.id = l.x; V.fix = true; V.r = { x: l.x, qs, j: 0, res: qs.map(() => null) }; if (H.onStart) H.onStart(); return showQ();
    }
    if (V.s !== 'run') return;
    const q = r.qs[r.j];
    if (a === 'leave') { keepAnswer(); if (V.fix) V.s = 'done'; else V.s = 'list'; V.fix = false; return paint(); }
    if (a === 'pick') { r.res[r.j] = q.opts[+b.dataset.i]; if (!V.fix) H.save(); return paint(true); }
    if (a === 'add') { V.built.push(+b.dataset.i); return paint(true); }
    if (a === 'un') { V.built.splice(+b.dataset.i, 1); if (!V.built.length) r.res[r.j] = null; return paint(true); }
    if (a === 'prev') { keepAnswer(); return move(-1); }
    if (a === 'go') { const v = value(); if (!v) return; r.res[r.j] = v; return move(1); }
    if (a === 'skip' && !V.fix) { r.res[r.j] = ''; return move(1); }
    if (a === 'check' || a === 'skip') {
      const v = a === 'skip' ? '' : value(); if (a === 'check' && !v) return;
      r.res[r.j] = v; V.chk = { ok: right(q, v) };
      if (!V.chk.ok) { r.qs.push(q); r.res.push(null); } // comes back until it is right
      paint(true); if (q.rv) H.play(q.rv); return;
    }
    if (a === 'fixnext') return move(1);
  }
  document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-x]'); if (b && !b.disabled && H) act(b); });
  document.addEventListener('input', (ev) => { if (ev.target.id === 'xin') sync(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.id === 'xin') { ev.preventDefault(); const g = document.getElementById('xgo'); if (g && !g.disabled) g.click(); } });
  document.addEventListener('visibilitychange', () => { if (H && document.hidden) keepAnswer(); });
  return {
    init(host) { H = host; X = host.D; IT = X.IT; UNITS = X.UNITS; },
    open(s) { V.s = s || 'list'; V.fix = false; V.ask = false; paint(); },
    // called when the host leaves the screen, so a half-written answer is not lost
    leave() { keepAnswer(); if (V.s === 'run') V.s = 'list'; },
    LIST, make, right, tests, best, medal, word, name: (id) => def(id).name,
    running: () => LIST.find((e) => run(e.id)),
  };
})();
