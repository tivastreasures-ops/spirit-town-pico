# Build 03 — Design, part B1 only: Input Lab (gamepad test page)

**Status:** approved by Kiro on Nov 30, 2026, under the Director's standing instruction ("Kiro may approve its own specs and tasks for … the gamepad test page"). **B2–B6** (board adapter, calibration and the rest) are **not** approved: they wait for the B1 gate and the Director.

## What it is

A separate page, `input-lab.html`, plus `src/ui/input-lab.js`. It doesn't load the game, so it can't break the ride.
- It shows every gamepad the browser can see, using only the standard Gamepad API: name, mapping, each axis as a live bar from −1 to +1, each button with its pressed state and value, and **updates per second** (counted from the gamepad's own timestamp).
- **Save a 10-second sample** downloads a JSON file of every reading. Sit still for a few seconds, then lean forward, back, left and right. The file shows the real ranges and noise, which calibration (B3) will need.
- It installs nothing, and needs no permission prompt, pairing or system change. The browser only shows gamepads after a button on one is pressed, or the device is moved. The page says so.

## Gate (B1.3)

- **Pass:** the board shows up while the jfedor2 transmitter is running, and at least one axis follows leaning.
- **Fail:** no gamepad appears, or it appears but nothing moves. Kiro reports, and the other paths (WebHID, ESP32, Raspberry Pi) each need the Director's approval.

## Not in B1

No game changes, no new adapter, and the three input files stay untouched.

## B1 result (Dec 1)

- **Gamepad path: failed.** The jfedor2 transmitter is the sending half of HID Forwarder and needs a separate Pico receiver ("Receiver IP not set"), so no gamepad ever reached the browser.
- **WebHID path: passed** (approved by the Director, Dec 1: "yes go on"). `board-lab.html` talked to the board directly: sensors started, calibration read, 99 readings/s for 15 s. Recording: `docs/board-tests/2026-12-01-board-test.json`. Toes/heels clear; left/right unclear because the old transmitter was still running and the leans did not follow the prompts. **Second recording pending.**

---

# Build 03 — Design, parts B2–B6: the board in the game (DRAFT, Dec 1, awaiting Director approval)

## Shape

```
board (Bluetooth) -> Windows -> Chrome/Edge WebHID -> src/input/wii-board.js   (protocol: start, calibration, kg)
                                                    -> src/input/board.js        (adapter: {speed, lane, grab, active})
                                                    -> InputManager.poll()        (unchanged)  -> ride
```

- **Two new files in `src/input/`.** `wii-board.js` is today's `src/ui/wii-board.js`, moved so the adapter and Board Lab share one copy (Board Lab's script tag changes; nothing else). `board.js` is the adapter. The three existing input files and `InputManager` stay byte-identical.
- **Pure mapping, tested without a board.** The adapter is split into `boardMapper(settings)`, a plain function from one reading `{kg[4], at}` to `{speed, lane step, active}`, and a thin layer that wires it to the live connection. Tests feed it made-up streams **and replay both real recordings**.

## Connecting (B2.0)

- A **"Connect Balance Board"** button on the title screen, shown only when the browser has WebHID (Chrome/Edge on desktop; hidden on phones and other browsers, so nobody sees a broken button).
- The first time, the browser shows its device list and the player picks the Nintendo device. After that, `navigator.hid.getDevices()` reconnects on page load **with no list**, as long as the board is on.
- WebHID needs a secure page, so the board works from the **GitHub Pages link**, not from double-clicking `index.html`. The title screen says so if opened from disk.
- The old jfedor2 transmitter must be closed (it can hold the board). The connect screen says so.
- **If the board is not in the browser's list**, the connect screen says: remove the board in Windows Bluetooth settings and pair it again (Win + R, `devicepairingwizard`, press the red sync button). The Director had to do this on Dec 1 before the third recording worked.

## Sit comfortably (B3)

- Straight after connecting (and from a "Re-centre board" button on the title screen): **"Sit comfortably with your feet on the board"** for 3 s. The average x, y becomes **the centre**. The first recording shows why this is needed: at rest the player sat at y = -0.54 (weight on the heels).
- Stored in localStorage with the inventory's safe pattern (blocked storage: works for the visit only).
- No "lean each way" step at first. Fixed sensitivity values (below) are simpler for a 15-second judge session; a sensitivity setting can come later if needed.

## Mapping, seated (B2)

All values are measured from the centre and live in `config.js` as `board: { ... }`. **Numbers marked (provisional) are set from the second recording.**

- **On the board:** total over **3 kg** (same as the transmitter setting). Under 3 kg: neutral, no lane changes, adapter inactive. Feet off the board never steers.
- **Speed (toes / heels):** y past a **dead zone of 0.10** maps smoothly to -1..+1, reaching full at **0.45**. Toes = faster, heels = slower. Smoothed over about 0.1 s so a twitch does not jerk the cart.
- **Lanes (lean left / right):** x past **0.22** steps **one** lane that way. The next step needs x back inside **0.10** first (so holding a lean never skips two lanes). That matches the keyboard's one-press-one-lane feel.
- **Where the numbers come from:** the third recording (Dec 1, 20:38). From the resting centre the Director reached left -0.55, right +0.37, toes +1.10, heels -0.60; 0.22 is 60 % of the weakest lean. Still-sitting noise was 0.03, far below every threshold.
- **Direction:** confirmed not mirrored by the third recording. `flipX` stays as a setting in case another board or seating differs.
- **Grab: automatic for board players.** While the board is the active input, anything that reaches the cart in your lane is collected, same timing window as a Space press. Seated players should not need a third movement. Needs one small, flagged change in `ride.js` (`autoGrab`, off unless the board is active); keyboard and touch keep Space/tap. The board's front button also counts as grab.
- Keyboard and touch keep working alongside the board; `InputManager` already merges them (strongest speed wins; any lane change wins).

## Disconnects and failures (B4)

- Board turns off, battery dies or Bluetooth drops: the adapter goes inactive (speed 0, lane kept), the ride continues, and a small **"Board disconnected; keys and touch still work"** note shows for a few seconds. Never an error, never a pause.
- Readings stop for more than 0.5 s without a disconnect event: treated the same way.
- WebHID missing or refused: the button explains and the game plays normally.

## Debug readout (B5)

With `?debug=1`: board connected or not, readings/s, total kg, raw x/y, x/y from the centre, and what the mapper decided (speed, last lane step, auto-grab on/off).

## Evidence (B6)

A recorded seated ride by the Director with the board and screen both visible and the debug readout on. Only after that may the README, write-up or Devpost say the game is played on the Balance Board.

## Not in Build 03

Rhythm Ride corner taps (Build 04), phone tilt, Wii Remote / Nunchuk, standing play.

## Questions for the Director

1. **Grab:** automatic collection in your lane for board players (recommended), or a deliberate action such as the front button only?
2. **Connect button on the title screen:** fine there, or somewhere else (for example under Settings)?
