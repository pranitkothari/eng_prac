/* Anuvaad Blitz — game state, gamification and UI. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r1 = (v) => Math.round(v * 10) / 10;
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dayDiff = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);

  // ======================= CONSTANTS =======================
  const TIERS = { 1: 'Beginner', 2: 'Everyday', 3: 'Conversational', 4: 'Reporter', 5: 'Correspondent', 6: 'Editor', 7: 'Idiom Hunter', 8: 'Wordsmith', 9: 'Litterateur', 10: 'Pandit' };
  const TITLES = [[1, 'Naya Khiladi', 'Rookie'], [3, 'Shagird', 'Apprentice'], [5, 'Anuvaadak', 'Translator'], [8, 'Tez Kalam', 'Swift Pen'], [12, 'Shabd Shilpi', 'Word Sculptor'], [16, 'Bhasha Ratna', 'Language Jewel'], [20, 'Maha Pandit', 'Grand Scholar'], [30, 'Amar Anuvaadak', 'Legend']];
  const MODES = {
    classic: { name: 'Classic', icon: '🎯', desc: '10 rounds, adaptive difficulty. Round 10 is a 🔥 Boss paragraph.' },
    survival: { name: 'Survival', icon: '❤️', desc: '3 lives. Score under 6 = lose a life. Gets harder every 5 rounds.' },
    sprint: { name: 'Sprint', icon: '⚡', desc: '3-minute clock. Rack up as many points as you can.' },
    daily: { name: 'Daily Challenge', icon: '📅', desc: 'Same 5 passages for everyone today. Double XP. Shareable.' },
    review: { name: 'Mistake Review', icon: '🔁', desc: 'Retry passages you botched. Score 7+ to clear them.' }
  };
  const THEMES = { dark: { name: 'Midnight', price: 0 }, light: { name: 'Daylight', price: 150 }, saffron: { name: 'Saffron', price: 150 }, neon: { name: 'Neon Bazaar', price: 250 }, ocean: { name: 'Ocean', price: 250 } };
  const SPRINT_SECONDS = 180;
  const QUEST_POOL = [
    { id: 'rounds5', text: 'Play 5 rounds', goal: 5, key: 'rounds' },
    { id: 'rounds10', text: 'Play 10 rounds', goal: 10, key: 'rounds' },
    { id: 'nine', text: 'Score 9+ on a round', goal: 1, key: 'nines' },
    { id: 'para2', text: 'Finish 2 paragraphs', goal: 2, key: 'paras' },
    { id: 'fast3', text: 'Beat the target time 3 times', goal: 3, key: 'fast' },
    { id: 'combo3', text: 'Reach a 3x combo streak', goal: 3, key: 'combo' },
    { id: 'nohint5', text: 'Score 7+ five times without hints', goal: 5, key: 'clean' },
    { id: 'tier', text: 'Score 8+ at your tier or above', goal: 1, key: 'atTier' }
  ];

  const ACH = [
    ['first', '👣', 'First Steps', 'Complete your first round'],
    ['perfect', '💯', 'Flawless', 'Score 10/10 on a round'],
    ['nine5', '🎖️', 'Sharpshooter', 'Score 9+ five times'],
    ['combo5', '🔗', 'Combo x5', 'Hit a 5-round combo'],
    ['combo10', '⛓️', 'Unbreakable', 'Hit a 10-round combo'],
    ['streak3', '🔥', 'On Fire', '3-day streak'],
    ['streak7', '🌋', 'Week Warrior', '7-day streak'],
    ['streak30', '☄️', 'Unstoppable', '30-day streak'],
    ['rounds50', '📚', 'Dedicated', 'Play 50 rounds'],
    ['rounds250', '🏛️', 'Scholar', 'Play 250 rounds'],
    ['para10', '📜', 'Paragraph Pro', 'Finish 10 paragraphs'],
    ['speed', '🚀', 'Speed Demon', 'Full speed marks + 8 accuracy on a paragraph'],
    ['tier5', '📰', 'Correspondent', 'Reach tier 5'],
    ['tier8', '✒️', 'Wordsmith', 'Reach tier 8'],
    ['tier10', '🕉️', 'Pandit', 'Reach tier 10'],
    ['idiom', '🎭', 'Idiom Master', 'Score 9+ on five tier 7+ passages'],
    ['boss', '👹', 'Boss Slayer', 'Score 8+ on a Boss round'],
    ['classic80', '🎯', 'Classic Ace', 'Score 80+ in a Classic game'],
    ['survive10', '🛡️', 'Survivor', 'Survive 10 rounds in Survival'],
    ['sprint50', '⚡', 'Lightning', 'Score 50+ points in Sprint'],
    ['daily1', '📅', 'Daily Ritual', 'Complete a Daily Challenge'],
    ['daily7', '🗓️', 'Habit Formed', 'Complete 7 Daily Challenges'],
    ['review10', '🔁', 'Learner', 'Clear 10 passages from Mistake Review'],
    ['voice', '🎤', 'Interpreter', 'Complete a round by voice'],
    ['owl', '🦉', 'Night Owl', 'Play between midnight and 4 AM'],
    ['bird', '🐦', 'Early Bird', 'Play between 5 and 7 AM'],
    ['lvl10', '⭐', 'Rising Star', 'Reach level 10'],
    ['lvl25', '🌟', 'Superstar', 'Reach level 25'],
    ['rich', '💰', 'Saver', 'Hold 500 coins'],
    ['shopper', '🛍️', 'Shopper', 'Buy something in the shop']
  ];

  // ======================= STORE =======================
  const KEY = 'anuvaad-blitz-v1';
  const DEFAULT = () => ({
    xp: 0, coins: 0, rating: 1.0, tier: 1,
    streak: { count: 0, best: 0, lastDay: null, freezes: 0 },
    daily: { date: null, xp: 0 },
    quests: { date: null, list: [] },
    dailyChallenge: { date: null, done: false, scores: [] }, dailyDone: 0,
    stats: { rounds: 0, sumScore: 0, sumAcc: 0, sumSpeed: 0, nines: 0, paras: 0, idioms: 0, voice: 0, reviewCleared: 0, bestCombo: 0, sessions: 0, mistakeTypes: {}, history: [] },
    best: {}, boards: { classic: [], survival: [], sprint: [], daily: [] },
    achievements: {}, review: [], seen: [], recentAI: [],
    owned: ['dark'], theme: 'dark', boost: 0,
    settings: { ai: { provider: 'gemini', base: AI.PRESETS.gemini.base, model: AI.PRESETS.gemini.model, key: '' }, roman: false, sound: true, vibrate: true, voice: false, goal: 150 }
  });
  function deepMerge(base, over) {
    if (over == null) return base;
    if (typeof over !== 'object' || Array.isArray(over)) return over;
    const out = Array.isArray(base) ? [] : { ...base };
    for (const k in over) out[k] = (base && typeof base[k] === 'object' && !Array.isArray(base[k]) && base[k] !== null) ? deepMerge(base[k], over[k]) : over[k];
    return out;
  }
  let S;
  try { S = deepMerge(DEFAULT(), JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { S = DEFAULT(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  window.Store = { get: () => S, save };

  // ======================= DERIVED =======================
  const levelFromXp = (xp) => { let L = 1; while (xp >= 50 * L * (L + 1)) L++; return L; };
  const xpForLevel = (L) => 50 * (L - 1) * L; // xp at which level L starts
  const title = (L) => { let t = TITLES[0]; for (const x of TITLES) if (L >= x[0]) t = x; return t; };
  const tierOf = () => clamp(S.tier || Math.floor(S.rating), 1, 10);
  function liveStreak() {
    const t = dayKey();
    if (!S.streak.lastDay) return 0;
    const d = dayDiff(S.streak.lastDay, t);
    if (d <= 1) return S.streak.count;
    return (d - 1) <= S.streak.freezes ? S.streak.count : 0;
  }
  function ensureDaily() {
    const t = dayKey();
    if (S.daily.date !== t) S.daily = { date: t, xp: 0 };
    if (S.quests.date !== t) {
      const rng = seeded(hash(t + 'q'));
      const pool = [...QUEST_POOL].sort(() => rng() - 0.5).slice(0, 3);
      S.quests = { date: t, list: pool.map(q => ({ ...q, prog: 0, done: false })) };
    }
  }
  function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function seeded(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ======================= AUDIO / FX =======================
  let actx;
  function tone(freqs, dur = 0.12, type = 'sine', gap = 0.09, vol = 0.12) {
    if (!S.settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      freqs.forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type; o.frequency.value = f;
        const t0 = actx.currentTime + i * gap;
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
      });
    } catch (e) {}
  }
  const sfx = {
    click: () => tone([660], 0.05, 'triangle', 0, 0.05),
    great: () => tone([523, 659, 784, 1047], 0.18, 'triangle'),
    good: () => tone([523, 659, 784], 0.15, 'triangle'),
    meh: () => tone([440, 440], 0.12, 'sine'),
    bad: () => tone([196, 147], 0.22, 'sawtooth', 0.14, 0.06),
    level: () => tone([523, 659, 784, 1047, 784, 1047, 1319], 0.2, 'square', 0.1, 0.06),
    ach: () => tone([880, 1175, 1568], 0.16, 'triangle', 0.08),
    heart: () => tone([300, 200, 120], 0.2, 'square', 0.12, 0.06),
    tick: () => tone([1200], 0.03, 'square', 0, 0.03)
  };
  const buzz = (p) => { if (S.settings.vibrate && navigator.vibrate) navigator.vibrate(p); };

  const cv = $('#confetti'), cx = cv.getContext('2d');
  let parts = [], raf = null;
  function confetti(n = 120) {
    cv.width = innerWidth; cv.height = innerHeight;
    const cols = ['#ff9933', '#ffffff', '#138808', '#ffd166', '#06d6a0', '#ef476f', '#118ab2'];
    for (let i = 0; i < n; i++) parts.push({ x: innerWidth / 2 + (Math.random() - 0.5) * 200, y: innerHeight * 0.35, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4, s: 4 + Math.random() * 6, c: cols[i % cols.length], r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, life: 120 + Math.random() * 60 });
    if (!raf) loop();
  }
  function loop() {
    cx.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter(p => p.life-- > 0 && p.y < cv.height + 20);
    for (const p of parts) { p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); cx.restore(); }
    raf = parts.length ? requestAnimationFrame(loop) : (cx.clearRect(0, 0, cv.width, cv.height), null);
  }

  function toast(html, kind = '', ms = 3200) {
    const el = document.createElement('div');
    el.className = 'toast ' + kind; el.innerHTML = html;
    const box = $('#toasts'); box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => el.classList.add('out'), ms);
    setTimeout(() => el.remove(), ms + 400);
  }
  function modal(html, onMount) {
    const m = $('#modal');
    m.innerHTML = `<div class="modal-card">${html}</div>`;
    m.classList.remove('hidden');
    m.onclick = (e) => { if (e.target === m || e.target.closest('[data-close]')) closeModal(); };
    onMount && onMount(m);
  }
  const closeModal = () => { $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; };

  // ======================= HUD =======================
  function applyTheme() { document.documentElement.dataset.theme = S.theme; }
  function renderHud() {
    const L = levelFromXp(S.xp), a = xpForLevel(L), b = xpForLevel(L + 1);
    $('#hud-streak b').textContent = liveStreak();
    $('#hud-coins b').textContent = S.coins;
    $('#hud-level .lvl-badge').textContent = L;
    $('#hud-level .xpbar i').style.width = (100 * (S.xp - a) / (b - a)) + '%';
    $('#hud-level').title = `Level ${L} — ${S.xp - a}/${b - a} XP`;
  }

  // ======================= ROUTER =======================
  let current = 'home';
  function go(name, arg) {
    if (session && session.active && name !== 'game' && name !== 'results') {
      if (!confirm('Quit this game? Progress for this session is lost.')) return;
      endTimers(); session = null;
    }
    current = name; closeModal();
    $$('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.go === name));
    document.body.dataset.screen = name;
    const fn = { home: Home, game: Game, results: Results, stats: Stats, awards: Awards, shop: Shop, settings: Settings, profile: Stats }[name] || Home;
    $('#screen').innerHTML = '';
    fn(arg);
    renderHud();
    window.scrollTo(0, 0);
  }
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]');
    if (g) { sfx.click(); go(g.dataset.go); }
  });

  // ======================= HOME =======================
  function Home() {
    ensureDaily(); save();
    const L = levelFromXp(S.xp), t = title(L), tier = tierOf();
    const goalPct = clamp(S.daily.xp / S.settings.goal, 0, 1);
    const dc = S.dailyChallenge.date === dayKey() && S.dailyChallenge.done;
    const streak = liveStreak();
    const atRisk = S.streak.lastDay && S.streak.lastDay !== dayKey() && streak > 0;
    const ai = AI.enabled();
    $('#screen').innerHTML = `
      <section class="hero card">
        <div class="ring" style="--p:${goalPct}"><div><b>${S.daily.xp}</b><small>/ ${S.settings.goal} XP</small></div></div>
        <div class="hero-info">
          <div class="muted small">Level ${L} · ${esc(t[1])} <span class="muted">(${esc(t[2])})</span></div>
          <div class="tier-line">Tier <b>${tier}</b> — ${TIERS[tier]} <span class="rating-bar"><i style="width:${clamp(S.rating - tier, 0, 1) * 100}%"></i></span></div>
          <div class="small">${goalPct >= 1 ? '✅ Daily goal smashed.' : 'Daily goal: ' + Math.round(goalPct * 100) + '%'}
            ${atRisk ? ' · <span class="warn">🔥 Streak at risk — play today!</span>' : ''}
            ${S.boost > 0 ? ` · <span class="good">⚗️ 2× XP for ${S.boost} round${S.boost > 1 ? 's' : ''}</span>` : ''}</div>
          <div class="chip ${ai ? 'on' : 'off'}" data-go="settings">${ai ? '🤖 AI grading: ' + esc(AI.PRESETS[S.settings.ai.provider]?.label || 'custom') : '📴 Offline grading — tap to add a free AI key'}</div>
        </div>
      </section>
      <section class="modes">
        ${Object.entries(MODES).map(([k, m]) => {
          let extra = '', dis = false;
          if (k === 'daily') extra = dc ? `<span class="tag good">Done · ${r1(S.dailyChallenge.scores.reduce((a, b) => a + b, 0))}/50</span>` : '<span class="tag hot">2× XP</span>';
          if (k === 'review') { extra = `<span class="tag">${S.review.length} saved</span>`; dis = !S.review.length; }
          if (S.best[k] != null && k !== 'review') extra += ` <span class="tag">Best ${S.best[k]}</span>`;
          return `<button class="mode card ${dis ? 'disabled' : ''}" data-mode="${k}" ${dis ? 'disabled' : ''}>
            <span class="mode-icon">${m.icon}</span><span class="mode-body"><b>${m.name}</b><small>${m.desc}</small><span>${extra}</span></span></button>`;
        }).join('')}
      </section>
      <section class="card">
        <h3>Daily quests <small class="muted">+20 🪙 each</small></h3>
        ${S.quests.list.map(q => `<div class="quest ${q.done ? 'done' : ''}"><span>${q.done ? '✅' : '⬜'} ${esc(q.text)}</span><span class="qbar"><i style="width:${100 * Math.min(q.prog, q.goal) / q.goal}%"></i></span><small>${Math.min(q.prog, q.goal)}/${q.goal}</small></div>`).join('')}
      </section>
      <section class="card opts">
        <label>Difficulty
          <select id="tierSel"><option value="auto">Adaptive (tier ${tier})</option>${Array.from({ length: 10 }, (_, i) => i + 1).map(i => `<option value="${i}" ${i > Math.max(tier + 1, 2) ? 'disabled' : ''}>Tier ${i} — ${TIERS[i]}${i > Math.max(tier + 1, 2) ? ' 🔒' : ''}</option>`).join('')}</select>
        </label>
        <label class="toggle"><input type="checkbox" id="voiceTog" ${S.settings.voice ? 'checked' : ''}> 🎤 Voice answers</label>
      </section>`;
    $$('.mode').forEach(b => b.onclick = () => { sfx.click(); const tsel = $('#tierSel').value; startSession(b.dataset.mode, tsel === 'auto' ? null : +tsel); });
    $('#voiceTog').onchange = (e) => {
      if (e.target.checked && !SR) { toast('Voice input needs Chrome, Edge or Android. Not supported in this browser.', 'bad'); e.target.checked = false; return; }
      S.settings.voice = e.target.checked; save();
    };
  }

  // ======================= SESSION =======================
  let session = null;
  let timerInt = null, sprintInt = null;
  function endTimers() { clearInterval(timerInt); clearInterval(sprintInt); timerInt = sprintInt = null; stopVoice(); }

  function dailyQueue() {
    const rng = seeded(hash('daily-' + dayKey()));
    return [2, 3, 5, 6, 8].map((t, i) => {
      const pool = BANK.filter(b => b[0] === t && b[1] === (i >= 3 ? 'p' : 's'));
      const b = pool[Math.floor(rng() * pool.length)];
      return bankToPassage(b);
    });
  }
  function bankToPassage(b) {
    return { hindi: b[2], roman: null, refs: b[3], vocab: Engine.offlineHints(b[3]), tier: b[0], kind: b[1], source: 'bank' };
  }
  function pickBank(tier, kind) {
    let pool = BANK.map((b, i) => [b, i]).filter(([b]) => b[0] === tier && b[1] === kind);
    if (!pool.length) pool = BANK.map((b, i) => [b, i]).filter(([b]) => b[0] === tier);
    const fresh = pool.filter(([, i]) => !S.seen.includes(i));
    const use = fresh.length ? fresh : pool;
    const [b, i] = use[Math.floor(Math.random() * use.length)];
    S.seen.push(i); if (S.seen.length > 110) S.seen = S.seen.slice(-110);
    return bankToPassage(b);
  }

  function startSession(mode, fixedTier) {
    ensureDaily();
    session = {
      mode, fixedTier, active: true, rounds: [], combo: 0, hearts: 3, offline: !AI.enabled(),
      voice: !!S.settings.voice && !!SR, queue: null, prefetch: null, startTier: tierOf(),
      sprintLeft: SPRINT_SECONDS, hintsUsed: 0, boostAtStart: S.boost > 0,
      replayDaily: mode === 'daily' && S.dailyChallenge.date === dayKey() && S.dailyChallenge.done
    };
    if (mode === 'daily') session.queue = dailyQueue();
    if (mode === 'review') session.queue = [...S.review].slice(0, 10);
    S.stats.sessions++; save();
    go('game');
  }
  const totalRounds = () => session.mode === 'classic' ? 10 : session.queue ? session.queue.length : Infinity;
  function sessionTier() {
    if (session.fixedTier) return session.fixedTier;
    if (session.mode === 'survival') return clamp(session.startTier + Math.floor(session.rounds.length / 5), 1, 10);
    return tierOf();
  }
  function chooseKind() {
    const n = session.rounds.length;
    if (session.mode === 'classic' && n === 9) return 'p'; // boss
    const last = session.rounds.slice(-2).map(r => r.score);
    const avg = last.length ? last.reduce((a, b) => a + b, 0) / last.length : 0;
    const p = (n >= 2 && avg >= 7) ? 0.6 : n >= 1 ? 0.2 : 0;
    return Math.random() < p ? 'p' : 's';
  }
  function nextSpec() {
    if (session.queue) return null;
    const n = session.rounds.length + 1; // rounds after the one being graded
    if (session.mode === 'classic' && n >= 10) return null;
    return { tier: sessionTier(), kind: chooseKindFor(n) };
  }
  function chooseKindFor(n) {
    if (session.mode === 'classic' && n === 9) return 'p';
    return chooseKind();
  }

  async function getPassage() {
    const idx = session.rounds.length;
    if (session.queue) return session.queue[idx];
    if (session.prefetch) { const p = session.prefetch; session.prefetch = null; return p; }
    const tier = sessionTier(), kind = chooseKindFor(idx);
    if (!session.offline) {
      try {
        const p = await AI.generate(tier, kind, S.recentAI);
        if (!p.refs.length) throw new Error('No reference');
        return p;
      } catch (e) { aiFailed(e); }
    }
    return pickBank(tier, kind);
  }
  function aiFailed(e) {
    session.offline = true;
    const msg = e && e.status === 429 ? 'AI rate limit hit (free quota)' : e && (e.status === 401 || e.status === 403) ? 'AI key rejected' : 'AI unavailable';
    toast(`⚠️ ${msg} — switched to offline mode.<br><small>${esc(e && e.message || '')}</small>`, 'bad', 5000);
  }

  // ======================= GAME SCREEN =======================
  let cur = null; // current round state
  async function Game() {
    if (!session) return go('home');
    const n = session.rounds.length, tot = totalRounds();
    if (n >= tot || (session.mode === 'survival' && session.hearts <= 0) || (session.mode === 'sprint' && session.sprintLeft <= 0)) return finishSession();
    const boss = session.mode === 'classic' && n === 9;
    $('#screen').innerHTML = `
      <section class="game">
        <div class="gbar">
          <span class="pill">${MODES[session.mode].icon} ${MODES[session.mode].name}</span>
          <span class="pill">${tot === Infinity ? 'Round ' + (n + 1) : 'Round ' + (n + 1) + '/' + tot}</span>
          ${session.mode === 'survival' ? `<span class="pill hearts">${'❤️'.repeat(session.hearts)}${'🖤'.repeat(3 - session.hearts)}</span>` : ''}
          ${session.mode === 'sprint' ? `<span class="pill sprint" id="sprintClock">⏱ ${fmt(session.sprintLeft)}</span>` : ''}
          <span class="pill combo ${session.combo >= 2 ? 'hot' : ''}" id="comboPill">🔗 ${session.combo} · ×${comboMult(session.combo).toFixed(2)}</span>
          <button class="pill quit" id="quitBtn">✕</button>
        </div>
        <div class="card passage loading" id="passage"><div class="spinner"></div><div class="muted">Preparing passage…</div></div>
      </section>`;
    $('#quitBtn').onclick = () => go('home');
    const p = await getPassage();
    if (!session || current !== 'game') return;
    cur = { p, hints: 0, start: 0, elapsed: 0, boss, submitted: false };
    if (p.source === 'ai') { S.recentAI.push(p.hindi.slice(0, 60)); S.recentAI = S.recentAI.slice(-12); }
    const target = Engine.targetSeconds(p.hindi, p.tier);
    cur.target = target;
    const roman = p.roman || Engine.translit(p.hindi);
    $('#passage').outerHTML = `
      <div class="card passage ${boss ? 'boss' : ''}" id="passage">
        <div class="pmeta">
          <span class="tag">Tier ${p.tier} · ${TIERS[p.tier]}</span>
          <span class="tag">${p.kind === 'p' ? '📜 Paragraph' : '✏️ Sentence'}</span>
          ${boss ? '<span class="tag hot">🔥 BOSS ×1.5</span>' : ''}
          ${p.source === 'ai' ? '<span class="tag">🤖 AI</span>' : ''}
          <button class="tag btn" id="romanBtn" title="Show romanization">Aa ${S.settings.roman ? 'on' : 'off'}</button>
        </div>
        <div class="hindi" lang="hi">${esc(p.hindi)}</div>
        <div class="roman ${S.settings.roman ? '' : 'hidden'}" id="romanTxt">${esc(roman)}</div>
        <div class="hints" id="hints"></div>
      </div>
      <div class="timer card">
        <div class="trow"><span id="tval">0.0s</span><span class="muted small">target ${target.toFixed(0)}s</span></div>
        <div class="tbar"><i id="tfill"></i><span class="tmark" style="left:${100 / 2.5}%"></span></div>
      </div>
      <div class="answer card">
        <textarea id="ans" rows="${p.kind === 'p' ? 5 : 3}" placeholder="Type the English translation… (Enter to submit, Shift+Enter for new line)" autocomplete="off" autocapitalize="sentences" spellcheck="false"></textarea>
        <div class="arow">
          <button class="btn ghost" id="hintBtn">💡 Hint <small>(−0.5)</small></button>
          ${session.voice ? '<button class="btn ghost" id="micBtn">🎤 Speak</button>' : ''}
          <button class="btn ghost" id="skipBtn">Skip</button>
          <button class="btn primary" id="submitBtn">Submit ⏎</button>
        </div>
      </div>
      <div id="feedback"></div>`;
    $('#romanBtn').onclick = () => { S.settings.roman = !S.settings.roman; save(); $('#romanTxt').classList.toggle('hidden', !S.settings.roman); $('#romanBtn').textContent = 'Aa ' + (S.settings.roman ? 'on' : 'off'); };
    $('#hintBtn').onclick = useHint;
    $('#skipBtn').onclick = () => submit(true);
    $('#submitBtn').onclick = () => submit(false);
    const ta = $('#ans');
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(false); } });
    if (session.voice) $('#micBtn').onclick = toggleVoice;
    ta.focus();
    // timers
    cur.start = performance.now();
    let warned = false;
    timerInt = setInterval(() => {
      if (!cur || cur.submitted) return;
      const el = (performance.now() - cur.start) / 1000;
      $('#tval').textContent = el.toFixed(1) + 's';
      const pct = clamp(el / (target * 2.5), 0, 1);
      const f = $('#tfill'); f.style.width = pct * 100 + '%';
      f.className = el <= target ? 'ok' : el <= target * 1.75 ? 'mid' : 'late';
      if (!warned && el > target) { warned = true; sfx.tick(); }
    }, 100);
    if (session.mode === 'sprint') {
      sprintInt = setInterval(() => {
        if (!cur || cur.submitted) return;
        session.sprintLeft = Math.max(0, session.sprintLeft - 1);
        const c = $('#sprintClock'); if (c) { c.textContent = '⏱ ' + fmt(session.sprintLeft); c.classList.toggle('late', session.sprintLeft <= 15); }
        if (session.sprintLeft <= 10 && session.sprintLeft > 0) sfx.tick();
        if (session.sprintLeft <= 0) submit(false, true);
      }, 1000);
    }
  }
  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const comboMult = (c) => 1 + 0.25 * Math.min(c, 8);

  function useHint() {
    if (!cur || cur.submitted) return;
    const v = cur.p.vocab || [];
    if (cur.hints >= Math.min(3, v.length)) { toast('No more hints for this one.'); return; }
    const h = v[cur.hints++];
    $('#hints').insertAdjacentHTML('beforeend', `<span class="hint">${h.hi ? esc(h.hi) + ' → ' : 'key word: '}<b>${esc(h.en)}</b></span>`);
    sfx.click();
  }

  // ======================= VOICE =======================
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  function toggleVoice() {
    if (rec) { stopVoice(); return; }
    rec = new SR(); rec.lang = 'en-IN'; rec.interimResults = true; rec.continuous = true;
    const base = $('#ans').value ? $('#ans').value + ' ' : '';
    rec.onresult = (e) => { let t = ''; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; $('#ans').value = base + t; cur.usedVoice = true; };
    rec.onerror = (e) => { toast('Mic error: ' + e.error, 'bad'); stopVoice(); };
    rec.onend = () => { rec = null; const m = $('#micBtn'); if (m) { m.classList.remove('rec'); m.textContent = '🎤 Speak'; } };
    rec.start();
    const m = $('#micBtn'); m.classList.add('rec'); m.textContent = '⏹ Stop';
  }
  function stopVoice() { if (rec) { try { rec.stop(); } catch (e) {} rec = null; } }

  // ======================= SUBMIT & SCORE =======================
  async function submit(skip, timeUp) {
    if (!cur || cur.submitted) return;
    cur.submitted = true; stopVoice();
    const elapsed = (performance.now() - cur.start) / 1000;
    const answer = skip ? '' : $('#ans').value.trim();
    if (!answer && !skip && !timeUp) { cur.submitted = false; toast('Type a translation or hit Skip.'); return; }
    $$('.answer button, .answer textarea').forEach(b => b.disabled = true);
    $('#feedback').innerHTML = `<div class="card center"><div class="spinner"></div><div class="muted">${session.offline ? 'Scoring…' : 'AI is grading…'}</div></div>`;
    const p = cur.p;
    let grade;
    const spec = (!session.offline && !session.queue) ? nextSpec() : null;
    if (!answer) grade = { accuracy: 0, verdict: skip ? 'Skipped.' : 'Time up, no answer.', mistakes: [], model: p.refs[0], tip: '', offline: session.offline };
    else if (!session.offline) {
      try {
        const out = await AI.gradeAndNext(p, answer, spec, S.recentAI);
        grade = out.grade;
        if (out.next && out.next.refs.length) session.prefetch = out.next;
      } catch (e) { aiFailed(e); }
    }
    if (!grade) grade = Engine.gradeOffline(answer, p.refs);
    if (!session) return;
    const A = grade.accuracy;
    const Sp = answer ? Engine.speedScore(elapsed, cur.target) : 0;
    const score = Engine.finalScore(A, Sp, cur.hints);
    applyRound({ p, answer, elapsed, A, Sp, score, grade, hints: cur.hints, boss: cur.boss, voice: !!cur.usedVoice });
  }

  function applyRound(r) {
    ensureDaily();
    const prevLevel = levelFromXp(S.xp), prevTier = tierOf();
    // combo
    if (r.score >= 7) session.combo++; else session.combo = 0;
    S.stats.bestCombo = Math.max(S.stats.bestCombo, session.combo);
    const mult = comboMult(Math.max(0, session.combo - 1));
    let xp = Math.round(r.score * 10 * mult * (r.boss ? 1.5 : 1) * (r.voice ? 1.1 : 1)) + (r.score >= 9.5 ? 25 : 0);
    if (session.mode === 'daily' && !session.replayDaily) xp *= 2;
    if (S.boost > 0) { xp *= 2; S.boost--; }
    const coins = Math.floor(r.score) + (r.score >= 9.5 ? 5 : 0);
    r.xp = xp; r.coins = coins; r.combo = session.combo; r.mult = mult;
    S.xp += xp; S.coins += coins; S.daily.xp += xp;
    // rating (difficulty)
    if (session.mode !== 'review' && session.mode !== 'daily') {
      const t = r.p.tier, base = Math.floor(S.rating);
      let d = 0.18 * (r.score - 6.5);
      if (d > 0 && t < base) d *= 0.25; // easy wins count less
      if (d < 0 && t > base) d *= 0.5;  // punished less when playing above level
      S.rating = clamp(S.rating + d, 1, 10.99);
      S.tier = tierOf();
      while (S.tier < 10 && S.rating >= S.tier + 1) S.tier++;
      while (S.tier > 1 && S.rating < S.tier - 0.35) S.tier--;
    }
    // stats
    const st = S.stats;
    st.rounds++; st.sumScore += r.score; st.sumAcc += r.A; st.sumSpeed += r.Sp;
    if (r.score >= 9) st.nines++;
    if (r.p.kind === 'p' && r.answer) st.paras++;
    if (r.p.tier >= 7 && r.score >= 9) st.idioms++;
    if (r.voice) st.voice++;
    (r.grade.mistakes || []).forEach(m => { const k = (m.type || 'other').split('|')[0]; st.mistakeTypes[k] = (st.mistakeTypes[k] || 0) + 1; });
    st.history.push({ d: Date.now(), s: r.score, a: r.A, v: r.Sp, t: r.p.tier }); if (st.history.length > 200) st.history = st.history.slice(-200);
    // streak
    const t = dayKey();
    if (S.streak.lastDay !== t) {
      const gap = S.streak.lastDay ? dayDiff(S.streak.lastDay, t) : 1;
      if (gap === 1) S.streak.count++;
      else if (gap - 1 <= S.streak.freezes) { S.streak.freezes -= (gap - 1); S.streak.count++; if (gap > 1) toast(`🧊 Streak freeze used (${gap - 1})`); }
      else S.streak.count = 1;
      S.streak.lastDay = t; S.streak.best = Math.max(S.streak.best, S.streak.count);
    }
    // review deck
    if (session.mode === 'review') {
      if (r.score >= 7) { S.review = S.review.filter(x => x.hindi !== r.p.hindi); st.reviewCleared++; }
    } else if (r.score < 6 && !S.review.some(x => x.hindi === r.p.hindi)) {
      S.review.unshift({ hindi: r.p.hindi, roman: r.p.roman, refs: [r.grade.model || r.p.refs[0], ...r.p.refs].filter(Boolean).slice(0, 3), vocab: r.p.vocab, tier: r.p.tier, kind: r.p.kind, source: 'review' });
      S.review = S.review.slice(0, 60);
    }
    // survival
    let lostHeart = false;
    if (session.mode === 'survival') {
      if (r.score < 6) { session.hearts--; lostHeart = true; }
      else if (r.score >= 9.5 && session.hearts < 3) { session.hearts++; toast('❤️ Perfect round — life restored!', 'good'); }
    }
    // quests
    const qctx = { rounds: 1, nines: r.score >= 9 ? 1 : 0, paras: r.p.kind === 'p' && r.answer ? 1 : 0, fast: r.answer && r.elapsed <= cur.target ? 1 : 0, clean: r.score >= 7 && !r.hints ? 1 : 0, atTier: r.score >= 8 && r.p.tier >= prevTier ? 1 : 0 };
    S.quests.list.forEach(q => {
      if (q.done) return;
      if (q.key === 'combo') q.prog = Math.max(q.prog, session.combo); else q.prog += qctx[q.key] || 0;
      if (q.prog >= q.goal) { q.done = true; S.coins += 20; toast(`📋 Quest done: ${esc(q.text)} <b>+20 🪙</b>`, 'good'); }
    });
    session.rounds.push(r);
    // achievements
    checkAch({ round: r });
    save();
    // fx
    const L = levelFromXp(S.xp);
    if (r.score >= 9) { sfx.great(); confetti(r.score >= 9.5 ? 160 : 80); buzz([30, 40, 30]); }
    else if (r.score >= 7) { sfx.good(); buzz(20); }
    else if (r.score >= 5) sfx.meh();
    else { sfx.bad(); buzz([80, 50, 80]); }
    if (lostHeart) setTimeout(sfx.heart, 300);
    renderFeedback(r, lostHeart);
    renderHud();
    if (L > prevLevel) setTimeout(() => levelUp(L), 600);
    const nt = tierOf();
    if (nt > prevTier) setTimeout(() => toast(`📈 Promoted to <b>Tier ${nt} — ${TIERS[nt]}</b>`, 'good', 4500), 900);
    else if (nt < prevTier) setTimeout(() => toast(`📉 Dropped to Tier ${nt} — ${TIERS[nt]}`, 'bad'), 900);
  }

  function levelUp(L) {
    sfx.level(); confetti(200);
    const t = title(L);
    S.coins += 25; save(); renderHud();
    modal(`<div class="center"><div class="big-emoji">⭐</div><h2>Level ${L}!</h2><p>${esc(t[1])} <span class="muted">(${esc(t[2])})</span></p><p class="good">+25 🪙</p><button class="btn primary" data-close>Let's go</button></div>`);
  }

  const scoreClass = (s) => s >= 9 ? 's-great' : s >= 7 ? 's-good' : s >= 5 ? 's-meh' : 's-bad';
  function renderFeedback(r, lostHeart) {
    const g = r.grade;
    const last = session.mode === 'survival' ? session.hearts <= 0 : session.mode === 'sprint' ? session.sprintLeft <= 0 : session.rounds.length >= totalRounds();
    $('#feedback').innerHTML = `
      <div class="card feedback">
        <div class="fb-top">
          <div class="score ${scoreClass(r.score)}"><span id="scoreNum">0.0</span><small>/10</small></div>
          <div class="fb-bars">
            <div class="brow"><span>Accuracy</span><span class="bar"><i style="width:${r.A * 10}%"></i></span><b>${r.A.toFixed(1)}</b></div>
            <div class="brow"><span>Speed</span><span class="bar spd"><i style="width:${r.Sp * 10}%"></i></span><b>${r.Sp.toFixed(1)}</b></div>
            <div class="small muted">${r.elapsed.toFixed(1)}s vs target ${cur.target.toFixed(0)}s${r.hints ? ` · ${r.hints} hint${r.hints > 1 ? 's' : ''} (−${(r.hints * 0.5).toFixed(1)})` : ''}${g.offline ? ' · offline grading' : ''}</div>
          </div>
        </div>
        <div class="rewards"><span>+${r.xp} XP</span><span>+${r.coins} 🪙</span>${r.combo >= 2 ? `<span class="hot">🔗 Combo ${r.combo}</span>` : ''}${lostHeart ? '<span class="bad">💔 Life lost</span>' : ''}</div>
        ${g.verdict ? `<p class="verdict">${esc(g.verdict)}</p>` : ''}
        <div class="cmp">
          <div><small class="muted">You</small><p>${r.answer ? esc(r.answer) : '<i class="muted">(nothing)</i>'}</p></div>
          <div><small class="muted">Model translation</small><p class="good">${esc(g.model || r.p.refs[0])}</p></div>
        </div>
        ${g.mistakes && g.mistakes.length ? `<div class="mistakes"><small class="muted">Mistakes</small>${g.mistakes.map(m => `<div class="mk"><span class="mtype">${esc((m.type || '').split('|')[0])}</span><span>${m.yours && m.yours !== '—' ? `<s>${esc(m.yours)}</s> → ` : ''}<b>${esc(m.better || '')}</b>${m.note ? `<small class="muted"> — ${esc(m.note)}</small>` : ''}</span></div>`).join('')}</div>` : ''}
        ${g.tip ? `<p class="tip">💡 ${esc(g.tip)}</p>` : ''}
        <button class="btn primary wide" id="nextBtn">${last ? 'See results →' : 'Next ⏎'}</button>
      </div>`;
    // animate score
    const el = $('#scoreNum'); const t0 = performance.now();
    (function anim(t) { const k = Math.min(1, (t - t0) / 700); el.textContent = (r.score * (1 - Math.pow(1 - k, 3))).toFixed(1); if (k < 1) requestAnimationFrame(anim); })(t0);
    const pill = $('#comboPill'); if (pill) { pill.textContent = `🔗 ${session.combo} · ×${comboMult(session.combo).toFixed(2)}`; pill.classList.toggle('hot', session.combo >= 2); }
    const nb = $('#nextBtn');
    nb.onclick = () => { endTimers(); cur = null; Game(); };
    nb.focus();
    $('#feedback').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.defaultPrevented && !e.repeat && document.activeElement && document.activeElement.id === 'nextBtn' && e.target.id === 'nextBtn') { e.preventDefault(); document.activeElement.click(); }
  });

  // ======================= RESULTS =======================
  function finishSession() {
    endTimers();
    const s = session; s.active = false;
    const rs = s.rounds;
    const sum = r1(rs.reduce((a, r) => a + r.score, 0));
    const avg = rs.length ? r1(sum / rs.length) : 0;
    let total = sum;
    if (s.mode === 'survival') total = rs.length;
    const unit = s.mode === 'classic' ? '/100' : s.mode === 'daily' ? '/50' : s.mode === 'survival' ? ' rounds' : ' pts';
    let pb = false;
    if (s.mode !== 'review' && rs.length && !(s.mode === 'daily' && s.replayDaily)) {
      const bestKey = s.mode;
      if (S.best[bestKey] == null || total > S.best[bestKey]) { pb = S.best[bestKey] != null; S.best[bestKey] = total; }
      const board = S.boards[s.mode] || (S.boards[s.mode] = []);
      board.push({ v: total, avg, d: dayKey(), voice: s.voice, n: rs.length });
      board.sort((a, b) => b.v - a.v); S.boards[s.mode] = board.slice(0, 10);
    }
    if (s.mode === 'daily' && !s.replayDaily) { S.dailyChallenge = { date: dayKey(), done: true, scores: rs.map(r => r.score) }; S.dailyDone++; }
    checkAch({ session: s, total });
    save();
    session = { ...s, total, avg, unit, pb };
    go('results');
  }
  function grade(avg) { return avg >= 9 ? 'S' : avg >= 8 ? 'A' : avg >= 6.5 ? 'B' : avg >= 5 ? 'C' : 'D'; }
  function Results() {
    const s = session; if (!s) return go('home');
    const rs = s.rounds;
    const xp = rs.reduce((a, r) => a + r.xp, 0), coins = rs.reduce((a, r) => a + r.coins, 0);
    const G = grade(s.avg);
    if (G === 'S' || s.pb) { confetti(220); sfx.level(); }
    $('#screen').innerHTML = `
      <section class="card results center">
        <div class="grade g-${G}">${G}</div>
        <h2>${MODES[s.mode].icon} ${MODES[s.mode].name} complete</h2>
        <div class="big">${s.total}<small>${s.unit}</small></div>
        ${s.pb ? '<div class="tag hot">🏅 NEW PERSONAL BEST</div>' : ''}
        <div class="res-grid">
          <div><b>${s.avg}</b><small>avg score</small></div>
          <div><b>${rs.length ? r1(rs.reduce((a, r) => a + r.A, 0) / rs.length) : 0}</b><small>avg accuracy</small></div>
          <div><b>${rs.length ? r1(rs.reduce((a, r) => a + r.Sp, 0) / rs.length) : 0}</b><small>avg speed</small></div>
          <div><b>${Math.max(0, ...rs.map(r => r.combo))}</b><small>best combo</small></div>
          <div><b>+${xp}</b><small>XP</small></div>
          <div><b>+${coins}</b><small>coins</small></div>
        </div>
        <div class="dots">${rs.map(r => `<span class="dot ${scoreClass(r.score)}" title="${r.score}">${r.score.toFixed(1)}</span>`).join('')}</div>
        <div class="arow center">
          ${s.mode === 'daily' ? '<button class="btn" id="shareBtn">📤 Share</button>' : ''}
          <button class="btn primary" id="againBtn">Play again</button>
          <button class="btn ghost" data-go="home">Home</button>
        </div>
      </section>
      <section class="card">
        <h3>Round recap</h3>
        ${rs.map((r, i) => `<details class="recap"><summary><span class="dot ${scoreClass(r.score)}">${r.score.toFixed(1)}</span> ${i + 1}. ${esc(r.p.hindi.slice(0, 60))}${r.p.hindi.length > 60 ? '…' : ''}</summary>
          <p lang="hi">${esc(r.p.hindi)}</p><p><small class="muted">You:</small> ${esc(r.answer || '—')}</p><p><small class="muted">Model:</small> <span class="good">${esc(r.grade.model || r.p.refs[0])}</span></p></details>`).join('')}
      </section>`;
    $('#againBtn').onclick = () => { const m = s.mode, ft = s.fixedTier; session = null; startSession(m, ft); };
    const sb = $('#shareBtn');
    if (sb) sb.onclick = () => {
      const grid = rs.map(r => r.score >= 8 ? '🟩' : r.score >= 5 ? '🟨' : '🟥').join('');
      const txt = `Anuvaad Blitz Daily ${dayKey()}\n${grid}  ${s.total}/50\n${location.href.split('#')[0]}`;
      if (navigator.share) navigator.share({ text: txt }).catch(() => {});
      else navigator.clipboard.writeText(txt).then(() => toast('Copied to clipboard!', 'good'));
    };
    session = null;
  }

  // ======================= ACHIEVEMENTS =======================
  function checkAch(ctx) {
    const st = S.stats, L = levelFromXp(S.xp), h = new Date().getHours();
    const has = (id) => S.achievements[id];
    const cond = {
      first: st.rounds >= 1, perfect: ctx.round && ctx.round.score >= 10, nine5: st.nines >= 5,
      combo5: st.bestCombo >= 5, combo10: st.bestCombo >= 10,
      streak3: S.streak.count >= 3, streak7: S.streak.count >= 7, streak30: S.streak.count >= 30,
      rounds50: st.rounds >= 50, rounds250: st.rounds >= 250, para10: st.paras >= 10,
      speed: ctx.round && ctx.round.p.kind === 'p' && ctx.round.Sp >= 10 && ctx.round.A >= 8,
      tier5: S.rating >= 5, tier8: S.rating >= 8, tier10: S.rating >= 10, idiom: st.idioms >= 5,
      boss: ctx.round && ctx.round.boss && ctx.round.score >= 8,
      classic80: ctx.session && ctx.session.mode === 'classic' && ctx.total >= 80,
      survive10: ctx.session && ctx.session.mode === 'survival' && ctx.total >= 10,
      sprint50: ctx.session && ctx.session.mode === 'sprint' && ctx.total >= 50,
      daily1: S.dailyDone >= 1, daily7: S.dailyDone >= 7, review10: st.reviewCleared >= 10,
      voice: st.voice >= 1, owl: ctx.round && h < 4, bird: ctx.round && h >= 5 && h < 7,
      lvl10: L >= 10, lvl25: L >= 25, rich: S.coins >= 500, shopper: !!ctx.bought
    };
    let delay = 1200;
    for (const [id, ic, name] of ACH) {
      if (!has(id) && cond[id]) {
        S.achievements[id] = dayKey(); S.coins += 15;
        setTimeout(() => { sfx.ach(); toast(`<span class="big-emoji sm">${ic}</span> <b>Achievement:</b> ${esc(name)} <b>+15 🪙</b>`, 'ach', 4500); }, delay);
        delay += 900;
      }
    }
  }

  // ======================= STATS =======================
  function Stats() {
    const st = S.stats, n = st.rounds || 1, L = levelFromXp(S.xp), t = title(L);
    const mt = Object.entries(st.mistakeTypes).sort((a, b) => b[1] - a[1]);
    const mtMax = mt.length ? mt[0][1] : 1;
    $('#screen').innerHTML = `
      <section class="card profile">
        <div class="lvl-big">${L}</div>
        <div><h2>${esc(t[1])} <small class="muted">${esc(t[2])}</small></h2>
        <div class="muted small">${S.xp} XP total · next level at ${xpForLevel(L + 1)} · Tier ${tierOf()} ${TIERS[tierOf()]} (rating ${S.rating.toFixed(2)})</div></div>
      </section>
      <section class="stat-grid">
        ${[['Rounds', st.rounds], ['Avg score', st.rounds ? r1(st.sumScore / n) : '—'], ['Avg accuracy', st.rounds ? r1(st.sumAcc / n) : '—'], ['Avg speed', st.rounds ? r1(st.sumSpeed / n) : '—'],
          ['9+ rounds', st.nines], ['Paragraphs', st.paras], ['Best combo', st.bestCombo], ['Best streak', S.streak.best],
          ['Streak freezes', S.streak.freezes], ['Daily done', S.dailyDone], ['Review deck', S.review.length], ['Achievements', Object.keys(S.achievements).length + '/' + ACH.length]]
          .map(([k, v]) => `<div class="card stat"><b>${v}</b><small>${k}</small></div>`).join('')}
      </section>
      <section class="card"><h3>Last 40 rounds</h3><canvas id="trend" height="160"></canvas>
        <div class="legend small"><span class="lg a">● accuracy</span><span class="lg v">● speed</span><span class="lg s">● score</span></div></section>
      <section class="card"><h3>Where you lose points</h3>
        ${mt.length ? mt.map(([k, v]) => `<div class="brow"><span>${esc(k)}</span><span class="bar warnbar"><i style="width:${100 * v / mtMax}%"></i></span><b>${v}</b></div>`).join('') : '<p class="muted small">Play with AI grading on to see your mistake profile.</p>'}
      </section>
      <section class="card"><h3>Personal leaderboards</h3>
        <div class="boards">${['classic', 'survival', 'sprint', 'daily'].map(m => `<div><h4>${MODES[m].icon} ${MODES[m].name}</h4><ol>${(S.boards[m] || []).map(e => `<li><b>${e.v}</b> <small class="muted">${e.d}${e.voice ? ' 🎤' : ''}</small></li>`).join('') || '<li class="muted small">No games yet</li>'}</ol></div>`).join('')}</div>
      </section>`;
    drawTrend();
  }
  function drawTrend() {
    const c = $('#trend'); if (!c) return;
    const h = S.stats.history.slice(-40);
    const dpr = devicePixelRatio || 1, w = c.clientWidth, H = 160;
    c.width = w * dpr; c.height = H * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr);
    const cs = getComputedStyle(document.documentElement);
    g.strokeStyle = cs.getPropertyValue('--line'); g.lineWidth = 1;
    for (let y = 0; y <= 10; y += 2.5) { const yy = H - 10 - y / 10 * (H - 20); g.beginPath(); g.moveTo(0, yy); g.lineTo(w, yy); g.stroke(); }
    if (h.length < 2) { g.fillStyle = cs.getPropertyValue('--muted'); g.fillText('Play a few rounds to see your trend.', 10, H / 2); return; }
    const line = (key, col, wd) => {
      g.strokeStyle = col; g.lineWidth = wd; g.beginPath();
      h.forEach((p, i) => { const x = i / (h.length - 1) * (w - 10) + 5, y = H - 10 - p[key] / 10 * (H - 20); i ? g.lineTo(x, y) : g.moveTo(x, y); });
      g.stroke();
    };
    line('a', cs.getPropertyValue('--acc'), 1.5); line('v', cs.getPropertyValue('--spd'), 1.5); line('s', cs.getPropertyValue('--brand'), 3);
  }

  // ======================= AWARDS =======================
  function Awards() {
    const got = Object.keys(S.achievements).length;
    $('#screen').innerHTML = `
      <section class="card"><h2>🏆 Achievements <small class="muted">${got}/${ACH.length}</small></h2><div class="qbar big"><i style="width:${100 * got / ACH.length}%"></i></div></section>
      <section class="ach-grid">${ACH.map(([id, ic, name, desc]) => `<div class="card ach ${S.achievements[id] ? 'got' : ''}"><span class="ach-ic">${S.achievements[id] ? ic : '🔒'}</span><b>${esc(name)}</b><small>${esc(desc)}</small>${S.achievements[id] ? `<small class="muted">${S.achievements[id]}</small>` : ''}</div>`).join('')}</section>`;
  }

  // ======================= SHOP =======================
  function Shop() {
    const item = (id, ic, name, desc, price, owned, can) => `<div class="card shop-item"><span class="ach-ic">${ic}</span><div><b>${name}</b><small>${desc}</small></div>
      <button class="btn ${owned ? 'ghost' : 'primary'}" data-buy="${id}" ${!can || owned ? 'disabled' : ''}>${owned ? owned : price + ' 🪙'}</button></div>`;
    $('#screen').innerHTML = `
      <section class="card"><h2>🛒 Shop <small class="muted">You have ${S.coins} 🪙</small></h2><p class="small muted">Earn coins from every round, quests, level-ups and achievements.</p></section>
      ${item('freeze', '🧊', 'Streak Freeze', `Protects your streak for one missed day. You have ${S.streak.freezes}/3.`, 60, S.streak.freezes >= 3 ? 'Max' : '', S.coins >= 60)}
      ${item('boost', '⚗️', 'Double XP Potion', `2× XP for your next 10 rounds.${S.boost ? ' Active: ' + S.boost + ' left.' : ''}`, 100, '', S.coins >= 100)}
      <h3 class="pad">Themes</h3>
      ${Object.entries(THEMES).map(([k, t]) => {
        const own = S.owned.includes(k);
        return `<div class="card shop-item"><span class="swatch th-${k}"></span><div><b>${t.name}</b><small>${own ? (S.theme === k ? 'Equipped' : 'Owned — tap to equip') : 'Unlock this theme'}</small></div>
          <button class="btn ${own ? 'ghost' : 'primary'}" data-theme="${k}" ${!own && S.coins < t.price ? 'disabled' : ''}>${own ? (S.theme === k ? '✓' : 'Equip') : t.price + ' 🪙'}</button></div>`;
      }).join('')}`;
    $$('[data-buy]').forEach(b => b.onclick = () => {
      const id = b.dataset.buy;
      if (id === 'freeze' && S.coins >= 60 && S.streak.freezes < 3) { S.coins -= 60; S.streak.freezes++; }
      else if (id === 'boost' && S.coins >= 100) { S.coins -= 100; S.boost += 10; }
      else return;
      sfx.ach(); checkAch({ bought: true }); save(); Shop(); renderHud(); toast('Purchased!', 'good');
    });
    $$('[data-theme]').forEach(b => b.onclick = () => {
      const k = b.dataset.theme, t = THEMES[k];
      if (!S.owned.includes(k)) { if (S.coins < t.price) return; S.coins -= t.price; S.owned.push(k); checkAch({ bought: true }); sfx.ach(); }
      S.theme = k; applyTheme(); save(); Shop(); renderHud();
    });
  }

  // ======================= SETTINGS =======================
  function Settings() {
    const a = S.settings.ai;
    $('#screen').innerHTML = `
      <section class="card">
        <h2>🤖 AI grading</h2>
        <p class="small muted">Free keys work. Your key is stored only in this browser and sent only to the provider you pick. Without a key the game grades offline using word matching (much weaker).</p>
        <label>Provider<select id="prov">${Object.entries(AI.PRESETS).map(([k, p]) => `<option value="${k}" ${a.provider === k ? 'selected' : ''}>${p.label}</option>`).join('')}</select></label>
        <p class="small" id="keyLink"></p>
        <label>API key<input id="key" type="password" value="${esc(a.key)}" placeholder="Paste your API key" autocomplete="off"></label>
        <details ${a.provider === 'custom' ? 'open' : ''}><summary class="small">Advanced: endpoint & model</summary>
          <label>Base URL<input id="base" value="${esc(a.base)}" placeholder="https://…/v1"></label>
          <label>Model<input id="model" value="${esc(a.model)}" placeholder="model id"></label>
        </details>
        <div class="arow"><button class="btn primary" id="saveAi">Save</button><button class="btn" id="testAi">Test connection</button><button class="btn ghost" id="clearAi">Remove key</button></div>
        <p class="small" id="testOut"></p>
      </section>
      <section class="card">
        <h2>🎮 Game</h2>
        <label class="toggle"><input type="checkbox" id="sRoman" ${S.settings.roman ? 'checked' : ''}> Show romanization by default</label>
        <label class="toggle"><input type="checkbox" id="sSound" ${S.settings.sound ? 'checked' : ''}> Sound effects</label>
        <label class="toggle"><input type="checkbox" id="sVib" ${S.settings.vibrate ? 'checked' : ''}> Vibration (mobile)</label>
        <label class="toggle"><input type="checkbox" id="sVoice" ${S.settings.voice ? 'checked' : ''} ${SR ? '' : 'disabled'}> 🎤 Voice answers ${SR ? '' : '<small class="muted">(not supported in this browser)</small>'}</label>
        <label>Daily XP goal<select id="sGoal">${[50, 100, 150, 250, 400].map(v => `<option ${S.settings.goal === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      </section>
      <section class="card">
        <h2>💾 Progress</h2>
        <p class="small muted">Progress lives in this browser. Export to move it to another device.</p>
        <div class="arow"><button class="btn" id="exp">Export</button><button class="btn" id="imp">Import</button><button class="btn danger" id="reset">Reset everything</button></div>
      </section>
      <p class="center small muted">Anuvaad Blitz · score = 0.7×Accuracy + 0.3×Speed×(Accuracy/10) − 0.5×hints</p>`;
    const setLink = () => { const p = AI.PRESETS[$('#prov').value]; $('#keyLink').innerHTML = p.keyUrl ? `Get a free key: <a href="${p.keyUrl}" target="_blank" rel="noopener">${p.keyUrl.replace('https://', '')}</a>` : ''; };
    setLink();
    $('#prov').onchange = () => { const p = AI.PRESETS[$('#prov').value]; if (p.base) { $('#base').value = p.base; $('#model').value = p.model; } setLink(); };
    const store = () => { Object.assign(S.settings.ai, { provider: $('#prov').value, key: $('#key').value.trim(), base: $('#base').value.trim(), model: $('#model').value.trim() }); save(); };
    $('#saveAi').onclick = () => { store(); toast(AI.enabled() ? '✅ AI grading enabled' : 'Saved (no key — offline mode)', 'good'); };
    $('#clearAi').onclick = () => { $('#key').value = ''; store(); toast('Key removed — offline mode'); };
    $('#testAi').onclick = async () => {
      store(); const o = $('#testOut');
      if (!AI.enabled()) { o.textContent = 'Enter a key first.'; return; }
      o.textContent = 'Testing…';
      try { const r = await AI.test(); o.innerHTML = `<span class="good">✅ Works. Model said: "${esc(r)}"</span>`; }
      catch (e) { o.innerHTML = `<span class="bad">❌ ${esc(e.message)}</span>${/fetch/i.test(e.message) ? '<br><small>Network/CORS error — this provider may block browser calls. Try Gemini.</small>' : ''}`; }
    };
    $('#sRoman').onchange = e => { S.settings.roman = e.target.checked; save(); };
    $('#sSound').onchange = e => { S.settings.sound = e.target.checked; save(); };
    $('#sVib').onchange = e => { S.settings.vibrate = e.target.checked; save(); };
    $('#sVoice').onchange = e => { S.settings.voice = e.target.checked; save(); };
    $('#sGoal').onchange = e => { S.settings.goal = +e.target.value; save(); };
    $('#exp').onclick = () => {
      const data = JSON.parse(JSON.stringify(S)); data.settings.ai.key = '';
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = `anuvaad-blitz-${dayKey()}.json`; l.click(); URL.revokeObjectURL(u);
    };
    $('#imp').onclick = () => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json';
      i.onchange = async () => { try { const d = JSON.parse(await i.files[0].text()); const key = S.settings.ai.key; S = deepMerge(DEFAULT(), d); if (!S.settings.ai.key) S.settings.ai.key = key; save(); applyTheme(); toast('Imported!', 'good'); go('home'); } catch (e) { toast('Invalid file', 'bad'); } };
      i.click();
    };
    $('#reset').onclick = () => { if (confirm('Delete ALL progress? This cannot be undone.')) { const ai = S.settings.ai; S = DEFAULT(); S.settings.ai = ai; save(); applyTheme(); go('home'); } };
  }

  // ======================= BOOT =======================
  applyTheme();
  ensureDaily(); save();
  go('home');
  window.addEventListener('resize', () => { if (current === 'stats') drawTrend(); });
  // debug hook for automated tests
  window.__AB = { get state() { return S; }, get session() { return session; }, go, startSession };
})();
