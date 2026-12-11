# Build 03 â€” Tasks (B1 only)

**Status:** B1 approved by Kiro on Nov 30, 2026, under the Director's standing instruction. B2â€“B6 are not approved.

- [x] **B1.1** `input-lab.html` + `src/ui/input-lab.js`: live gamepads, axes, buttons, updates/s, and a 10-second JSON sample. *Check:* syntax check passes; page screenshot (no gamepad, headless).
- [x] **B1.2** **Director, hardware:** ran the transmitter with Input Lab. No gamepad appeared: the transmitter needs a separate Pico receiver. *(Dec 1)*
- [x] **B1.3** **Gate:** gamepad path failed; WebHID path approved by the Director and passed with `board-lab.html` (first recording, Dec 1, 20:28). B2â€“B6 design written (DRAFT).
- [x] **B1.4** **Director, hardware:** third Board Lab recording (Dec 1, 20:38), transmitter off, prompts followed. All four directions correct, not mirrored; numbers set in the design.

## B2â€“B6 (approved by the Director, Dec 1: "yes and yes" = start the build)

Built Dec 1 night (B2.1â€“B5.1, plus the Director's additions: Settings screen with music, collection sounds and re-centre; re-centre any time with C or the ride button). See `docs/PROGRESS.md`.

- [x] **B2.1** Move `src/ui/wii-board.js` to `src/input/wii-board.js`; Board Lab loads it from there. *Check:* tests and Board Lab still work.
- [x] **B2.2** `boardMapper` (pure): on-board threshold, centre, dead zone, speed curve and smoothing, lane step with re-arm, `flipX`. *Check:* tests with made-up streams; replay of both recordings gives left, right, faster and slower in the right order.
- [x] **B2.3** `src/input/board.js` adapter: live connection, `getDevices()` reconnect, `{speed, lane, grab, active}`. Front button = grab. *Check:* tests with a fake device.
- [x] **B2.4** `autoGrab` in `ride.js`, on only while the board is active. *Check:* tests: collects in lane without a grab press; keyboard-only rides unchanged.
- [x] **B2.5** Title screen: Connect Balance Board (WebHID only), the "use the web link" note on file://, close-the-transmitter note.
- [x] **B3.1** Sit-comfortably centring (3 s), saved safely; Re-centre button. *Check:* tests for saving and blocked storage.
- [x] **B4.1** Disconnect and stalled-readings handling, with the short note. *Check:* tests: ride keeps going, keys still work.
- [x] **B5.1** Debug readout rows for the board.
- [ ] **B6.1** **Director:** recorded seated ride with the debug readout on. Then, and only then, update the README and write-up.
