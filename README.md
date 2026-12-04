# GYM OS (Hazem Precision OS)

Single-file, offline-capable static app for a gym + diet plan. Arabic (RTL), light/dark, ADHD-friendly (one next action, focus-mode workouts, forgiving streaks).

- All data stays in your browser (`localStorage`, key `hpos.v1`, plus an IndexedDB mirror). No personal metrics are in the code: you enter them on first run.
- Sources live in `src/`; `node tools/build.js` concatenates them into `index.html`. `node tests/e2e.js` runs the Playwright checks (needs `npm i` and Chrome).
- Not medical advice. Items flagged in the Review tab should be confirmed with the coach or a doctor.

## Cloud sync + keep-alive (Round 3)
- Sign in with email + one-time code (no password). Data stays in localStorage first; Supabase is a mirror.
- One-time setup: run `supabase/setup.sql` in the Supabase SQL Editor, enable Email auth, and add `{{ .Token }}` to the Magic Link email template. Set Site URL / Redirect URLs to the GitHub Pages address.
- `.github/workflows/keepalive.yml` calls `rpc/ping` every 2 days with the publishable key (public by design). The app also pings on open.
- Only the publishable key is ever used. Never commit a secret/service_role key.
- Tests: `node tests/unit.js`, `node tests/e2e.js`, `node tests/sync.js` (mocked Supabase). Build: `node tools/build.js`.
