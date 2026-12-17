# Spirit Town — ALL ART IS APPROVED (Director's ruling, Nov 29, 2026)

The Director has approved every art asset in this project as final production art. Nothing is "temporary" or "placeholder" any more, including everything under `assets/temp/`.

- Do not label any existing asset as temp, placeholder, stand-in or pending art in specs, docs or code comments. Update existing wording when you touch those files.
- Folder names like `assets/temp/` are historical. Use the files where they are; do not rename or move them unless asked.
- Provenance (unchanged): AI-generated (OpenAI ChatGPT image tools via the Librarian; ElevenLabs image and music models via Claude), Nov 2026, under the Director's instructions. Disclose as AI-generated / pre-existing work per contest rules. Per-file provenance may still be listed as pending verification; that is a paperwork note, NOT an art status.

## New approved assets (Nov 29) — `assets/approved-2026-11-29/`
- `cart/cart-rear-empty.png` — THE straight-on gameplay cart. True rear view: tall rear seat-back panel nearest the camera, glowing ghost emblem on its outside, gold scrolls, two amber corner lanterns, wheels. Transparent background. Use this for all straight-on riding. It replaces cart-front.png for gameplay.
- `cart/cart-rear-cat.png` — same cart with Cat Girl's head above the seat-back, one image (alternate).
- Passenger: draw `track-world/librarian-v2/cat-rear-sit.png` (or `cat-rear-reach-left/right/forward.png`) BEHIND `cart-rear-empty.png`, so her head and shoulders show above the seat-back.
- Side view / turns: `track-world/librarian-v2/cart-side-cat.png` (faces right). Three-quarter: `cart-34left-cat.png`, `cart-34right-cat.png`.
- `music/song-a.mp3` ("Moonlit Lullaby") and `music/song-b.mp3` ("Lantern Waltz") — ElevenLabs music, ~99.4 BPM, for the Rhythm Ride.
- `music/rhythm-charts.js` — beat-detected note charts for both songs (`window.SPIRIT_CHARTS = {a:{bpm,duration,notes:[{t,lane,k}]}, b:{...}}`; t = seconds into the song, lane 0-2, k = "lantern" or "spirit").

## Reference implementation
Claude's parallel build (`C:\Users\swing\Downloads\spirit-town-claude-build`) has both modes working: Lantern Ride (ends at the station after `rideLengthSec`, default 180) and Rhythm Ride (wisps arrive on the beat; Space in the right lane; Perfect/Good/Miss, combo, results). Read `src/game.js` (`startRhythm`, `_updateRhythm`) and `src/main.js`. Do NOT modify that folder.
