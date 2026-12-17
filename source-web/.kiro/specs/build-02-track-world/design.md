# Build 02, Part 1 — Track World Art and Optional Tunnel: Design

**Status:** DRAFT, Nov 27, 2026. Awaiting Director approval together with `tasks.md`. No code is written until both are approved.
**Implements:** `requirements.md` v3 (approved Nov 27, 2026).

---

## 1. Approach in one paragraph

The game keeps Build 01's structure, its perspective maths (`proj(lane, z)`) and its gameplay geometry. Three kinds of change are made:
- **Game logic** gains tunnel and route state, a config object and a seeded random generator. It still only receives `{speed, lane, grab}`.
- **A new asset loader** reads one manifest and reports what loaded. Anything missing falls back to Build 01 shapes.
- **The renderer** gains an "art mode" that draws your sprites on top of the same geometry. `?placeholder=1` keeps the exact Build 01 look.

There is no build step and no new dependency, and the game still runs from a double-click.

## 2. Files

| File | Change | Requirements |
| --- | --- | --- |
| `src/input/*.js` (3 files) | **Not touched.** Checked by SHA-256 in the test. | R1 |
| `src/game/config.js` | **New.** Defaults merged with `window.SPIRIT_CONFIG`. | R6, R14 |
| `src/game/rng.js` | **New.** Small seeded random generator (mulberry32). | R4.3, D2 |
| `src/game/ride.js` | Tunnel/route state; grab window and spawn lane taken from config and the RNG. | R5, R6, R14 |
| `src/game/scenery.js` | **New.** Pure data: seeded placement of side props. Reads no images. | R4, R5.9 |
| `src/game/assets.js` | **New.** Manifest plus loader with progress and fallback. | R7, R10 |
| `src/game/render.js` | Art mode added; the Build 01 drawing code is kept as the fallback. | R2–R5, R10, R13 |
| `src/ui/debug.js` | Three more rows: art, route, worst frame. | R7.6 |
| `src/main.js` | Loading gate, settings, HUD tunnel cue, review hook, passes `active` to the ride. | R5.10, R7, R11, R13 |
| `index.html`, `styles.css` | New script tags, GRAB hint button, loading line, debug rows, HUD chip. | R7, R13 |
| `tests/ride-logic.test.js` | **New in project.** The Build 01 test moves here unchanged, plus new checks. | R1.3, all logic |
| `README_START_HERE.md`, `docs/PROGRESS.md` | New flags, new checks, status entry. | R12 |

Script order in `index.html`:
1. `input-interface`
2. `keyboard`
3. `touch`
4. `config`
5. `rng`
6. `scenery`
7. `assets`
8. `ride`
9. `render`
10. `audio`
11. `debug`
12. `main`

## 3. Config (`src/game/config.js`)

```js
ST.CONFIG = Object.assign({
  // Not decided yet: null = not enforced (R6). Build 02 never ends the ride.
  rideLength: null, tunnelCount: null, collectGoal: null, endCondition: null,
  // Tunnels (starting values approved Nov 27; easy to change)
  tunnelEnabled: true,
  firstTunnelSec: 10,      // arch reaches the cart this many seconds in, at cruise speed
  tunnelGapSec: [15, 25],  // end of one route -> next arch arrives, at cruise speed
  tunnelLane: 'random',    // or 0, 1, 2
  routeSec: 12,            // length of cave / alternate route, at cruise speed
  fadeSec: 0.6,            // route cross-fade (must stay >= 0.5)
  // Grabbing (unchanged from Build 01; difficulty settings will set this later)
  grabWindow: { near: -1, far: 7 },
  seed: 1
}, window.SPIRIT_CONFIG || {});
```

"Seconds at cruise" is converted to world distance as `sec × BASE_SPEED` (8 units/s). Tunnels therefore come sooner when the player rides faster, and the timing stays tied to the track rather than the clock.

## 4. Ride logic (`src/game/ride.js`)

New state added in `reset()`:

| Field | Meaning |
| --- | --- |
| `rng` | Seeded from `CONFIG.seed`. Used for the collectible spawn lane and the arch lane. |
| `arch` | `null`, or `{ lane, z }` while an arch approaches. |
| `untilArch` | Distance until the next arch should reach the cart. Starts at `firstTunnelSec × 8`. |
| `route` | `'open'`, `'cave'` or `'alt'`. |
| `routeLeft`, `routeLen` | Distance left on the current cave or alternate route. |
| `caveBlend`, `altBlend` | 0..1. Eased toward their target over `fadeSec` in **real time**, so a fade is always at least 0.5 s even at top speed (R5.5). |
| `tunnelsDone` | Count, checked against `tunnelCount` when that isn't null. |

