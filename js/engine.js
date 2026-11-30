/* Core engine: transliteration, offline grading, scoring formula. */
(function () {
  // ---------- Devanagari -> Roman (Hinglish-style) ----------
  const CONS = {
    'क':'k','ख':'kh','ग':'g','घ':'gh','ङ':'n','च':'ch','छ':'chh','ज':'j','झ':'jh','ञ':'n',
    'ट':'t','ठ':'th','ड':'d','ढ':'dh','ण':'n','त':'t','थ':'th','द':'d','ध':'dh','न':'n',
    'प':'p','फ':'ph','ब':'b','भ':'bh','म':'m','य':'y','र':'r','ल':'l','व':'v','श':'sh',
    'ष':'sh','स':'s','ह':'h','क़':'q','ख़':'kh','ग़':'gh','ज़':'z','फ़':'f','ड़':'r','ढ़':'rh','य़':'y'
  };
  const NUKTA_BASE = {'क':'क़','ख':'ख़','ग':'ग़','ज':'ज़','फ':'फ़','ड':'ड़','ढ':'ढ़','य':'य़'};
  const VOW = {'अ':'a','आ':'aa','इ':'i','ई':'ee','उ':'u','ऊ':'oo','ऋ':'ri','ए':'e','ऐ':'ai','ओ':'o','औ':'au','ऑ':'o'};
  const MATRA = {'ा':'aa','ि':'i','ी':'ee','ु':'u','ू':'oo','ृ':'ri','े':'e','ै':'ai','ो':'o','ौ':'au','ॉ':'o'};
  const VIRAMA = '्', NUKTA = '़';

  function translitWord(w) {
    // Build syllables: {c: consonant roman or '', v: vowel roman, implicit: bool}
    const syl = [];
    const chars = [...w];
    for (let i = 0; i < chars.length; i++) {
      let ch = chars[i];
      if (chars[i + 1] === NUKTA && NUKTA_BASE[ch]) { ch = NUKTA_BASE[ch]; i++; }
      if (CONS[ch] !== undefined) {
        const s = { c: CONS[ch], v: 'a', implicit: true };
        const nx = chars[i + 1];
        if (nx === VIRAMA) { s.v = ''; s.implicit = false; i++; }
        else if (MATRA[nx] !== undefined) { s.v = MATRA[nx]; s.implicit = false; i++; }
        syl.push(s);
      } else if (VOW[ch] !== undefined) {
        syl.push({ c: '', v: VOW[ch], implicit: false });
      } else if (ch === 'ं' || ch === 'ँ') {
        if (syl.length) syl[syl.length - 1].nasal = true;
      } else if (ch === 'ः') {
        if (syl.length) syl[syl.length - 1].v += 'h';
      } else {
        syl.push({ raw: ch });
      }
    }
    const isS = (s) => s && s.raw === undefined;
    // final schwa deletion
    const lastIdx = syl.length - 1;
    if (syl.length > 1 && isS(syl[lastIdx]) && syl[lastIdx].implicit && !syl[lastIdx].nasal) syl[lastIdx].v = '';
    // medial schwa deletion, right to left: V C(a) C V -> drop a
    for (let i = syl.length - 2; i >= 1; i--) {
      const s = syl[i], p = syl[i - 1], n = syl[i + 1];
      if (isS(s) && isS(p) && isS(n) && s.implicit && !s.nasal && s.c &&
          p.v !== '' && n.v !== '' && n.c) s.v = '';
    }
    let out = '';
    for (let i = 0; i < syl.length; i++) {
      const s = syl[i];
      if (!isS(s)) { out += s.raw; continue; }
      out += s.c + s.v;
      if (s.nasal) {
        const n = syl[i + 1];
        out += (n && isS(n) && /^[pbm]/.test(n.c)) ? 'm' : 'n';
      }
    }
    if (out.length > 3 && /aa$/.test(out)) out = out.slice(0, -1);
    return out;
  }

  function translit(text) {
    return text.replace(/[\u0900-\u0963\u0966-\u097F]+/g, translitWord).replace(/।/g, '.');
  }

  // ---------- Offline grader ----------
  const CONTRACTIONS = {
    "won't": 'will not', "can't": 'cannot', "n't": ' not', "'re": ' are', "'s": ' is', "'d": ' would',
    "'ll": ' will', "'ve": ' have', "'m": ' am'
  };
  const SYN = {
    mom:'mother', mum:'mother', mummy:'mother', dad:'father', papa:'father', kid:'child', kids:'children',
    film:'movie', films:'movies', learnt:'learned', neighbour:'neighbor', neighbours:'neighbors',
    rumour:'rumor', rumours:'rumors', colour:'color', organisation:'organization', organisations:'organizations',
    urbanisation:'urbanization', recognised:'recognized', realise:'realize', realising:'realizing', civilisation:'civilization',
    vigour:'vigor', big:'large', huge:'large', large:'large', beat:'defeat', defeated:'defeat', defeats:'defeat',
    begin:'start', began:'start', started:'start', commence:'start', launched:'start',
    reply:'answer', replied:'answer', purchase:'buy', bought:'buy', 'cannot':'can not', fled:'ran', escaped:'ran',
    shop:'store', shops:'stores', ill:'sick', tired:'tired', exhausted:'tired', quickly:'fast', rapidly:'fast',
    pupils:'students', pupil:'student', govt:'government', exam:'examination', exams:'examinations',
    phone:'phone', mobile:'phone', telephone:'phone', cellphone:'phone', results:'result',
    happy:'happy', glad:'happy', delighted:'happy', angry:'angry', upset:'angry', furious:'angry',
    very:'very', really:'very', extremely:'very', lot:'much', lots:'much',
    house:'home', houses:'homes', toward:'towards', amongst:'among', whilst:'while'
  };
  const STOP = new Set('a an the is am are was were be been being to of in on at for with by from and or but it its this that these those there their they he she i we you me my our your his her them us do does did have has had will would shall should can could may might so as than then too also just very not'.split(' '));

  function stem(w) {
    if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
    if (w.length > 4 && w.endsWith('ied')) return w.slice(0, -3) + 'y';
    if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
    if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
    if (w.length > 3 && w.endsWith('es')) return w.slice(0, -2);
    if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
    return w;
  }
  function normalize(s) {
    s = s.toLowerCase().replace(/[’‘`]/g, "'");
    for (const k in CONTRACTIONS) s = s.split(k).join(CONTRACTIONS[k]);
    s = s.replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    return s;
  }
  function tokens(s) {
    return normalize(s).split(' ').filter(Boolean).flatMap(w => (SYN[w] || w).split(' ')).map(stem);
  }
  function charNgrams(s, n) {
    const t = normalize(s).replace(/ /g, '');
    const m = new Map();
    for (let i = 0; i + n <= t.length; i++) { const g = t.slice(i, i + n); m.set(g, (m.get(g) || 0) + 1); }
    return m;
  }
  function overlap(a, b) { let c = 0; for (const [g, k] of a) c += Math.min(k, b.get(g) || 0); return c; }
  function sum(m) { let c = 0; for (const v of m.values()) c += v; return c; }
  function chrF(hyp, ref, beta = 2) {
    let P = 0, R = 0, cnt = 0;
    for (let n = 1; n <= 6; n++) {
      const h = charNgrams(hyp, n), r = charNgrams(ref, n);
      const sh = sum(h), sr = sum(r);
      if (!sh || !sr) continue;
      const o = overlap(h, r); P += o / sh; R += o / sr; cnt++;
    }
    if (!cnt) return 0;
    P /= cnt; R /= cnt;
    if (!P && !R) return 0;
    return (1 + beta * beta) * P * R / (beta * beta * P + R);
  }
  function bag(ts) { const m = new Map(); ts.forEach(t => m.set(t, (m.get(t) || 0) + 1)); return m; }
  function weightedF1(hypT, refT) {
    const w = t => STOP.has(t) ? 0.3 : 1;
    const hb = bag(hypT), rb = bag(refT);
    let match = 0, hw = 0, rw = 0;
    for (const [t, k] of hb) hw += k * w(t);
    for (const [t, k] of rb) { rw += k * w(t); match += Math.min(k, hb.get(t) || 0) * w(t); }
    if (!hw || !rw) return 0;
    const P = match / hw, R = match / rw;
    return P + R ? 2 * P * R / (P + R) : 0;
  }

  function gradeOffline(answer, refs) {
    const ans = (answer || '').trim();
    if (!ans) return { accuracy: 0, verdict: 'No answer.', mistakes: [], model: refs[0], tip: 'Type something — even a partial translation scores.' , offline: true };
    const hT = tokens(ans);
    let best = { raw: -1 };
    for (const ref of refs) {
      const rT = tokens(ref);
      const c = chrF(ans, ref), f = weightedF1(hT, rT);
      const raw = 0.5 * c + 0.5 * f;
      if (raw > best.raw) best = { raw, ref, rT, c, f };
    }
    const accuracy = Math.round(Math.max(0, Math.min(1, (best.raw - 0.15) / 0.7)) * 100) / 10;
    // diagnostics
    const hSet = new Set(hT);
    const rSet = new Set(best.rT);
    const origWords = normalize(best.ref).split(' ');
    const missing = [...new Set(origWords.filter(w => !STOP.has(w) && !hSet.has(stem(SYN[w] || w)) && w.length > 2))].slice(0, 6);
    const extra = [...new Set(normalize(ans).split(' ').filter(w => !STOP.has(w) && !rSet.has(stem(SYN[w] || w)) && w.length > 2))].slice(0, 6);
    const mistakes = [];
    if (missing.length) mistakes.push({ type: 'omission', yours: '—', better: missing.join(', '), note: 'Key words from the reference you did not cover.' });
    if (extra.length) mistakes.push({ type: 'addition', yours: extra.join(', '), better: '—', note: 'Words not in any reference (may still be valid synonyms).' });
    const verdict = accuracy >= 9 ? 'Spot on.' : accuracy >= 7 ? 'Good — meaning mostly intact.' : accuracy >= 5 ? 'Partially right; key pieces missing.' : accuracy >= 3 ? 'Meaning largely lost.' : 'Way off.';
    return { accuracy, verdict, mistakes, model: best.ref, tip: 'Offline grading is word-matching only — add a free AI key in Settings for real feedback.', offline: true };
  }

  // ---------- Scoring ----------
  const wordCount = (hi) => hi.split(/\s+/).filter(Boolean).length;
  function targetSeconds(hindi, tier) {
    const perWord = Math.max(0.55, 1.2 - (tier - 1) * 0.07); // tightens with tier
    return 3 + perWord * wordCount(hindi) + (tier >= 7 ? 2 : 0);
  }
  function speedScore(seconds, target) {
    if (seconds <= target) return 10;
    const cap = target * 2.5;
    if (seconds >= cap) return 0;
    return Math.round((10 * (cap - seconds) / (cap - target)) * 10) / 10;
  }
  function finalScore(A, S, hints) {
    const raw = 0.7 * A + 0.3 * S * (A / 10) - 0.5 * (hints || 0);
    return Math.max(0, Math.round(raw * 10) / 10);
  }

  // key-word hints derived from a reference (offline)
  function offlineHints(refs) {
    const words = normalize(refs[0]).split(' ').filter(w => !STOP.has(w) && w.length > 3);
    return [...new Set(words)].sort((a, b) => b.length - a.length).slice(0, 3).map(w => ({ hi: '', en: w }));
  }

  window.Engine = { translit, gradeOffline, targetSeconds, speedScore, finalScore, wordCount, offlineHints, normalize };
})();
