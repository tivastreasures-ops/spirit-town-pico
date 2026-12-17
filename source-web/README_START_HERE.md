# Spirit Town — Build 02 (track world, optional tunnel, lanterns, keys and gems)

> **Historical build notes from Nov 30, 2026.** For the current game, status and setup, read `README.md`.

**Status:** Build 01 was playtested by the Director on Nov 27, 2026. Build 02 parts 1 and 2 are implemented and were playtested on Nov 30. No art is marked complete until the Director signs off. No Balance Board integration exists. The public repo exists but is empty: Kiro made a local commit only and has pushed nothing (see `docs/PUBLISH_CHECKLIST.md`). The judge-facing overview is `README.md`.

## What Build 02, part 2 adds

| Feature | Where |
| --- | --- |
| Three pickups, grabbed the same way: **lantern** (temporary art from `assets/temp`), **key** (drawn shape until key art exists) and **gem** in four colours | `src/game/ride.js`, `src/game/render.js` |
| Its own sound for each type: lantern chime, gem sparkle, soft key arpeggio | `src/game/audio.js` |
| Mix: about 70 % lanterns, 25 % gems, 5 % keys. **One guaranteed key on every cave and every waterfall route.** | `pickups` in `src/game/config.js` |
| Never two pickups in one lane close together, so a grab is never ambiguous | `src/game/ride.js` |
| HUD counts for this ride: lanterns, keys, gems | `index.html`, `src/main.js` |
| Saved totals on this device, shown on the title screen, with **Clear saved items** (asks first) | `src/game/inventory.js` |

Future uses are recorded but **not built**: lanterns relight the railway at the end (Build 05), keys open the house (Build 05), and gems buy decorations (later). Nothing is spent or unlocked yet.

## What Build 02, part 1 adds

| Feature | Where |
| --- | --- |
| Track-world art: moon, mist, lamp posts, fences, blossom trees, flowers, rocks | `src/game/assets.js` (manifest), `src/game/scenery.js` (placement), `src/game/render.js` |
| Three lanes recoloured to match the art, running to the bottom of the screen | `src/game/render.js` |
| Optional tunnel. The arch sits in one lane, with a "Tunnel ahead" sign. Steer into it for the crystal cave; any other lane takes the moonlit waterfall/cliff route. No penalty either way. | `src/game/ride.js` (logic), `src/game/render.js` (drawing) |
| Ride settings. First tunnel about 10 s in, then every 15–25 s; nothing ends the ride. | `src/game/config.js` |
| Slot for the rear-view cart and passengers, filled in when the art arrives | `ST.MANIFEST.cart` in `src/game/assets.js` |
| GRAB hint on/off setting, remembered on this device | Title screen button |
| Debug readout rows: art loaded, current route, worst frame time | `src/ui/debug.js` |
| Automated tests (no install needed) | `tests/ride-logic.test.js` |
| Review screenshots | `tools/review-shots.ps1` → `docs/review/build-02/` |

The `{speed, lane, grab}` input files are unchanged; the tests check their SHA-256 hashes.

### URL options
- `index.html?placeholder=1`: the Build 01 look, with no art loaded. Use it for comparison.
- `index.html?touch=1`: shows the touch buttons on a desktop.
- `index.html?review=open` (also `arch`, `cave`, `alt`, `exit`, `pickups`): jumps straight to one moment and holds it still for screenshots. Add `&debug=1` to keep the debug panel.

### Run the tests
From the project folder in PowerShell:

```
node tests/ride-logic.test.js
```

The last line should read `ALL PASSED`.

## What Build 01 contains