`update(dt, input, active = true)`. `main.js` passes `false` behind menus, so no tunnels appear on the title screen. The Build 01 test calls with two arguments and is unaffected.

Each frame, after the existing movement step:

1. **Schedule.** IF `active`, tunnels are enabled, `route === 'open'`, there's no arch, and the tunnel count isn't used up: subtract `step` from `untilArch`. WHEN `untilArch <= SPAWN_Z` (70), spawn `arch = { lane, z: untilArch }`. The lane is either the configured lane or an RNG pick. The arch is spawned at its remaining distance so it arrives exactly on schedule.
2. **Arrival.** Move the arch by `-step`. WHEN `arch.z <= 0`, set `route = (arch.lane === this.lane) ? 'cave' : 'alt'`, set `routeLeft = routeLen = routeSec × 8`, and clear the arch. Score, speed and lane are left exactly as they were (R5.3).
3. **Route.** WHILE the route isn't open, subtract `step` from `routeLeft`. WHEN it reaches 0, set `route = 'open'`, increment `tunnelsDone`, and set `untilArch` to an RNG pick within `tunnelGapSec × 8`.
4. **Blends.** Ease `caveBlend` and `altBlend` toward 1 or 0 by `dt / fadeSec`.

Collectibles, grabbing and lane changes run unchanged on every route (R5.4). The grab window reads `CONFIG.grabWindow` (R14). `routeProgress` (0..1) is a getter used only for the exit portal.

**Review hook (R11 only):** `ride.forceReviewState(name)` sets one of `open`, `arch`, `cave`, `alt` or `exit` directly. It is called only from `main.js`, when the URL has `?review=…`.

## 5. Asset manifest and loader (`src/game/assets.js`)

```js
ST.MANIFEST = {
  core:   { moon: 'assets/track-world/moon-night-sky.png', mist: '…/cloud-mist.png',
            lamp: '…/lamp-post-curved-v2.png', fence: '…/fence-stone-rail-v2.png',
            tree: '…/tree-blossom-twin.png', bush: '…/bush-flowers.png',
            flowers: '…/flower-clump.png', rocks: '…/rocks-moss.png' },            // 8 files, 593 KB
  tunnel: { entrance: '…/tunnel/layers/tunnel-entrance.png', exit: '…/layers/tunnel-exit.png',
            fgLeft: '…/layers/tunnel-fg-left.png', fgRight: '…/layers/tunnel-fg-right.png',
            wallLNear/Mid/Far, wallRNear/Mid/Far: '…/pieces/cavewall-*.png',
            arch: '…/pieces/cave-arch-overhead.png', ceiling: '…/pieces/cave-ceiling-strip.png',
            groundL/groundR: '…/pieces/cave-ground-*.png', crystal: '…/pieces/cave-crystal.png',
            bracket: '…/pieces/cave-lantern-bracket.png' },                       // 16 files, 3,397 KB
  alt:    { waterfall, splash, cliffWide, cliffTall, treeMoon: '…/tunnel/pieces/*.png' }, // 5 files, 564 KB
  cart:   { body: null, passengers: [null, null],                                 // R10: null until the Librarian's art arrives
            passengerOffsets: [{ x: -0.18, y: -0.55, w: 0.42 }, { x: 0.18, y: -0.55, w: 0.42 }] }
};
```

- `ST.Assets.load(group, onProgress)` creates `Image()` objects and resolves when every one has loaded or failed. It never rejects.
- `ST.Assets.get(key)` returns the image only if `complete && naturalWidth > 0`, otherwise `null`. Every draw call checks this, so a missing file means the placeholder is drawn (R7.3).
- Each layer file is loaded once, under one key. The duplicate copies in `pieces/`, the source sheets and `_to_delete/` are never requested (R7.1).
- **Load order:** core first. Start is enabled when core finishes, or after a 10 s timeout. The tunnel and alternate-route groups then load in the background (R7.2).
- IF a tunnel is due and the tunnel group isn't ready, THEN the placeholder arch and cave tint are drawn. Gameplay is identical either way.
- With `?placeholder=1`, nothing is loaded and the renderer stays in Build 01 mode (R7.4).
- `Image()` drawing works from `file://` in Chrome and Edge. The game never reads pixels back, so the canvas isn't blocked by security rules (R7.5).

## 6. Renderer (`src/game/render.js`)

