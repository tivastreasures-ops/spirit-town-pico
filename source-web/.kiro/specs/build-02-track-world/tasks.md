# Build 02, Part 1 — Tasks

**Status:** Approved by the Director Nov 27, 2026. All 14 tasks done Nov 28, 2026; awaiting the Director's gameplay review before any art is marked complete. See the Build 02 part 1 entry in `docs/PROGRESS.md` for what was and was not verified.
Each task ends with a check. If a check fails, Kiro fixes only that and re-runs the check before moving on. Kiro does not start the next task until the current one passes.

- [x] **1. Move the logic test into the project (no behaviour change)**
  - Create `tests/ride-logic.test.js` from the Build 01 test, with its 19 assertions unchanged.
  - Add the input-file SHA-256 check against the R1 baseline.
  - *Check:* `node tests/ride-logic.test.js` prints ALL PASSED. _(R1)_

- [x] **2. Config and seeded RNG**
  - Add `src/game/config.js` and `src/game/rng.js` and their script tags.
  - `ride.js` reads `CONFIG.grabWindow` and uses the RNG for the spawn lane. The values stay as in Build 01.
  - *Check:* tests pass, including the new grab-window check. A quick play feels the same as Build 01. _(R6, R14)_

- [x] **3. Tunnel and route logic (no drawing yet)**
  - In `ride.js`: arch scheduling, arrival lane check, cave/alt route, blends, the `active` flag and `forceReviewState`.
  - *Check:* all tunnel tests in design §8 (items 3–10) pass. _(R5.1–R5.4, R6)_

- [x] **4. Asset manifest, loader and loading gate**
  - Add `src/game/assets.js`, the title-screen loading line, the Start gate with its 10 s timeout, and `?placeholder=1`.
  - *Check:*
    - the console is clean over `file://` and over `http.server`;
    - Start is enabled once the core art loads;
    - temporarily renaming the path of one manifest entry (in code, never a source PNG) still lets the game run. _(R7)_

- [x] **5. Art mode: sky, ground and track palette**
  - Moon and mist sprites, recoloured hills and ground, recoloured lanes, with reduced motion respected.
  - *Check:* screenshots of art mode next to `?placeholder=1`. Lanes sit in the same place in both. _(R2, R3, D1)_

- [x] **6. Side scenery**
  - Add `src/game/scenery.js` and draw the main set far to near, mirrored on the right.
  - *Check:*
    - nothing is drawn between lane −0.55 and 2.55;
    - two runs look identical;
    - fps stays steady in the debug panel. _(R4)_

- [x] **7. Arch approach and tunnel cue**
  - The entrance arch in one lane, the placeholder arch fallback, and the HUD "Tunnel ahead" chip.
  - *Check:* the cue shows for at least 3 s at cruise, and the arch covers one lane while the other two stay visibly open. _(R5.1, R5.10, D2)_

- [x] **8. Cave interior**
  - Background, wall segments with depth cross-fades, overhead arch, ground edges, crystals, brackets, ceiling strip, exit portal and edge foreground.
  - *Check:*
    - lanes, lantern and cart are at full brightness;
    - the background is never darker than `#1a1040`;
    - no hard pops between wall sets. _(R5.5–R5.8)_

- [x] **9. Alternate route**
  - Cross-fade from the main scenery to the waterfall/cliff set, and back.
  - *Check:* collecting works there, and the route looks like a pleasant outdoor scene, not a "miss". _(R5.3, R5.9)_

- [x] **10. Cart and passenger slot**
  - Manifest entries default to `null`, and the placeholder cart is drawn.
  - *Check:* pointing the slot temporarily at an existing test image draws it with passengers behind the cart body. The change is reverted after, and no missing-file errors appear. _(R10)_

- [x] **11. GRAB hint setting**
  - Title button, saved choice, and "GRAB!" hidden when off.
  - *Check:*
    - the hint toggles on and off;
    - the choice survives a reload;
    - collecting works the same either way. _(R13)_

- [x] **12. Debug readout additions**
  - Rows for art counts, current route and worst frame time.
  - *Check:* all three values update during a ride. _(R7.6, R8)_

- [x] **13. Review screenshots**
  - Try headless Edge for `open`, `arch`, `cave`, `alt` and `exit` at 1920×1080 and 800×360. Save them to `docs/review/build-02/`.
  - *Check:* there are 10 images. If headless capture fails, Kiro gives the Director the list of `?review=` links instead. _(R11)_

- [x] **14. Records, then stop for Director review**
  - Update the `README_START_HERE.md` checks and flags, and add a dated `docs/PROGRESS.md` entry stating what was verified and what was not.
  - Re-run all tests and the input hash check.
  - *Check:* everything passes. Kiro reports to the Director and does **not** mark any art complete until the Director has reviewed it in gameplay. _(R9, R11.2, R12)_

**Not in these tasks:**
- pickups (Build 02, part 2);
- the difficulty picker;
- the station, bridges, curves and side view;
- new input devices;
- the Town and the Rhythm Ride;
- publishing anything.
