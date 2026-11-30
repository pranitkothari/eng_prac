/* AI client for any OpenAI-compatible chat endpoint (Gemini, Groq, OpenRouter, custom). */
(function () {
  const PRESETS = {
    gemini: { label: 'Google Gemini (free key)', base: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-flash-latest', keyUrl: 'https://aistudio.google.com/apikey', effort: 'low' },
    groq: { label: 'Groq (free key)', base: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-120b', keyUrl: 'https://console.groq.com/keys', effort: 'low' },
    openrouter: { label: 'OpenRouter (free models)', base: 'https://openrouter.ai/api/v1', model: 'openrouter/free', keyUrl: 'https://openrouter.ai/keys', effort: null },
    custom: { label: 'Custom OpenAI-compatible', base: '', model: '', keyUrl: '', effort: null }
  };

  const TIER_DESC = {
    1: 'very simple everyday Hindi, present/past tense, 4-8 words per sentence, common vocabulary',
    2: 'everyday conversational Hindi with natural English loanwords (office, phone, traffic), daily-life situations',
    3: 'conversational Hindi with conditionals, compound tenses, "kaash", "chahe", relative clauses',
    4: 'simple Hindi news-report style (weather, sports, city news, government announcements)',
    5: 'Hindi news and analysis style with economics, politics, society vocabulary',
    6: 'Hindi editorial/opinion style with abstract nouns and argumentation',
    7: 'formal Hindi with common muhavare (idioms) and official/legal register',
    8: 'formal and literary Hindi with idioms, proverbs (lokoktiyan) and Sanskrit-derived vocabulary',
    9: 'literary Hindi prose: descriptive, metaphor-rich, proverbs, tatsam vocabulary',
    10: 'highly literary/philosophical shuddh Hindi, classical proverbs and dohas, dense tatsam vocabulary'
  };
  const TOPICS = ['family','food','travel','work','school','health','cricket','weather','festivals','shopping','technology','money','city life','village life','friendship','movies','politics','environment','science','history','courts','business','sports','emotions','nature','philosophy','literature','railways','farming','media','startups','space','traffic','neighbours','childhood memories','old age','ambition','honesty','festivals','monsoon'];

  function cfg() { return window.Store ? window.Store.get().settings.ai : null; }
  function enabled() { const c = cfg(); return !!(c && c.key && c.base && c.model); }

  const SYSTEM = `You are the engine of a Hindi-to-English translation speed game. You are a strict but fair examiner and a skilled Hindi content writer. Always reply with ONE JSON object only, no markdown, no commentary.

GRADING RUBRIC (accuracy 0-10, one decimal):
- Judge MEANING. Valid paraphrases, synonyms, British/American spelling, contractions, capitalization and punctuation do not lose points.
- Deduct for: changed or wrong meaning (biggest), omitted information, added information not in the Hindi, wrong tense/person/number, idioms translated literally when the meaning is lost, grammar errors that impede meaning (smaller), clumsy but correct English (tiny).
- Minor typos: -0.1 to -0.3 each. Empty or unrelated answer: 0.
- 10 = a professional translator would accept it as is. 7 = meaning intact with small slips. 5 = half the meaning. 2 = only fragments right.

PASSAGE WRITING: natural, grammatical Hindi in Devanagari, real-sounding (not textbook-stiff). Provide an accurate Hinglish romanization and 2 natural English reference translations. Provide 3 key vocabulary hints (the trickiest words/idioms) with English meanings.`;

  function passageSpec(tier, kind, recent) {
    const topic = TOPICS[Math.floor(Math.random() * TOPICS.length)];
    const len = kind === 'p' ? (tier <= 3 ? '3 short sentences' : tier <= 6 ? '3-4 sentences' : '3-5 sentences') : '1 sentence';
    return `Write a NEW Hindi passage. Level ${tier}/10: ${TIER_DESC[tier]}. Length: ${len}. Topic hint: ${topic}. Do not repeat or closely resemble these recent passages: ${JSON.stringify(recent.slice(-8))}.`;
  }

  const SHAPE_NEXT = `"next":{"hindi":"...","roman":"...","refs":["...","..."],"vocab":[{"hi":"...","en":"..."}]}`;
  const SHAPE_GRADE = `"grade":{"accuracy":7.5,"verdict":"one short blunt sentence","mistakes":[{"type":"meaning|omission|addition|tense|grammar|word-choice|idiom|spelling","yours":"exact fragment from the player's answer or —","better":"corrected fragment","note":"why, max 15 words"}],"model":"best English translation","tip":"one concrete tip, max 20 words"}`;

  async function call(messages) {
    const c = cfg();
    const preset = PRESETS[c.provider] || {};
    const body = { model: c.model, messages, temperature: 0.7 };
    if (preset.effort) body.reasoning_effort = preset.effort;
    const doFetch = (b) => fetch(c.base.replace(/\/$/, '') + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + c.key },
      body: JSON.stringify(b)
    });
    let res = await doFetch(body);
    if (res.status === 400 && body.reasoning_effort) { delete body.reasoning_effort; res = await doFetch(body); }
    if (!res.ok) {
      let msg = '';
      try { const j = await res.json(); msg = (j.error && (j.error.message || j.error)) || JSON.stringify(j); } catch (e) { msg = res.statusText; }
      const err = new Error(`${res.status}: ${String(msg).slice(0, 160)}`); err.status = res.status; throw err;
    }
    const data = await res.json();
    const text = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!text) throw new Error('Empty response from model');
    return parseJSON(text);
  }

  function parseJSON(text) {
    let t = text.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b < 0) throw new Error('Model did not return JSON');
    return JSON.parse(t.slice(a, b + 1));
  }

  function cleanPassage(n, tier, kind) {
    if (!n || !n.hindi || !/[ऀ-ॿ]/.test(n.hindi)) throw new Error('Bad passage from model');
    return {
      hindi: String(n.hindi).trim(), roman: n.roman ? String(n.roman) : null,
      refs: Array.isArray(n.refs) && n.refs.length ? n.refs.map(String) : [],
      vocab: Array.isArray(n.vocab) ? n.vocab.slice(0, 3) : [], tier, kind, source: 'ai'
    };
  }
  function cleanGrade(g) {
    if (!g || typeof g.accuracy !== 'number' && isNaN(parseFloat(g.accuracy))) throw new Error('Bad grade from model');
    return {
      accuracy: Math.max(0, Math.min(10, Math.round(parseFloat(g.accuracy) * 10) / 10)),
      verdict: g.verdict || '', mistakes: Array.isArray(g.mistakes) ? g.mistakes.slice(0, 6) : [],
      model: g.model || '', tip: g.tip || '', offline: false
    };
  }

  async function generate(tier, kind, recent) {
    const out = await call([
      { role: 'system', content: SYSTEM },
      { role: 'user', content: `${passageSpec(tier, kind, recent)}\nReply as: {${SHAPE_NEXT}}` }
    ]);
    return cleanPassage(out.next || out, tier, kind);
  }

  // One call: grade previous answer + (optionally) generate next passage.
  async function gradeAndNext(prev, answer, next, recent) {
    let user = `Grade this translation.\nHINDI: ${prev.hindi}\n` +
      (prev.refs && prev.refs.length ? `REFERENCE (one valid option, not the only one): ${prev.refs[0]}\n` : '') +
      `PLAYER'S ENGLISH: ${answer && answer.trim() ? answer : '(empty)'}\n`;
    if (next) user += `\nThen: ${passageSpec(next.tier, next.kind, recent)}\nReply as: {${SHAPE_GRADE},${SHAPE_NEXT}}`;
    else user += `\nReply as: {${SHAPE_GRADE}}`;
    const out = await call([{ role: 'system', content: SYSTEM }, { role: 'user', content: user }]);
    const grade = cleanGrade(out.grade || out);
    let nextP = null;
    if (next) { try { nextP = cleanPassage(out.next, next.tier, next.kind); } catch (e) { nextP = null; } }
    return { grade, next: nextP };
  }

  async function test() {
    const out = await call([{ role: 'system', content: 'Reply with JSON only.' }, { role: 'user', content: 'Translate "नमस्ते दुनिया" to English. Reply as {"en":"..."}' }]);
    return out.en || JSON.stringify(out);
  }

  window.AI = { PRESETS, enabled, generate, gradeAndNext, test };
})();
