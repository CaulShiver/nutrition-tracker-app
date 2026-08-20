# AGENTS.md

## Project overview

This repository is the MVP backend for the voice-first nutrition tracker in
[`PRD.md`](./PRD.md): a lightweight Node.js/TypeScript (Express) API service.
It parses meal transcripts, estimates macros/micros (rule-based baseline +
per-user correction weights), stores structured meals, and returns daily
summaries. Standard commands live in [`README.md`](./README.md) and
`package.json` `scripts` (`dev`, `build`, `lint`, `test`, `start`).

## Cursor Cloud specific instructions

- Dependencies are refreshed automatically on startup (`npm install`); you do
  not need to install them manually.
- Run the service in development with `npm run dev` (tsx watch, hot reload) on
  `http://localhost:3000`. It is a headless JSON API — there is no web UI, so
  verify changes with `curl`/tests, not a browser. `npm start` runs the
  compiled `dist/` build instead and requires `npm run build` first.
- Persistence is in-memory per process (`NutritionStore`). Restarting the dev
  server or booting a fresh VM clears all logged meals and learned correction
  weights — do not expect data to survive a restart.
- Tests use Vitest and import source modules with `.js` specifiers that resolve
  to the `.ts` files (Vite's TS resolution). Keep that extension style in both
  `src/` and `test/` imports; dropping `.js` or using `.ts` will break builds.
- Voice input is exercised only through simulated transcripts (no microphone),
  per the PRD testing decisions. Raw transcripts are intentionally never written
  to server logs; keep it that way when adding logging.
