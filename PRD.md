# Nutrition Tracking App PRD

## Problem Statement

Manual nutrition logging is burdensome, error-prone, and inconsistent. Users often skip logging because opening an app, searching foods, and entering portions takes too much effort. Coaches and nutritionists spend consultation time collecting data instead of providing strategy. Standardized logging tools fail to account for individual dietary context, cooking methods, brand differences, and real-world eating patterns, reducing the value of the data collected.

## Solution

Build a voice-first, AI-assisted nutrition logging system that minimizes manual input while maximizing personalization. The system captures meals through voice or lightweight inputs, estimates nutrients with context-aware intelligence, learns from user habits, and delivers actionable insights to both users and their coaches.

## User Stories

1. As a coached client, I want to log a meal hands-free so I can capture intake immediately without opening an app.
2. As a user, I want the system to recognize my usual foods and portions so I don't repeat full descriptions every meal.
3. As a user, I want to see my daily macro and micronutrient totals so I can understand my current nutritional state.
4. As a user, I want personalized adjustments based on my recent performance and goals so my nutrition adapts to my actual needs.
5. As a nutritionist, I want a pre-populated report of my client's intake so I can focus the session on strategy instead of data entry.
6. As a user, I want to correct an estimate when it's wrong so the system gets smarter over time.
7. As a user, I want to indicate whether food is home-cooked, restaurant, or packaged so calorie and macro estimates improve.
8. As a user, I want photo or text fallback when voice fails so logging never stops.
9. As a user, I want simple voice commands to add, edit, or delete entries so I stay in control without manual navigation.
10. As a coach, I want to flag adherence trends and outliers so I can intervene with targeted guidance.
11. As a user, I want my data private and secure so sensitive health information is protected.
12. As a user, I want the app to work offline so I can log meals without cellular or Wi-Fi.
13. As a user, I want reminders or prompts if I haven't logged so consistency improves.
14. As a user, I want multi-day and weekly summaries so I can see longer-term patterns.
15. As a nutritionist, I want to export client data so I can integrate it with other practice tools.

## Implementation Decisions

- Voice-first input model with text and photo fallbacks. Voice is the primary interface; other inputs exist only to reduce friction and cover failure cases.
- Context tags for food origin: home-cooked, restaurant, packaged, or mixed. These tags adjust estimation models and personalization weighting.
- Structured meal schema instead of free-form notes. Each meal entry captures time, voice transcript, parsed items, context tag, estimated macros/micros, confidence score, and source.
- Dual estimation layer: rule-based baseline plus personalized adjustments from historical data. Rules ensure minimum accuracy; personalization refines output over time.
- Coach-facing reports generated from structured data only. No raw voice audio is shared unless explicitly stored and consented.
- Correction loop is first-class. User corrections update personalization weights and improve future estimates for that food and context.
- Minimum viable platform: iOS with Siri Shortcuts bridge for fastest voice activation, backed by a lightweight API service.
- Accuracy targets defined by acceptable deviation bands, not exact matching. Unknown items return a range with explicit uncertainty.

## Testing Decisions

- Test external behavior: logging flow, estimate accuracy, personalization adjustments, report generation, and correction feedback loops.
- Test voice input through simulated transcripts and fallback inputs rather than live microphone testing in CI.
- Test estimation logic with known meals and labeled ground-truth nutrition data.
- Test personalization rules with synthetic user histories to verify adjustments converge toward target behavior.
- Test privacy boundaries: ensure raw audio is not leaked into reports or logs unless explicitly enabled.
- Test offline behavior: queued logs must sync without duplication or loss when connectivity returns.

## Out of Scope

- Full barcode scanning and grocery-level inventory management
- Real-time macronutrient coaching conversations inside the app
- Wearable biometric integration in the first release
- Multi-language voice recognition beyond the primary supported language
- Social features, sharing, or community feeds

## Further Notes

- Privacy model should treat nutrition data as sensitive health information by default.
- Early accuracy benchmarks should be defined before estimating engine work begins.
- Voice UX should prioritize speed over verbosity; confirmation should be optional or brief.
- The Apple Shortcuts workaround is valid for initial prototyping, but native integration should be planned before public launch.