| Requirement | Where |
| --- | --- |
| Title and start screen | `index.html` (`#screen-title`), `src/main.js` |
| Forward-facing cart, three visible lanes, placeholder geometry | `src/game/render.js` (Canvas 2D, no artwork files) |
| Keyboard controls | `src/input/keyboard.js` |
| Touchscreen controls | `src/input/touch.js` + on-screen buttons in `index.html` |
| One controller-independent input interface `{speed, lane, grab}` | `src/input/input-interface.js` (`InputManager`) |
| Visible input-debug readout | `src/ui/debug.js` (top-left panel, F3 toggles) |
| Simple collectible with feedback | `src/game/ride.js` (lantern, glow, "GRAB!", sparkle burst, "+1 Lantern!", chime from `src/game/audio.js`) |
| Labeled placeholder: Town | `#screen-town` (states the immediate house-access rule) |
| Labeled placeholder: separate Rhythm Ride | `#screen-rhythm` (states it does not replace the cart ride) |

Stack: plain HTML, CSS and JavaScript with Canvas 2D. There is no build step, no dependencies and no backend. Scripts are classic `<script>` tags, not modules, so `index.html` also runs when opened straight from disk. Three.js was not used in Build 01; whether to adopt it stays an open decision for Gate 1.

The ride logic never reads a device. Each device is a separate adapter returning `{speed, lane, grab}`:
- `speed`: -1 (slower) to +1 (faster), 0 = cruise
- `lane`: 0 left, 1 middle, 2 right
- `grab`: true while held, or once after a quick tap

Later adapters (phone tilt, Balance Board) plug into `InputManager.register()` without changing `src/game/`.

## Run on Windows

### Option A — no install (desktop only)
1. Open File Explorer at this folder.
2. Double-click `index.html`. It opens in your default browser. Chrome or Edge is recommended.

### Option B — local server (needed for phone testing)
Python 3.12 is already installed on Janky.
1. Open PowerShell in this folder: in File Explorer, Shift + right-click the folder background, then choose **Open PowerShell window here**.
2. Run: `python -m http.server 8000`
3. On the PC, open `http://localhost:8000`.
4. Stop the server with Ctrl+C.

### Android phone on the same Wi-Fi
1. Run Option B with `python -m http.server 8000 --bind 0.0.0.0`.
2. Find the PC's address: run `ipconfig` and note the **IPv4 Address** (for example `192.168.1.20`).
3. On the phone, open Chrome and go to `http://192.168.1.20:8000`.
4. If Windows Firewall asks whether to allow Python, that is a network permission change. Allow **Private networks** only if you choose to.
5. Turn the phone to landscape.

Phone tilt is not part of Build 01. Tilt will later need an https address.

### Test touch controls on a desktop
Open `index.html?touch=1`, or press the **Touch controls** button on the title screen until it reads `on`. The on-screen buttons also work with a mouse.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Faster | W / Up | ▲ FASTER (hold) |
| Slower | S / Down | ▼ SLOWER (hold) |
| Change lane | A / Left, D / Right (one lane per press) | ◀ LEFT / ▶ RIGHT |
| Grab | Space | GRAB |
| Start ride | Enter or **Start Cart Ride** | tap **Start Cart Ride** |
| Back to menu | Esc | ◀ Menu |
| Debug readout | F3 or **Debug** button | **Debug** button |

## Build 01 acceptance checklist (Director test)

