# Anuvaad Blitz — अनुवाद ब्लिट्ज़

A Hindi → English speed-translation game. You get a Hindi sentence or paragraph, type (or speak) the English translation, and get a score out of 10 based on accuracy and speed.

Plain HTML/CSS/JS with no build step and no backend. Runs on mobile and desktop browsers and is installable as a PWA.

## Play
- **Hosted:** GitHub Pages URL for this repo.
- **Local:** open `index.html`, or run `python3 -m http.server` and visit `http://localhost:8000`.

## Scoring
```
score = 0.7 × Accuracy + 0.3 × Speed × (Accuracy / 10) − 0.5 × hints
```
- **Accuracy (0–10):** graded by AI if a key is set, otherwise by an offline word/character-overlap matcher against reference translations.
- **Speed (0–10):** 10 if you finish at or under the target time; drops linearly to 0 at 2.5× target. The target is `3s + perWord × Hindi words`, and `perWord` tightens from 1.2s at tier 1 to about 0.57s at tier 10.
- Speed is multiplied by accuracy, so fast garbage scores roughly zero.

## AI grading (free)
Settings → pick a provider → paste key → Test.

| Provider | Default model | Key |
|---|---|---|
| Google Gemini | `gemini-flash-latest` | https://aistudio.google.com/apikey |
| Groq | `openai/gpt-oss-120b` | https://console.groq.com/keys |
| OpenRouter | `openrouter/free` | https://openrouter.ai/keys |
| Custom | any OpenAI-compatible endpoint | — |

- Each round is **one** API call: it grades your answer and generates the next passage.
- On rate limit (429), a bad key or a network error, the game switches to offline mode for the rest of the session.
- The key is stored only in your browser's localStorage and sent only to the provider you choose.

## Content
- **Tiers 1–3:** everyday Hindi.
- **Tiers 4–6:** news and opinion.
- **Tiers 7–10:** formal and literary Hindi, idioms (मुहावरे) and proverbs.
- Sentences turn into paragraphs as your recent scores climb.
- With AI on, passages are generated fresh. Offline, the game uses 150 hand-written passages in `js/bank.js`.
- Romanization toggle (Aa) on every passage.

## Gamification
- **Modes:** Classic (10 rounds, round 10 is a Boss paragraph worth 1.5× XP), Survival (3 lives), Sprint (3-minute clock), Daily Challenge (same 5 passages for everyone, 2× XP, shareable 🟩🟨🟥 grid), Mistake Review (retry passages you scored under 6 on).
- **Progression:** XP and levels with titles, plus an adaptive difficulty rating (tiers 1–10 with promotion and demotion).
- **Combos:** ×1.25 per consecutive 7+ round, up to ×3.
- **Streaks:** daily streak with streak freezes, a daily XP goal ring, and 3 daily quests.
- **Rewards:** coins and a shop (streak freezes, Double XP potion, themes) and 30 achievements.
- **Records:** personal leaderboards per mode, plus a stats page with a trend chart and a "where you lose points" mistake profile.
- **Feel:** voice answers (🎤, Chrome/Edge/Android), sound effects, haptics and confetti.
- **Progress backup:** export and import as JSON.

## Files
```
index.html            app shell
css/style.css         themes + layout
js/bank.js            offline passage bank (150)
js/engine.js          transliteration, offline grader, scoring formula
js/ai.js              OpenAI-compatible client, prompts
js/app.js             game loop, gamification, UI
sw.js, manifest.webmanifest, icon.svg   PWA
```
