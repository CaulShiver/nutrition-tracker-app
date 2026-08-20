# Architecture

Phase 1 lives in this Next.js app: the API service, domain logic, and prototype web UI. Native iOS is a later client of the same HTTP contract.

## Modules

| Path | Responsibility |
| --- | --- |
| `src/lib/nutrition/schema.ts` | Meal, item, nutrient, context, source types |
| `src/lib/nutrition/catalog.ts` | Rule-based food catalog |
| `src/lib/nutrition/parse.ts` | Transcript and command parsing |
| `src/lib/nutrition/estimate.ts` | Baseline nutrients + context bands |
| `src/lib/nutrition/personalize.ts` | Correction-weighted overlays |
| `src/lib/nutrition/reports.ts` | Coach report allow-list serialization |
| `src/lib/nutrition/summaries.ts` | Day / week rollups and adherence flags |
| `src/lib/nutrition/sync.ts` | Idempotent ingest |
| `src/lib/store.ts` | In-process store (swap for Postgres later) |
| `src/app/api/*` | HTTP surface for clients and Shortcuts |

## HTTP contract (v1)

- `POST /api/meals` — ingest transcript or items. Header/body `clientRequestId` is required for idempotency.
- `PATCH /api/meals/:id` — correction (quantity, name, nutrients, context, delete).
- `DELETE /api/meals/:id` — delete entry.
- `GET /api/meals?userId&from&to` — range for client timeline.
- `GET /api/summaries/day?userId&date`
- `GET /api/summaries/week?userId&from`
- `GET /api/reports/coach?userId&from&to` — structured report only.
- `GET /api/export?userId&from&to&format=json|csv`

Voice commands are parsed on ingest. `delete last meal` and `edit …` map to store mutations rather than extra HTTP verbs from Shortcuts.

## Offline

The web client keeps a pending queue in `localStorage`. Replay POSTs the same `clientRequestId`. The server returns the existing meal if the id was already applied.

## Auth (deferred)

Phase 1 uses an explicit `userId` query/body field so tests and Shortcuts stay simple. Phase 2 replaces this with session auth. Do not treat the prototype identifier as a security boundary.