1. **Title:** opening `index.html` shows "Spirit Town" with the buttons Start Cart Ride, Town (placeholder) and Rhythm Ride (placeholder). There are no console errors (F12 → Console).
2. **Track:** after Start, three lanes of rails labelled LEFT / MIDDLE / RIGHT run toward the horizon, the cart sits in the middle lane, and the ties scroll toward the player.
3. **Keyboard lane:** each press of A or D moves exactly one lane. The cart stops at lane 0 and lane 2. The debug `lane` value matches the cart.
4. **Keyboard speed:** holding W shows debug `speed` 1.00 and the track scrolls faster. Holding S shows -1.00 and it scrolls slower but never stops. Releasing shows 0.00.
5. **Grab:** debug `grab` reads `true` while Space is held.
6. **Collectible:** a glowing lantern appears in one lane and approaches. When it is near and in your lane, "GRAB!" shows. Pressing grab then gives a sparkle burst, "+1 Lantern!", a chime, and the HUD count goes up by 1.
7. **No punishment:** grabbing at nothing shows a soft hint only. A missed lantern disappears quietly and a new one appears.
8. **Touch:** on an Android phone (or `?touch=1`), the buttons do the same as steps 3–6, and two buttons can be held at once (for example FASTER + GRAB). The page does not scroll or zoom.
9. **Debug:** the `sources` row shows `keyboard` or `touch` depending on which device was used. F3 hides and shows the panel.
10. **Town placeholder:** it is clearly labelled PLACEHOLDER and states that the house is enterable immediately on arrival and that the ending is a return home.
11. **Rhythm placeholder:** it is clearly labelled PLACEHOLDER and states that it is a separate ride that does not replace the cart journey.
12. **Layout:** the game is usable in desktop Chrome/Edge at any window size and in landscape on the phone. Menus scroll if the screen is short.
13. **No board required:** everything above works with no Balance Board, driver or helper app.

Checks 1–13 still apply in Build 02. In check 2, the lanes are now recoloured and drawn with art.

## Build 02, part 1 checklist (Director test)

14. **Loading:** the title screen briefly shows "Loading art…", then Start becomes clickable. There are no console errors (F12 → Console).
15. **Art:** the ride shows the moon, drifting mist, lamp posts, fences, blossom trees and flowers. None of it covers the three lanes, the lantern or the cart.
16. **Tunnel sign:** about 1 s into the ride, a gold "Tunnel ahead: … lane" sign appears, and an arch comes down that lane.
17. **Cave:** steer into the arch's lane. The ride fades into the crystal cave. The lanes, lantern and cart stay bright, and the moon-portal exit grows as the cave ends. You can still change lanes and collect.
18. **Alternate route:** on the next tunnel, stay in a different lane. The ride fades to waterfalls and cliffs. Nothing is lost: the lantern count, speed and lane are unchanged.
19. **GRAB hint:** turn **GRAB hint** off on the title screen. "GRAB!" no longer appears, but collecting still works. The setting is remembered after a reload.
20. **Placeholder mode:** `index.html?placeholder=1` looks like Build 01, with a simple outlined arch and a purple tint for tunnels.
21. **Smoothness (R8):** with debug on, ride for 60 s including one cave and one alternate route. `fps` should stay at 50 or above and `worst 5s` at 100 ms or below. Check this on Janky and on the S23.

## Build 02, part 2 checklist (Director test)

22. **Pickups:** lanterns, keys (a gold drawn key) and gems in four colours come down the lanes. Each has its own glow, floating text ("+1 Lantern!", "+1 Key!", "+1 Gem!") and sound. `index.html?review=pickups` shows them all at once.
23. **HUD:** the three counts at the top right go up the moment you collect.
24. **Route keys:** every cave and every waterfall route brings one key down a lane. At cruise speed it reaches you about 80 % of the way through the route.
25. **Saved:** the title screen shows "Saved: … lanterns · … keys · … gems". The totals are still there after closing and reopening the page. **Clear saved items** asks "Are you sure?" first, and only clears if you say yes.

## Files

- `docs/` — planning documents, unchanged except for dated entries appended to `PROGRESS.md`, `ASSET_INVENTORY.md` and `BUILD_ORDER.md`. Review screenshots are in `docs/review/build-02/`.
- `assets/` — artwork. Source PNGs are untouched. Build 02 reads 29 files from `assets/track-world/` (listed in `src/game/assets.js`). `assets/references` is never a production sprite source.
- `.kiro/specs/build-02-track-world/` — the approved requirements, design and task list.
- `index.html`, `styles.css`, `src/` — game code. `tests/` holds the automated tests; `tools/` holds the screenshot script.
