# Implementation Plan

This plan turns `PRD.md` into a buildable product. Coaching sessions at Vauxcorps informed two product constraints that the PRD already implies but does not quantify: restaurant meals routinely miss labels by 100–200%, and AI photo logging is less reliable than a spoken description. Those observations set the accuracy bands and the voice-first logging path below.

## Product framing

Two roles, one structured log:

- **Client** logs meals with as little friction as possible (voice first, text/photo fallback).
- **Coach** opens a session with a pre-populated intake report, not a blank notebook.

The first shippable slice is not a full native iOS app. The PRD already endorses an Apple Shortcuts bridge for prototyping. Shortcuts can POST a transcript to this API without a native client, so the backend, estimation engine, and coach/client web surfaces are the critical path.

## Requirements mapped to work

| User story | Capability | First slice |
| --- | --- | --- |
| 1 Hands-free log | Voice / Shortcuts → transcript → meal | Shortcuts webhook + in-app voice/text log |
| 2 Usual foods/portions | Personalization store + aliases | Correction-driven defaults |
| 3 Daily macros/micros | Day rollup from structured meals | Calories + protein/carbs/fat/fiber/sodium |
| 4 Goal adjustments | Goal profile + adherence vs target | Display vs targets; no live coaching chat |
| 5 Coach pre-populated report | Structured report, no raw audio | Coach view + JSON/CSV export later |
| 6 Correct estimates | First-class correction loop | Edit item qty/name; update personalization |
| 7 Origin context tags | `home_cooked` / `restaurant` / `packaged` / `mixed` | Required on every meal |
| 8 Photo/text fallback | Text now; photo as labeled attachment | Photo stored as reference, not coach payload |
| 9 Voice commands | add / edit / delete from transcript | Command parser on ingest |
| 10 Adherence trends | Outliers vs goals and logging gaps | Streak, missed meals, restaurant-heavy days |
| 11 Privacy | Health-data defaults | Reports exclude audio and photo binaries |
| 12 Offline | Idempotent queued sync | `clientRequestId` + pending queue |
| 13 Reminders | Prompt when no log in a window | Local reminder rules (web notification later) |
| 14 Multi-day / weekly | Range summaries | 7-day rollup |
| 15 Export | Coach export | JSON + CSV of structured meals |

Out of scope stays out of scope: barcode inventory, in-app coaching chat, wearables, extra languages, social.

## Architecture

```
Siri Shortcut / Web voice / Text / Photo
                 │
                 ▼
        POST /api/meals  (transcript or items)
                 │
     ┌───────────┴────────────┐
     │  parse → estimate →    │
     │  personalize → store   │
     └───────────┬────────────┘
                 │
     ┌───────────┼────────────┐
     ▼           ▼            ▼
  Client UI   Coach report   Export
```

Layers:

1. **Ingest** — accept transcript, structured items, or a photo reference. Never require a live microphone in tests.
2. **Parse** — meal items, quantities, units, and commands (`add`, `edit`, `delete`).
3. **Estimate** — rule-based catalog lookup, then context-tag uncertainty bands.
4. **Personalize** — overlay the user's historical portion/nutrient corrections for that food + context.
5. **Store** — structured `MealEntry` only. Audio is never persisted unless a later consent flag is added (default off).
6. **Present** — client day view, weekly summary, coach report, export.

The web app is the prototype client *and* the lightweight API service. Native iOS is planned before public launch; it will call the same API.

## Data model (v1)

Every meal is structured. Free-form notes are not a substitute for items.

- **User** — goals (kcal, protein g, etc.), reminder window, coach link.
- **MealEntry** — `id`, `userId`, `loggedAt`, `source` (`voice` | `text` | `photo` | `shortcut`), optional `transcript`, optional `photoRef`, `contextTag`, `items[]`, `totals`, `confidence`, `corrections[]`, `clientRequestId`.
- **ParsedItem** — name, quantity, unit, catalog match, nutrients, confidence.
- **NutrientEstimate** — point estimate plus `low`/`high` range. Unknown foods always return a range.
- **PersonalizationRecord** — per user + food key + context: default quantity, nutrient overrides, alias list, correction count.
- **SyncQueueItem** — client-only pending payload keyed by `clientRequestId`.

Coach reports serialize meals without `transcript` audio blobs (there are none), without photo bytes, and without personalization internals. Item names, quantities, context, estimates, and confidence are in.

## Estimation and accuracy

Benchmarks live in `docs/accuracy-benchmarks.md` and must stay ahead of catalog changes.

Dual layer:

1. **Rule baseline** — match catalog foods; scale by quantity; apply context modifiers (restaurant fat/sodium up, packaged closer to label).
2. **Personalization** — if the user has corrected this food in this context, prefer the learned portion and nutrients, weighted by correction count.

Unknown items do not fake precision. They return a wide range and a low confidence score.

## Privacy

Treat logs as sensitive health information.

- Default: no raw audio storage.
- Coach report serializer is allow-list based (structured fields only).
- Photo fallback stores a client reference/URL, not pixels, in v1 reports.
- Tests assert audio/photo binaries cannot appear in report JSON.

## Phased build

### Phase 1 — this slice

Domain + API + prototype web UI, covered by tests:

- Meal schema and fixtures
- Transcript parser and voice commands
- Rule-based estimator + context uncertainty
- Correction → personalization update
- Daily / weekly rollups
- Coach report (structured only)
- Offline queue + idempotent sync
- Text logging UI, day dashboard, coach report page

### Phase 2

- Siri Shortcut recipe that POSTs transcripts
- Photo attach as fallback (no barcode)
- Reminder banners when the day has no log
- CSV export
- Auth and multi-user coach/client linking

### Phase 3 — before public launch

- Native iOS client using the same API
- Broader catalog / better matching
- Goal-adaptive suggestions that are *not* a chat coach
- Hardening of encryption at rest and access control

## Testing strategy (from PRD)

CI uses transcripts and fixtures, not a microphone.

- Logging flow: add / edit / delete via transcript and text
- Estimation vs labeled meals in `docs/accuracy-benchmarks.md`
- Personalization converges after repeated corrections
- Coach reports omit audio/photo binaries
- Offline replay with the same `clientRequestId` does not duplicate

## Non-goals for Phase 1

Native App Store binary, live speech-to-text vendor integration, USDA full dump, production auth, and wearable import.
