# Nourish Log

Voice-first nutrition logging for coached clients, with a structured coach report so sessions start on strategy instead of data entry.

This repository currently contains:

- `PRD.md` — product requirements
- `PLAN.md` — implementation plan for the first slices
- `docs/architecture.md` — HTTP and domain layout
- `docs/accuracy-benchmarks.md` — estimator bands that tests enforce
- A Next.js prototype: ingest API, rule-based estimator, personalization, day/week views, coach report

## Run

```bash
npm install
npm test
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

- `/` client log (voice + text, context tags, corrections, offline queue)
- `/week` seven-day rollup and adherence flags
- `/coach` structured report and CSV export

## Voice without a native app

Siri Shortcuts can POST a transcript to `POST /api/meals`. See `docs/shortcuts.md`. Native iOS is planned before public launch; this API is the contract that client will use.

## Tests

CI-oriented tests live in `src/lib/nutrition/nutrition.test.ts`. They use transcripts and labeled fixtures, not a microphone: logging commands, accuracy bands, personalization, report privacy, and idempotent sync.
