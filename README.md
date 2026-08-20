# Nutrition Tracking API

A lightweight, voice-first nutrition logging **API service** — the MVP backend
described in [`PRD.md`](./PRD.md). It accepts a (simulated) voice transcript,
parses it into food items, estimates macros/micros with a rule-based baseline
plus per-user personalization, stores structured meals, and returns daily
summaries for users and coaches.

> Scope note: This repository originally contained only `PRD.md`. This service
> is an initial scaffold implementing the PRD's core logging + estimation flow
> so the project can be developed, tested, and run. The iOS / Siri Shortcuts
> client described in the PRD is out of scope for this backend.

## Requirements

- Node.js >= 20 (developed against Node 22)
- npm

## Setup

```bash
npm install
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the API with hot reload (tsx watch) on `http://localhost:3000` |
| `npm start` | Run the compiled server from `dist/` (after `npm run build`) |
| `npm run build` | Type-check and compile TypeScript to `dist/` |
| `npm run typecheck` | Type-check without emitting |
| `npm run lint` | Lint with ESLint |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |

## API

- `GET /health` — liveness probe.
- `POST /meals` — body `{ transcript, contextTag, source?, date? }`. `contextTag`
  is one of `home-cooked | restaurant | packaged | mixed`. Returns a structured
  meal with parsed items, estimated nutrients, and a confidence score.
- `GET /meals?date=YYYY-MM-DD` — list logged meals (optionally by date).
- `GET /summary/daily?date=YYYY-MM-DD` — aggregated daily totals + meals.
- `POST /corrections` — body `{ food, contextTag, actualCalories, estimatedCalories }`.
  Refines future estimates for that food + context (correction loop).

### Example

```bash
curl -s -X POST http://localhost:3000/meals \
  -H 'content-type: application/json' \
  -d '{"transcript":"two eggs and a bowl of oatmeal with milk","contextTag":"home-cooked","source":"voice"}'

curl -s http://localhost:3000/summary/daily
```

## Notes

- Persistence is in-memory (per process); restart clears data. Swap
  `NutritionStore` for a database implementation to persist.
- Voice is exercised via simulated transcripts (no live microphone), matching
  the PRD testing decisions. Raw transcripts are never written to server logs.
