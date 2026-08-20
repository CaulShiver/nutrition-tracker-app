# Accuracy benchmarks

Define these bands before changing the estimator. They are acceptable deviation targets, not claims of laboratory precision. Coaching practice already treats restaurant food as highly uncertain (often 100–200% off a naive label) and packaged food as closer to ±20% (FDA labeling tolerance).

## How to read a band

For a labeled meal, the point estimate should land inside the band around ground-truth calories and each macro. If it cannot, the item must be marked unknown and return an explicit range instead of a confident point value.

`error = abs(estimate - truth) / truth`

## Context bands

| Context | Calorie error | Protein error | Notes |
| --- | --- | --- | --- |
| `packaged` | ≤ 0.20 | ≤ 0.15 | Prefer labeled catalog values |
| `home_cooked` | ≤ 0.25 | ≤ 0.20 | Oils and cooking loss are the usual miss |
| `mixed` | ≤ 0.35 | ≤ 0.25 | Blend of packaged + prepared |
| `restaurant` | ≤ 0.80 | ≤ 0.40 | Wide band is correct; do not fake precision |
| unknown food | n/a | n/a | Return range only; confidence ≤ 0.35 |

Restaurant meals should usually expose a **range** even when a catalog match exists. The point estimate is a midpoint, not a promise.

## Labeled fixtures (v1)

Ground truth is approximate kitchen/label data used in tests. Quantities are as logged, not as purchased.

| ID | Transcript | Context | kcal | P | C | F | Fiber | Sodium mg |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `breakfast-eggs-toast` | two scrambled eggs and a slice of whole wheat toast | home_cooked | 280 | 16 | 16 | 16 | 2 | 380 |
| `greek-yogurt-berries` | one cup greek yogurt with blueberries | packaged | 200 | 20 | 22 | 3 | 3 | 75 |
| `chicken-quinoa-bowl` | grilled chicken, quinoa, chickpeas, cucumber, feta | home_cooked | 620 | 48 | 55 | 22 | 11 | 720 |
| `protein-shake` | one scoop whey protein shake with water | packaged | 130 | 24 | 3 | 2 | 0 | 150 |
| `chipotle-chicken-bowl` | chicken bowl from Chipotle with rice, beans, salsa, cheese | restaurant | 780 | 45 | 70 | 30 | 14 | 1600 |
| `hot-dog-chips` | gas station hot dog and a small bag of chips | packaged | 520 | 14 | 42 | 32 | 3 | 1100 |
| `olive-oil-chicken` | chicken cooked in olive oil | home_cooked | 420 | 42 | 0 | 28 | 0 | 320 |

Unknown fixture:

| ID | Transcript | Expected |
| --- | --- | --- |
| `unknown-street-snack` | a mystery pastry from the train station | low confidence, wide kcal range, no fake catalog id |

## Personalization fixtures

Start from catalog defaults, apply corrections, and expect the next estimate for that user + food + context to move toward the corrected values.

1. User logs `two scrambled eggs` as 16 g protein.
2. User corrects protein to 18 g and quantity to 3 eggs.
3. Next `scrambled eggs` in `home_cooked` should use ~3 eggs / ~18 g protein as the prior, not the catalog 2-egg default.

## Report privacy fixtures

A meal ingested with `transcript` and `photoRef` must produce a coach report that:

- includes item names, quantities, context, estimates, confidence
- does not include raw audio fields
- does not include photo bytes
- may omit the raw transcript (client log keeps it; coach report does not)

## CI rule

Estimator tests fail the build if a labeled fixture falls outside its context band, or if an unknown fixture returns confidence > 0.35 or a missing range.
