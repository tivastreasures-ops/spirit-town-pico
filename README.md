# Spirit Town — The Railway Lights (PICO port)

A cozy, whimsical rail-cart and rhythm game, ported to **PICO** headsets for the **PICO Space Program (Build with AI)**.

It's 2:14 AM. Cat Girl can't sleep, and Ghost Girl drifts past her window: the lamp lights of Spirit Town are disappearing. You ride a little rail cart down a three-lane track, gathering lanterns, keys and gems, then dance down a haunted hallway in the Rhythm Ride. Gather enough and the railway station lights up again, and Spirit Town's First Visitor arrives. Nothing in this game punishes you: a missed lantern just floats by.

This repo is a copy of the game first built for Kiroween 2026 ([tivastreasures-ops/spirit-town-board](https://github.com/tivastreasures-ops/spirit-town-board), commit `f9f3701`, Dec 4 2026). That repo stays unchanged; all PICO work happens here. The original README is kept in [`docs/kiroween/README_KIROWEEN.md`](docs/kiroween/README_KIROWEEN.md).

## What the PICO port adds

| Part | Where |
| --- | --- |
| **Android app (APK)** for PICO OS: a full-screen WebView that plays the game packed inside the APK. PICO OS shows it as a window you point at with the controller. No internet needed. | `android/` |
| **PICO controller input**: thumbstick, trigger, grips, A B X Y, d-pad and menu button, for the cart ride, the Rhythm Ride and the menus. Uses the same `{speed, lane, grab}` contract as keyboard and touch, so the ride code is unchanged. | `src/input/pico-controller.js` |
| **APK build script** with no Android Studio or Gradle | `tools/build-apk.sh` |
| **Tests** for the controller mapping | `tests/pico-controller.test.js` |

The three original input files (`input-interface.js`, `keyboard.js`, `touch.js`) are byte-for-byte unchanged; the original tests check their hashes.

## Install and play on PICO (or the PICO emulator)

1. Download `spirit-town-pico.apk` from this repo's **Releases** page.
2. Install it: `adb install -r spirit-town-pico.apk` (headset in developer mode, or the PICO emulator running).
3. Open **Spirit Town** from the app library. It opens as a landscape window.

## Controls

| Action | PICO controller | Keyboard | Touch / laser pointer |
| --- | --- | --- | --- |
| Cart: faster / slower | thumbstick forward / back (or d-pad up / down) | W / S or ↑ / ↓ | ▲ FASTER / ▼ SLOWER |
| Cart: change lane | thumbstick left / right, one lane per push (or d-pad) | A / D or ← / → | ◀ LEFT / ▶ RIGHT |
| Cart: grab | trigger, A or X | Space | GRAB |
| Rhythm: press a floorboard (left to right) | X, Y, A, B (or d-pad left, down, up, right) | D F J K, 1–4, or arrows | point at the floorboard and pull the trigger |
| Menus | thumbstick moves the highlight, A presses it; or point and pull the trigger | mouse / Enter | tap |
| Back / menu | menu or back button (B also works on menu screens) | Esc | ◀ Menu |

In the APK the controller's laser pointer and trigger work like a finger on a touch screen, so every on-screen button can also be pointed at and clicked.

## Run it in a browser

No install. Serve the folder (`python -m http.server 8000`) and open `http://localhost:8000` in Chrome or Edge. A game pad (for example an Xbox controller) uses the same controller mapping as the PICO controllers.

## Build the APK yourself

On Ubuntu or Debian (or WSL on Windows):

```
sudo apt-get install openjdk-17-jdk android-sdk-platform-23 android-sdk-build-tools dalvik-exchange zip
bash tools/build-apk.sh
```

The APK lands in `build/spirit-town-pico.apk`. The first run makes a test signing key in `build/`; keep it so later builds install over earlier ones.

## Tests

```
node tests/ride-logic.test.js
node tests/pico-controller.test.js
```

Both end with `ALL PASSED`.

## How it's built

- Plain HTML, CSS and JavaScript with Canvas 2D. No build step, no dependencies, no backend.
- **One input interface.** Keyboard, touch, the Wii Balance Board and now the PICO controllers are separate adapters, all returning `{speed, lane, grab}`.
- **Android wrapper.** One Java activity with a WebView. Game files are served from inside the APK at `https://appassets.androidplatform.net/`, with byte ranges so music and video can seek. Controller buttons and the thumbstick are passed into the game directly, because a WebView doesn't always show headset controllers to the browser Gamepad API.
- Built with AI: the game was built with Kiro (specs and steering in [`.kiro/`](.kiro)); the PICO port was built with Claude.

## Disclosure

- **Art:** AI-generated with OpenAI ChatGPT image tools and ElevenLabs image tools, under the creator's direction. Part of it predates this build.
- **Music:** the main theme and the pop, rock, country and K-pop rhythm tracks were generated with ElevenLabs Music. The piano, organ, swing and electro-swing rhythm tracks are arrangements of public-domain ragtime (Scott Joplin, James Scott) made with Claude from MIDI and sheet music.
- **Sound effects and voice:** generated with ElevenLabs. The tutorial video's lip sync was made with HeyGen. A few small sounds are made in code.

Details: [`docs/kiroween/ART_DISCLOSURE.md`](docs/kiroween/ART_DISCLOSURE.md).

## Licence

Code: MIT ([`LICENSE`](LICENSE)). For the art, music and sound, see the disclosure above.
