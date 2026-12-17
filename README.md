# Spirit Town for PICO

Spirit Town: The Railway Lights is a cozy, whimsical haunted rail-cart game. It's 2:14 AM, Cat Girl can't sleep, and Ghost Girl drifts past her window: the lamp lights of Spirit Town are disappearing. You ride a little rail cart down a three-lane track gathering lanterns, keys and gems, then dance down a haunted hallway in the Rhythm Ride. Gather enough and the railway station lights up again. Nothing in this game punishes you: a missed lantern just floats by.

This repository is its native PICO port, built with the **PICO Spatial SDK (Kotlin)**. The original is the creator's Kiroween 2026 web game ([spirit-town-board](https://github.com/tivastreasures-ops/spirit-town-board)).

## What you play

- **The Cart Ride, in 3D around you** (a PICO Stage). You ride just behind the cart with Cat Girl in it; the three-lane track runs ahead to the horizon under the night sky. Lamp posts, stone fences, blossom trees, lanterns, gems and keys stand in the world as her art. A tunnel arch appears in one lane: steer into it for the crystal cave, or stay out for the moonlit waterfall route. Both are equal and each has a key. Ghost Girl floats beside the track and cheers; a counts board floats above it.
- **The Rhythm Ride** (in the game window): glowing floorboards slide down the haunted hallway toward you; press each as it reaches the glowing line for a gem or lantern in its colour. Tutorial, Quick Play, and three ragtime songs in up to eight styles at three levels.
- **The story** told with her storybook pages and the Princess narration, the **station lighting up** with the First Visitor, the **station picker** (choose the route and lantern colour), saved collection, settings.
- **The first-time path** plays by itself: story, a first cart ride with Ghost Girl explaining the controls, story, Quick Play, then the station lights up.

## Controls

| Action | PICO controllers | Hands, or pointing at the window |
| --- | --- | --- |
| Cart: faster / slower | thumbstick up / down | ▲ Faster / ▼ Slower |
| Cart: change lane | thumbstick left / right (one lane per push) | ◀ Left / Right ▶ |
| Cart: grab | trigger (or grip, A, X) | GRAB |
| Rhythm: press a floorboard | Y, X (left) and A, B (right) | point at the floorboard and pinch or pull the trigger |
| Menus | point and pull the trigger | look or point, then pinch |

Controllers are read with the Spatial SDK's `ControllerTrackingProvider`; every window button has a stable name (for example `btn_cart`, `btn_grab`, `pad_2`) so `pico-cli` can press it in automated tests.

## Testing on the PICO emulator or a headset

1. Install the PICO emulator and the PICO CLI (Node 20 or newer): `npm install -g @picoxr/pico-cli`, then `pico-cli setup`.
2. Start the emulator: `pico-cli emulator start`.
3. Get the APK: open the **Actions** tab, then the newest **Build PICO APK** run, and download **spirit-town-pico-apk**. It holds `SpiritTown-PICO.apk`.
4. Install and open it: `pico-cli app install SpiritTown-PICO.apk`, then open **Spirit Town** from the app library.
5. Press **Start**. A fresh save plays the story, then the first cart ride (45 s) opens around you. Steer with the thumbstick, grab with the trigger. Then the story continues into a Quick Play, and the station lights up once the totals are reached (10 lanterns, 10 gems, 5 keys, 3 stars).

Progress is saved on the device. **Settings > Clear saved items** starts over.

## Building

- **On GitHub:** every push runs `.github/workflows/build-apk.yml`. It runs the rules tests and builds the APK, so no strong computer is needed.
- **On a computer:** Android SDK (API 35) and JDK 17. `./gradlew -p core test` for the rules tests, `./gradlew :app:assembleRelease` for the APK.

## Layout

| Folder | What it holds |
| --- | --- |
| `core/` | The game rules in plain Kotlin, ported line by line from the web game (ride, scenery, Rhythm Ride, station unlock, saving). The tests replay inputs recorded from the original JavaScript (`tools/make-golden.js`) and check the Kotlin plays identically. |
| `app/` | The PICO app: the 3D Cart Ride Stage, the game window, controllers, sound |
| `assets/` | Her art, music, voices and sound effects, packed into the APK as they are. `assets/models/` takes 3D models that replace the flat pictures. |
| `source-web/` | The web version (Kiroween build plus the Dec 11 Android wrapper). The Dec 11 wrapper build, exactly as it was, is commit `5838b32` in this repo's history. |

## Built with

PICO Spatial SDK 6.3.4, Kotlin 2.1.20 and Jetpack Compose. Art: AI-generated with OpenAI ChatGPT image tools and ElevenLabs image tools under the creator's direction. Music: ElevenLabs Music, plus public-domain ragtime (Scott Joplin, James Scott) arranged with Claude. Sound effects and voice: ElevenLabs. Ported with help from Claude (Anthropic). Details: `source-web/docs/kiroween/ART_DISCLOSURE.md`.

## Licence

Code: MIT ([`LICENSE`](LICENSE)). For the art, music and sound, see the disclosure above.
