# GYM OS (Hazem Precision OS)

Single-file, offline-capable static app for a gym + diet plan. Arabic (RTL), light/dark, ADHD-friendly (one next action, focus-mode workouts, forgiving streaks).

- All data stays in your browser (`localStorage`, key `hpos.v1`, plus an IndexedDB mirror). No personal metrics are in the code: you enter them on first run.
- Sources live in `src/`; `node tools/build.js` concatenates them into `index.html`. `node tests/e2e.js` runs the Playwright checks (needs `npm i` and Chrome).
- Not medical advice. Items flagged in the Review tab should be confirmed with the coach or a doctor.
