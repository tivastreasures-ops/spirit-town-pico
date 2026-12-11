# Build 03 — Wii Balance Board: Requirements (draft)

**Update, Dec 1:** the gamepad path (B1.3) failed and the Director approved the WebHID path instead, which passed in `board-lab.html`. "Gamepad" in B2 below now reads "WebHID"; the adapter is `src/input/board.js`. The B2–B6 design is in `design.md` (DRAFT, awaiting the Director).

**Status:** DRAFT, Nov 30, 2026.
- **B1 (Input Lab):** approved by Kiro under the Director's standing instruction. The Director chose option **c** (submission prep first, then the board test).
- **B2–B6:** awaiting the B1 gate and Director approval.
- **Q3 (phone tilt):** unanswered. Kiro will **not** install drivers, pair devices or change any hardware or system settings. The Director does every hardware step.

**From `BUILD_ORDER.md`:** "Build 03 — Wii Balance Board integration: live seated/standing readings, calibration, navigation mapping, keyboard fallback, real recorded test. Windows sensor data was verified, not yet connected to game."

---

## 1. What is actually known (from `PROGRESS.md`)

- **[VERIFIED by the Director, Nov 23–26]** The board paired with Janky using `devicepairingwizard`. It connected to jfedor2's **Wii Balance Board HID Transmitter** (release r2026-11-10), which showed about 98 reports/s, four sensor readings, about 8.5–9 kg seated foot pressure, and directional outputs once "In use above" was lowered to 3 kg.
- **[NOT VERIFIED]** That the transmitter's output reaches a browser. `PROGRESS.md`: the app was "STOPPED, with no receiver configured; this does **not** prove gamepad forwarding." The research brief says it feeds jfedor2's `hid-forwarder` / `hid-router` ecosystem. Whether that needs extra hardware (for example a microcontroller acting as a USB receiver) is **unknown**.
- **[NOT VERIFIED]** Any working connection between the board and Spirit Town.

## 2. Conflicts for the Director

- **C1 — Order: tilt or board first?** The handoff and quick-start say **keyboard → phone tilt → board**. The newer `BUILD_ORDER.md` (which governs) puts the **board** at Build 03 and doesn't list tilt as its own build. Tilt is how most judges and phone players would play without a keyboard. This spec covers only the board. Do you want phone tilt added (it's small; see Q3)?
- **C2 — Deadline.** It is **Nov 30, late evening**. The internal target is a **complete submission by Dec 1**, and the wall is **Dec 4, 2:00 PM PT**. None of the submission items have started:
  - public GitHub repo with an MIT licence;
  - a live link (GitHub Pages);
  - a YouTube video under 3 minutes;
  - the Kiro write-up;
  - the pre-existing-art disclosure;
  - the Devpost entry.

  Publishing needs your explicit OK. See Q1.

## 3. Requirements

### B1 — Feasibility spike first [UNVERIFIED RISK]
1. Kiro SHALL add an **Input Lab** page (`input-lab.html`) that lists every gamepad the browser sees, with live axes and buttons. It reads only the standard Gamepad API and needs no install.
2. The Director SHALL run the transmitter as usual and open Input Lab.
3. **Gate:** IF the board appears as a gamepad with moving axes, THEN continue with B2–B6 on that path. Otherwise Kiro SHALL stop and report. The fallback paths (WebHID direct in Chrome/Edge, or an ESP32 or Raspberry Pi helper) each need their own approval.

### B2 — Board adapter [PROPOSED]
1. A new file, `src/input/board-gamepad.js`, SHALL return the same `{speed, lane, grab}` as the other adapters. The three existing input files and the game logic SHALL NOT change.
2. **Lean forward/back** → speed −1..+1. **Lean left/right** past a threshold → one lane step per lean; returning to centre re-arms the next step.
3. A grab SHALL be one clearly defined board action, chosen after the spike (for example a short, firm press, or the board's own button).
4. A **deadzone** SHALL ignore small shifts, so sitting still means cruise.

### B3 — Calibration [PROPOSED]
1. A calibration screen SHALL measure sitting still, then a lean each way. It stores the centre and range on the device.
2. Calibration SHALL be repeatable from the title screen.

### B4 — Keyboard and touch always work [APPROVED]
1. Keyboard and touch SHALL keep working with the board connected or not.
2. IF the board disconnects mid-ride, THEN the ride SHALL continue with no error, and a small "Board disconnected" note SHALL appear.

### B5 — Debug readout [PROPOSED]
1. The readout SHALL show the board's raw axes, the calibrated values, and whether the board is the active source.

### B6 — Recorded evidence [APPROVED]
1. The Director SHALL record a real seated session, showing the board and the screen together with the debug readout visible.
2. No document SHALL claim board support until that recording exists.

---

## 4. Questions for the Director

- **Q1 — What's next, given the deadline?** Pick one:
  - **a)** the Balance Board spike (this spec);
  - **b)** submission prep first: licence, README, write-up draft, and a list of steps for you to publish;
  - **c)** both, with submission prep first.

  Recommended: c. The board is the Resurrection story, but without a submitted entry it can't win.
- **Q2 — Input Lab:** may Kiro add the gamepad test page (B1)? It's small, needs no install, and changes nothing else.
- **Q3 — Phone tilt:** add it (steer by tilting the phone)? It needs the game served over https, which means publishing (see Q1).
