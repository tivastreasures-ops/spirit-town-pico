# Build 04 — Rhythm Ride: design (built Dec 2, 2026)

**Approval:** the Director, Dec 2: "Let's get the rhythm game done." Steering `rhythm-ride-decided-2026-12-02.md`: the Rhythm Ride is decided; art in `assets/rhythm-ride/`. Choices below marked *(Kiro)* were made by Kiro to get it built and are easy to change.

## What it is
A separate ride (the cart ride is unchanged): a cozy walk down the haunted hallway. Four coloured floorboards (amber, teal, pink, violet) run toward the moonlit window. Gems glide down them in time with the music; press the floorboard as a gem reaches the glowing line. No fail state, no penalty: a miss floats by quietly; results use kind words only.

## Modes
- **Tutorial:** main theme (Director, Dec 1), gentle chart: every other easy note (about 49 notes, ~1.15 s apart), with on-screen tips.
- **Quick Play:** main theme, 1 minute, Easy (97 notes) or Medium (193; there is no Hard for the theme).
- **Songs:** any of the 3 rags x 6 styles, Easy / Medium / Hard (tiers from the beat map). Easy is the default (seated players, music.md).

## Notes and floorboards
- Note times are the beat maps' own, copied unchanged into `src/game/beatmaps-data.js` by `tools/build-beatmaps.js` (so it also works from a double-clicked file). Each style uses its own map (swing timings differ).
- Floorboards are chosen by the game *(Kiro)*: seeded per song (same pattern every play), never the same floorboard three times running, and notes under 0.35 s apart stay on a neighbouring floorboard. Pitch is not used (music.md).
- Timing *(Kiro)*: within 0.08 s = "Lovely!", within 0.18 s = "Nice!" (0.22 s while the Balance Board is in use). `config.rhythm.offsetSec` shifts all notes for a device that feels early or late.

## Input (`src/input/rhythm-pads.js`, its own small contract; the cart ride's input files are unchanged)
- Keys: D F J K, 1-4, or the arrow keys (Left Down Up Right). Touch / mouse: tap the floorboard's column.
- Balance Board (seated) *(Kiro)*: press a corner. Floorboards left to right = left toes, left heel, right heel, right toes. A corner counts at 0.25 from the player's resting position and re-arms under 0.12 (`config.rhythm`). Uses the board's "sit comfortably" centre. **Not yet tried on the real board.**

## Art and drawing (`src/game/rhythm-render.js`)
Hallway fills the screen (cover fit), edges softly darkened (README advice). Floorboard tiles are drawn in perspective as the four pads at the glowing line; lit tile while pressed. Gems: gold, blue, pink heart, purple (12/1 art) per floorboard. Hallway and tiles (about 8 MB) load when the Rhythm Ride menu first opens; drawn shapes fill in meanwhile.

## Music clock (`src/game/rhythm-game.js`)
2 s "Get ready", then the song plays; the game clock follows the music's own position (re-synced if they drift over 40 ms). If a song cannot play, the ride still runs silently.

## Not in this build
Latency calibration screen, unlocks, saving best results, the Director's lantern-colour idea.
