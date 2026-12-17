# Build 02, Part 2 — Tasks

**Status:** Go-ahead given Nov 29. Tasks 1–6 and 8–10 are done and checked. **Task 7 (sounds) is written but not heard:** it needs the Director's ears. Waiting for the Director's gameplay review.

**How checks were verified (Nov 29):** the shell returns output only for instant commands, so each test run writes a tag and a time to `tests/last-run.txt`, and Kiro read that file.
- **Final run:** tag `p2b-final` at 2026-11-29 22:36:06, **88 passed, 0 failed**.
- **Syntax check:** tag `syn1`, all 13 script files passed.
- **Screenshots:** the 21:03 retake; Kiro opened and looked at the images.

**Shell rule (Director, Nov 28):** no check counts as passed unless the command actually ran and returned a result. If the shell is still broken, Kiro writes the code and the tests, marks each check **"written, not run"**, and lists the commands for the Director.

- [x] **1. Config and compatibility layer**
  - Add the `pickups` block to `config.js`.
  - In `ride.js`, turn `collectible` into a getter/setter over a new `pickups` list. Behaviour is unchanged.
  - *Check:* all 58 existing tests pass. _(P1)_

- [x] **2. Typed spawning and the lane-gap rule**
  - Weighted type and colour from the seeded RNG; never two pickups in the same lane within `minLaneGap`.
  - *Check:* the mix test (10,000 spawns, ±3 %) and the 200-seed lane-gap sweep. _(P2.5, P3.1)_

- [x] **3. Grab and typed events**
  - Collect the nearest pickup in the lane; counts by type and colour; events and floating text.
  - *Check:* each-type tests and the no-penalty test. _(P2.1–P2.4, P3.3)_

- [x] **4. Route key**
  - One guaranteed key on every cave and waterfall route.
  - *Check:* 20 simulated routes give exactly one key each. _(P3.2)_

- [x] **5. Inventory and saving**
  - Add `inventory.js`: load, add, clear, and the fallback when storage is unavailable.
  - *Check:* fake-storage tests (reload, corrupt data, unavailable, clear). _(P5)_

- [x] **6. Art manifest and drawing**
  - The `pickups` and `ui` groups load before Start.
  - Draw the lantern sprite (temp), the four gems, a drawn key and the fallback shapes; the GRAB hint applies to all three.
  - *Check:* `?review=pickups` shows all three types. A missing file falls back to a shape with no console error. _(P2.2, P7)_

- [ ] **7. Sounds** (written; needs the Director to listen)
  - Lantern chime, gem sparkle and key arpeggio, each with peak gain ≤ 0.12.
  - *Check:* by ear, in the browser. _(P2.3)_

- [x] **8. HUD and title screen**
  - Three count chips; the saved-totals line; "Clear saved items" with an "Are you sure?" confirm.
  - *Check:* counts update on collect; totals survive a reload; clearing asks first. _(P4, P5)_

- [x] **9. Review screenshots**
  - `?review=pickups` and `?review=open` at 1920×1080 and 800×360. Retake the part 1 shots that went stale after the spacing change.
  - *Check:* the files exist in `docs/review/build-02/`. _(P8.2)_

- [x] **10. Records, then stop for Director review**
  - README checks 22–25, a dated PROGRESS entry stating what was verified and what was not, and `ASSET_CHECKLIST.md` updated.
  - *Check:* all tests and the input-hash check have actually been run. _(P8.3)_

**Not in these tasks:**
- spending or unlocking with pickups;
- choosing a lantern colour before the ride;
- the difficulty picker;
- the rear-view cart and passengers;
- the Town and the Rhythm Ride;
- publishing anything.
