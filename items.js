/* Builds the practice items (words, sentences, grammar) from content/data.js. Shared by the app and by Noam's hub page. */
window.noniItems = function (D) {
  'use strict';
  const IT = {}, UNITS = [];
  const split = (s) => (s || '').split('|').filter(Boolean);
  const u0 = { id: 'u0', n: 0, title: 'המילים של אבא', sub: 'To be', words: [], sents: [], gram: [] };
  D.W.forEach((w, i) => {
    const id = 'w-' + i;
    IT[id] = { id, u: 'u0', k: 'w', en: w[0], he: w[1], alt: split(w[2]), enAlt: split(w[3]), au: 'audio/w-' + i + '.mp3' };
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
      IT[id] = { id, u: U.id, k: 'w', en: w[0], he: w[1], alt: split(w[2]), enAlt: [], au: 'audio/' + U.id + 'w-' + f + '.mp3', ex: { en: w[3], he: w[4], au: 'audio/' + U.id + 'x-' + f + '.mp3' } };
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
  UNITS.push(u0, learnUnit(D.U1), learnUnit(D.U64));
  // every accepted Hebrew meaning of a word; two words "clash" when they share one,
  // so they must never appear as right and wrong answers of the same question
  const meanings = (it) => it.he.split(' / ').concat(it.alt || []);
  const clash = (a, b) => { const m = meanings(b); return meanings(a).some((x) => m.includes(x)); };
  // English words that are also right for the same Hebrew prompt (many / a lot of)
  const sameHe = (it) => Object.values(IT).filter((x) => x.k === 'w' && x !== it && x.he === it.he).map((x) => x.en);
  const norm = (s) => String(s).toLowerCase().replace(/[’‘`´ʼ]/g, "'").replace(/[.?!,;:"“”]/g, ' ')
    .replace(/\b(is|are)n'?t\b/g, '$1 not').replace(/\bi'?m\b/g, 'i am')
    .replace(/\b(you|we|they)'re\b/g, '$1 are').replace(/\b(he|she|it)'s\b/g, '$1 is')
    .replace(/\s+/g, ' ').trim();
  return { IT, UNITS, clash, sameHe, norm };
};
