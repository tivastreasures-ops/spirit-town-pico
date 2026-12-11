# Spirit Town — Agreed Six Build Stages

The six-stage production chart is the planning sequence. **Nothing has yet been implemented in Kiro.** Complete small, playable stages; test and record each.

1. **Build 01 — Runnable foundation:** title, forward-facing cart, three lanes, keyboard/touch input, reusable input interface, debug display, placeholder Town and Rhythm routes; use placeholder artwork.
2. **Build 02 — Cart gameplay:** one route, lantern/key/gem pickups, feedback, scenery transitions; don't block on final track art.
3. **Build 03 — Wii Balance Board integration:** live seated/standing readings, calibration, navigation mapping, keyboard fallback, real recorded test. Windows sensor data was verified, **not yet connected to game**.
4. **Build 04 — Separate rhythm ride:** timed notes, clear feedback, replay and difficulty; hardware-specific multi-zone mappings only after physical validation.
5. **Build 05 — Spirit Town chapter:** arrival square, Ghost Girl, selected residents, noticeboard, immediate house access; restored lights, celebration and mysterious train arrival as ending.
6. **Build 06 — Polish and submission:** approved art replacement, original/licensed audio, accessibility tests, mobile/desktop QA, public repo + license + `.kiro`, under-3-minute demonstration, Kiro write-up and verified Devpost submission.

**Build 02 split (Director-approved, Nov 27, 2026):** Build 02 is done in two parts. **Part 1** covers track-world art, the optional one-lane tunnel and alternate route, cart and passenger slots, and the GRAB hint setting (spec: `.kiro/specs/build-02-track-world/`). **Part 2** covers the lantern, key and gem pickups with distinct functions. No other build is renumbered, and no feature is dropped.

**Reconciliation note:** The separately supplied emergency handoff lists a seven-stage alternative (rhythm and hardware later). The Director's recovered two production-flow graphics use **six stages**. This file records the requested six-stage sequence, with actual hardware integration unverified. Do not treat differing phase numbers as a decision to delete or merge features.
