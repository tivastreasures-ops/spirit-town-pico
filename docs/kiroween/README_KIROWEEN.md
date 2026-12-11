# Spirit Town — The Railway Lights

A cozy, whimsical game for **Kiroween 2026 (Resurrection category)**, built with **Kiro**.

It's 2:14 AM. Cat Girl can't sleep, and Ghost Girl drifts past her window: the lamp lights of Spirit Town are disappearing. You ride a little rail cart down a three-lane track, gathering lanterns, keys and gems, then dance down a haunted hallway in the Rhythm Ride. Gather enough and the railway station lights up again, and Spirit Town's First Visitor arrives. Nothing in this game punishes you: a missed lantern just floats by.

**Play:** https://tivastreasures-ops.github.io/spirit-town-board/ (desktop Chrome or Edge, or Android Chrome in landscape)

**Resurrection:** the featured controller is the original **Nintendo Wii Balance Board (RVL-WBC-01)**, played seated. It is **optional and experimental**: it works in desktop Chrome or Edge only (WebHID), and keyboard and touch always work as the fallback.

## How a first visit goes

1. **Title**, then a three-page **storybook** (skip any time) and Ghost Girl's 20-second **tutorial**. Both play on the first visit only; later they are under Story and How to Play in the menu.
2. **Cart Ride** (about 90 s): lanterns, keys and gems in three lanes. A tunnel arch appears in one lane: steer into it for the crystal cave, or stay out for the moonlit waterfall. Both routes are equal, and each has a key.
3. **Rhythm Ride**, Quick Play (about 1 min): glowing floorboards slide toward you; press that floorboard as it reaches the line. Each catch gives a gem or a lantern in its colour, and catching many gives rare star gems.
4. **The station lights up** once your saved totals reach 10 lanterns, 10 gems, 5 keys and 3 stars. A first cart ride plus a first Quick Play gets there when you catch most things. The station goes from dark to fully lit, the First Visitor arrives, and every song and menu item opens. Station in the menu replays it.

Spirit Town is still being built. More is coming.

*A note on the sky:* on the waterfall route you may see two moons. That's on purpose. Spirit Town sits between the living world and the spirit world, so it gets one moon from each.

## Controls

| Action | Keyboard | Touch (phone, landscape) | Balance Board (optional) |
| --- | --- | --- | --- |
| Cart: faster / slower | W / S or ↑ / ↓ | ▲ FASTER / ▼ SLOWER | toes / heels |
| Cart: change lane | A / D or ← / → | ◀ LEFT / ▶ RIGHT | lean left / right |
| Cart: grab | Space | GRAB | grabs by itself |
| Rhythm: press a floorboard | D F J K, 1–4, or the arrow keys | tap the floorboard | press a corner (left toes, left heel, right heel, right toes) |
| Menu | Esc | ◀ Menu | — |

The Balance Board help screen in the menu explains pairing (Windows Bluetooth, the red SYNC button) and connecting. Settings has music, sound effects, touch controls, re-centring the board, and a live input readout (also F3).

### Connect a Balance Board (Windows, desktop Chrome or Edge)

1. If the board is already listed in Windows Settings → Bluetooth & devices, remove it first.
2. Press **Win + R**, type `devicepairingwizard`, and press Enter. (This older pairing wizard works when the normal Bluetooth screen asks for a PIN.)
3. Open the battery cover on the board and press the small red **SYNC** button; the light blinks.
4. Pick the board in the wizard: it may show as **Nintendo RVL-WBC-01** or as a plain keyboard icon (both are the board). If it asks for a PIN, leave it blank and click Next. Wait for Windows to finish installing it.
5. Close any other app that uses the board (for example jfedor2's HID transmitter), because it can hold the connection.
6. Open the game from the live link (not from a file on disk, since WebHID needs a secure page), choose **Balance Board** in the menu and connect.
7. Sit comfortably with your feet on the board for 3 seconds while it learns your resting position, then lean to steer.

## Run it yourself

No install. Download the repo and double-click `index.html` (Chrome or Edge).
To test on a phone, serve the folder over Wi-Fi with `python -m http.server 8000 --bind 0.0.0.0` and open `http://<your-PC-address>:8000` on the phone.

Tests (Node, no packages): `node tests/ride-logic.test.js`

## How it's built

- Plain HTML, CSS and JavaScript with Canvas 2D. No build step, no dependencies, no backend.
- **One input interface.** Keyboard, touch and the Balance Board are separate adapters, all returning `{speed, lane, grab}`. The game never reads a device directly, and the tests check that the original input files stay byte-for-byte unchanged.
- The Balance Board is read directly in the browser over WebHID: the game decodes the board's own sensor reports, learns your resting position ("sit comfortably" for 3 seconds) and turns leans into lanes and speed.
- Rhythm Ride note times come from beat maps measured from each song's audio.
- Art comes from one manifest. A missing picture falls back to a drawn shape and a missing sound to a small code-made one, so the game never breaks.

## Built with Kiro

See [`docs/kiro-write-up.md`](docs/kiro-write-up.md). Specs, steering and build records are in [`.kiro/`](.kiro) and [`docs/`](docs) (`docs/PROGRESS.md` lists what was verified and what was not, build by build).

## Disclosure

- **Art:** AI-generated with OpenAI ChatGPT image tools and ElevenLabs image tools, under the creator's direction. Part of it predates this build.
- **Music:** the main theme and the pop, rock, country and K-pop rhythm tracks were generated with ElevenLabs Music. The piano, organ, swing and electro-swing rhythm tracks are arrangements of public-domain ragtime (Scott Joplin, James Scott) made with Claude from MIDI and sheet music.
- **Sound effects and voice:** generated with ElevenLabs. The tutorial video's lip sync was made with HeyGen. A few small sounds are made in code.

Details: [`docs/ART_DISCLOSURE.md`](docs/ART_DISCLOSURE.md).

## Licence

Code: MIT ([`LICENSE`](LICENSE)). For the art, music and sound, see the disclosure above.