`new Renderer(canvas, { assets, artMode, reducedMotion })`. `draw(ride, t, { grabHint })`.

Draw order, back to front. "Placeholder" means the Build 01 drawing code, kept as is.

| # | Layer | Art mode | Placeholder / fallback |
| --- | --- | --- | --- |
| 1 | Sky | Same gradient and stars. `moon` sprite in place of the drawn moon. Two `mist` sprites drifting at most 0.015 × width px/s (0 under reduced motion). | Build 01 sky |
| 2 | Hills, ground | Recoloured to the art palette (deep violet). | Build 01 |
| 3 | Cave (alpha = `caveBlend`) | See §6.1. | Fill `#1a1040` at 0.6 alpha |
| 4 | Track | Per-lane bed `#3b2a6e`, wood ties `#a8673f`, lavender rails `#d9c8ff`, gold highlight on the current lane. Same positions and scroll as Build 01 (D1, R2.5). | Build 01 colours |
| 5 | Side scenery (alpha = `1 − max(caveBlend, altBlend)`) and alternate route (alpha = `altBlend`) | See §6.2. | Build 01 lamp posts |
| 6 | Arch approaching | `entrance` drawn at `proj(arch.lane, arch.z)`. Width = 1.3 × lane spacing × scale, aspect kept, bottom on the track. Fades in over its first 5 units. | Stroked arch outline in that lane |
| 7 | Collectible | Build 01 lantern. "GRAB!" only when `grabHint` is on (R13). | Same |
| 8 | Cart slot | §6.3 | Build 01 cart |
| 9 | Cave foreground (alpha = `caveBlend × 0.9`) | `fgLeft` / `fgRight` at the bottom corners. Width = `min(0.15 × w, space outside the outer lane)`, so they never cover a lane (R5.8). | None |
| 10 | Effects | Build 01 sparks and floating text | Same |

The lanes, collectible and cart (layers 4, 7, 8) are drawn after the cave layer and are never dimmed, so they stay at full brightness in the cave (R5.5).

### 6.1 Cave interior (method adapted from the reference build)

- **Background:** `#1a1040` fill with a soft radial glow at the horizon. The glow's size grows with `routeProgress`, and the `exit` sprite at the horizon grows from 0.1 to 0.9 of screen width as progress goes from 0.2 to 1.0 (R5.7).
- **Segments:** one every 8 units from z = 0 to 80, scrolling with distance and drawn far to near. Each segment draws:
  - a left and right wall whose inner edge sits at lane −0.6 / 2.6, outside the lanes;
  - ground edges at the wall base;
  - the overhead arch spanning lane −0.8 to 2.8;
  - a crystal on even segments and a lantern bracket on odd ones.
- **Depth sets, cross-faded (R5.6):** each wall pair uses the far, mid or near sprite by depth, with overlapping linear fades so there is never a hard swap. Seams are hidden by overlap and fading, never assumed to be seamless.
  - far: full from z 70 to 44, fading out by 36;
  - mid: fading in from 44, full from 36 to 22, fading out by 14;
  - near: fading in from 22, full from 14.
- **Ceiling strip:** fixed across the top of the screen at 0.85 alpha.

### 6.2 Scenery (`src/game/scenery.js`)

`ST.Scenery.build(seed)` returns `{ period: 120, main: [...], alt: [...] }`. Each item is `{ key, lane, z0, h, flip }`:
- `lane` is a side position in lane units, as in Build 01's `-0.9` / `2.9`;
- `h` is the height in lane-spacing units;
- `flip` mirrors the sprite.

The renderer draws each item at `z = ((z0 − distance) mod period)`, sorted far to near.

- **Main set** (R4.2):
  - a lamp post every 10 units on both sides, mirrored on the right;
  - a fence run at lane −0.7 / 2.7 every 6 units;
  - trees at lane −1.7 / 3.7;
  - bushes, flowers and rocks at lane −1.1 / 3.1, placed by the seeded RNG.

  Nothing is placed between lane −0.55 and 2.55, so lanes, collectibles and the cart stay clear (R4.4).
- **Alternate set** (R5.9): waterfall and splash on the left, wide and tall cliffs on the right, and a moon tree, each repeating within the period.

### 6.3 Cart and passenger slot (R10)

- IF `cart.body` loads, THEN draw each loaded passenger image first, using its offsets relative to cart width. Then draw the cart body on top, so its high back covers the passengers' lower bodies. The cart's width is 1.1 × lane spacing.
- Otherwise, draw the Build 01 cart.
- To swap art in, fill in `cart.body` and `cart.passengers` in the manifest. No code changes are needed.

## 7. UI and main (`src/main.js`, `index.html`)

- **Loading line** on the title screen: "Loading art 5/8…". Start is disabled until the core art is done or 10 s have passed. Enter follows the same rule.
- **GRAB hint button:** "GRAB hint: on/off". Stored in `localStorage['spiritTown.grabHint']` inside `try/catch`, defaulting to on (R13).
- **HUD chip** while `ride.arch` exists: "Tunnel ahead: LEFT / MIDDLE / RIGHT lane". The arch spawns 70 units out, which is 8.75 s at cruise and 5 s at top speed, so the cue always shows for at least 3 s at cruise (R5.10). It's informational only.
- **Debug rows:**
  - `art 8/8 · tunnel 16/16 · alt 5/5` (or `placeholder`);
  - `route open|cave|alt`;
  - `worst 17 ms`, the longest frame in the last 5 s (R7.6, R8.2).
- **Reduced motion:** read from `matchMedia('(prefers-reduced-motion: reduce)')` and passed to the renderer. It turns off the mist drift and the cart wobble (R8.6).
- **Review hook:** `?review=open|arch|cave|alt|exit` skips the title screen and calls `ride.forceReviewState`. It's used only for screenshots.

## 8. Testing

**Automated** (`node tests/ride-logic.test.js`, no dependencies, run by Kiro):
1. The **19 Build 01 checks**, with assertions unchanged. The only change is that `config.js` and `rng.js` are added to the load list.
2. **Input frozen:** the SHA-256 of the three input files matches the R1 baseline.
3. **Tunnel timing:**
   - the first arch reaches the cart at 10 s ± 0.1 s at cruise;
   - the next arch arrives between 15 and 25 s after the route ends.
4. **Route choice:**
   - in the arch's lane → `cave`;
   - any other lane → `alt`;
   - collected count, speed and lane are identical before and after (no penalty).
5. **Routes are not dead zones:**
   - a lantern can still be collected during the cave and the alternate route;
   - lane changes still work there.
6. **Fade timing:** `caveBlend` is below 1 after 0.4 s and equals 1 after 0.7 s, both at maximum speed.
7. **Config is respected:**
   - `tunnelEnabled: false` → no arch in 5 simulated minutes;
   - `tunnelCount: 2` → exactly 2 tunnels;
   - `null` → no ride end in 10 simulated minutes;
   - `grabWindow.far: 3` → a lantern at z = 5 is not collected.
8. **Menus:** `update(…, active = false)` never spawns an arch.
9. **Property-style sweep:** 200 seeds × 3 simulated minutes, with random inputs. On every frame:
   - the lane stays within 0..2;
   - the route always returns to `open`;
   - the collected count never decreases;
   - every blend stays within 0..1.
10. **Determinism:** the same seed gives the same arch lanes.

**Manual** (Director, and Kiro where possible):
- README checks 1–13, plus the new checks: loading line, GRAB hint toggle, tunnel cue, cave, alternate route, `?placeholder=1`.
- Console free of errors over `file://` and over `http://localhost:8000`.
- **Performance (R8):** Kiro can't measure on your devices. You read `fps` and `worst` from the debug panel during a 60 s ride on Janky and on the S23. Targets: at least 50 fps, and no frame over 100 ms after the first 5 s.

**Screenshots (R11):** Kiro will try headless Edge, which ships with Windows:

```
msedge --headless=new --window-size=1920,1080 --virtual-time-budget=5000 --screenshot=<file> "file:///…/index.html?review=cave"
```

This is repeated for each review state at 1920×1080 and 800×360, and the files are saved in `docs/review/build-02/`. **[UNVERIFIED RISK]** It hasn't been tried on Janky yet. IF it fails, THEN you take the screenshots by opening the same `?review=` links.

## 9. Risks

| Risk | Mitigation |
| --- | --- |
| Large near-wall sprites (321×773) scaled every frame are slow on the S23. | Measure first. If it's slow, draw near walls at most 2× native height and skip crystals on odd segments. Both are render-only changes. |
| Cave seams visible between segments. | Overlapping fades (§6.1). Tune the segment spacing (8 units) and fade windows by eye in review. |
| Art upscaled at 1080p looks soft. | Accepted for Build 02. Higher-resolution exports can come in Build 06. |
| Headless screenshots don't work. | You take the screenshots manually through the `?review=` links. |
| A config value set below the 0.5 s fade minimum. | `config.js` clamps `fadeSec` to at least 0.5. |
