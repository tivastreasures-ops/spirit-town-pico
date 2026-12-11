# Build 02 — Track World Art Pass and Optional Tunnel: Requirements (v2)

**Status:** v3, **APPROVED by the Director on Nov 27, 2026** ("yes to all"). This covers D1–D5, R8, C1, C4, tunnel frequency (R6), the GRAB hint setting (R13), and tying the grab window to the future difficulty settings (R14). Tags below that still read [PROPOSED] are now approved as written. The next gate is approval of design.md and tasks.md, before any code.
**Scope:** Replace Build 01's placeholder track, sky, side scenery and tunnel visuals with `assets/track-world/` art. Add the Director's optional one-lane tunnel with an alternate route. Leave slots for the pending rear-view cart and passengers. The `{speed, lane, grab}` input interface stays untouched. Build 01 keeps working.

**Tags:**
- [APPROVED]: a Director decision on record, including the Nov 27 update.
- [PROPOSED — needs director lock]: my proposal.
- [UNVERIFIED RISK]: needs a feasibility check.

**Changes from v1:** the provenance is recorded. The tunnel rules follow the Director's Nov 27 update, which replaces v1's D2 options. The ride is configurable, with no locked length. Cart and passenger slots are added. The tunnel kit and reference build are reviewed. D1, D3, D5 and R8 are revised.

---

## 0. Asset review findings

### 0.1 Main set: `assets/track-world/*.png` (50 files, 7.39 MB)
- **Format:** all are RGBA, cleanly cut with a 2 px margin, and small (100–530 px wide).
- **Track pieces:** each shows one track in fixed perspective with the border built in, so it can't be repeated across three lanes.
- **Moon:** `moon-night-sky` is a moon vignette, not a full sky.
- **Scene frames:** the 8 frames are portrait, about 348×495.
- **Missing:** there are no curve, junction or skyline sprites.

### 0.2 Tunnel kit: `assets/track-world/tunnel/` (new)
| Item | Finding |
| --- | --- |
| `tunnel_assets_1.png`, `tunnel_assets_2.png` (1448×1086), `pieces/cave_segments_sheet.png` (1536×1024) | Opaque RGB source sheets with no alpha. **Not for in-game use.** |
| `layers/` (5 files) | Byte-identical copies of pieces (SHA-256 checked): `tunnel-entrance` = `tunnel-arch-entrance` (653×464), `tunnel-exit` = `exit-moon-portal` (249×173), `tunnel-fg-left` = `cave-wall-left`, `tunnel-interior` = `beam-arched`. `tunnel-fg-right` was not hash-checked; its size matches `cave-wall-right`. Load each image once, under one name. |
| Cave segments | `cavewall-{left,right}-{far 75×169, mid ~166×333, near ~323×773}`, `cave-arch-overhead` 922×292, `cave-ceiling-strip` 896×113, `cave-ground-{left,right}` ~523×153, `cave-crystal`, `cave-lantern-bracket`. These are not tileable, per the Director: **overlap and cross-fade them, and never assume seamless joins.** |
| `tunnel-entrance` | A **single-track** arch with its own track drawn in. It suits the one-lane tunnel rule. |
| Alternate-route pieces | `waterfall`, `waterfall-splash`, `cliff-wide`, `cliff-tall`, `tree-moon` are in `pieces/`. |
| `_to_delete/cave-pack.zip` | Present. Not touched and not used. |

### 0.3 Proposed manifest weight (calculated from the file sizes)
| Set | Files | Size |
| --- | --- | --- |
| Core: sky and side scenery | 8 | 593 KB |
| Tunnel: entrance, exit, foreground, cave segments | 16 | 3,397 KB |
| Alternate route: waterfall and cliff | 5 | 564 KB |
| **Total** | **29** | **4,553 KB** |

### 0.4 Reference build `C:\Users\swing\Downloads\spirit-town-claude-build` (read only, not modified)
I read `src/game.js`, `src/input.js` and `src/main.js`.

| Reference approach | Proposal for this project |
| --- | --- |
| Config object `SPIRIT_CONFIG`; null = "not enforced yet" for ride length, tunnel count, goal and end condition | **Adopt** (R6) |
| Art slots: a missing file means the placeholder is drawn | **Adopt** (R7) |
| Tunnel arch placed in one random lane; route chosen when the arch reaches the cart: `round(cartLane) === tunnel.lane` → cave, otherwise → waterfall/cliff route | **Adopt.** This matches the Director's rule (R5). |
| Cave: about 7 depth segments; far/mid/near wall pairs cross-faded by depth window; overhead arch per segment; ceiling strip; ground edges | **Adopt the method** (R5.6) |
| Foreground cave silhouettes at the outer screen edges only, so collectibles stay readable | **Adopt** (R5.8) |
| Exit portal grows toward the end of the tunnel | **Adopt** (R5.7) |
| Tunnel fills the screen with near-black `#0a0420` | **Do not adopt.** It conflicts with the cozy, never-scary tone. R5.5 sets a floor. |
| Turns with a sideways/profile view (`turnin`/`side`/`turnout`) | **Do not adopt.** It's a new game system and uses `assets/lib/` art this project doesn't have. |
| Five pickup kinds (lanterns, spirit lanterns, gems) and conductor speech | **Do not adopt in Build 02.** Pickups are BUILD_ORDER gameplay (see C1). The conductor is FRAME scope. |
| Its own `InputManager.read()`, which **sums** speeds across devices | **Do not adopt.** R1 freezes this project's interface. |
| Fixed 960×540 logical canvas, scaled to fit | **Do not adopt by default.** This project renders responsively. Listed as an option under D1. |
| Front-view `cart-front` sprite | **Do not adopt.** It's the wrong view (see R10). |

---

## 1. Conflicts and open decisions

- **C1 — Build numbering. APPROVED Nov 27.** This spec is **Build 02, part 1 (track world art and optional tunnel)**. Build 02's lantern/key/gem pickups follow as **Build 02, part 2**. A dated note was added to `BUILD_ORDER.md`. No other build moves.
- **C2 — Track readiness. RECORDED.** The old railway sheet stays rejected. The track-world and tunnel art is "not yet reviewed in a game". Nothing is marked complete until it's integrated and reviewed in gameplay (R11).
- **C3 — Provenance. RECORDED** in `ASSET_INVENTORY.md` as the Director stated it. Per-file source and extraction date are pending verification (R12).
- **C4 — "No new game systems" and the tunnel branch. APPROVED Nov 27.** The optional tunnel and alternate route are Director-specified behaviour, built from the existing lane geometry. It is one lane check when the arch arrives; there are no new inputs, scores or fail states. The one-lane tunnel is the junction.

**D1–D5 and R8 in §3 were approved by the Director on Nov 27, 2026 ("yes to all").**

---

## 2. Requirements

### R1 — Input interface frozen [APPROVED]
1. THE build SHALL NOT modify `src/input/input-interface.js`, `src/input/keyboard.js` or `src/input/touch.js`. Baseline SHA-256, recorded Nov 27, 2026:
   - `74C11CC20BF751C75DD40EEBB7F253555ED79C76DF11FD0DA71F7237CE1810EE` input-interface.js
   - `54844A2B626BBC8BB2BA96AD826420F58DE7D8A9C93CA383332EA6DE5F0F2EC6` keyboard.js
   - `0CDB5E451D75DF10D07197A0E8FC8C1E85638D95F663E2FCFCD18D738D8CD140` touch.js
2. THE ride logic SHALL receive only `{speed, lane, grab}` and SHALL NOT read any device, input event or image.
3. THE Build 01 logic test (19 checks) SHALL still pass.
4. Wii Balance Board remains a required future milestone. Nothing in Build 02 SHALL claim board support.

**Acceptance:** `Get-FileHash` matches all three values. The logic test prints ALL PASSED.

### R2 — Track on three lanes [PROPOSED — method is D1]
1. THE ride SHALL show three visibly separate lanes, styled to match the track-world art.
2. WHILE the cart moves, THE track SHALL scroll at a rate matching the current speed.
3. THE occupied lane SHALL stay visually distinguishable.
4. Lane labels or an equivalent cue SHALL NOT overlap the cart at an 800×360 viewport.
5. Movement, lane positions and the collect window SHALL use the existing Build 01 geometry. The art SHALL NOT change gameplay [APPROVED].

### R3 — Sky [PROPOSED]
1. THE sky SHALL keep the procedural gradient and stars, and SHALL draw `moon-night-sky.png` in place of the drawn moon.
2. `cloud-mist.png` SHALL drift no faster than 2 % of screen width per second.
3. THE sky SHALL fill any aspect ratio without stretching sprites.

### R4 — Side scenery [PROPOSED]
1. Both sides SHALL show scenery that approaches and scales with distance, drawn far to near.
2. THE minimum set SHALL be: `lamp-post-curved-v2` (mirrored on the right), `fence-stone-rail-v2`, `tree-blossom-twin`, `bush-flowers`, `flower-clump`, `rocks-moss`. The v2 variant SHALL be used where one exists.
3. Placement SHALL be seeded and deterministic.
4. Scenery SHALL NOT cover the lanes, the collectible or the cart.

### R5 — Optional one-lane tunnel and alternate route [APPROVED rules; PROPOSED details]
1. **[APPROVED]** The tunnel is optional. Its arch (`tunnel-entrance`) SHALL sit in exactly one lane and approach like other objects.
2. **[APPROVED]** WHEN the arch reaches the cart, IF the cart's lane equals the arch's lane, THEN the ride SHALL enter the cave. OTHERWISE the ride SHALL continue on the alternate moonlit waterfall/cliff route.
3. **[APPROVED]** Neither outcome SHALL carry a penalty. There SHALL be no score change, slowdown, message implying failure, or fail state.
4. **[PROPOSED]** Both routes SHALL last the same configurable distance (R6). Collectibles SHALL keep spawning and stay grabbable on both. Lane changes SHALL stay allowed inside the cave.
5. **[PROPOSED]** Inside the cave, the lanes, cart and collectible SHALL be drawn at full brightness above the cave layers. The cave background SHALL be no darker than `#1a1040`. Entry and exit fades SHALL take at least 0.5 s. There SHALL be no flash, sudden sound or jump-scare.
6. **[APPROVED]** Cave segments SHALL overlap and cross-fade by depth (far → mid → near). Seamless joins SHALL NOT be assumed.
7. **[PROPOSED]** `tunnel-exit` SHALL grow toward the end of the cave to signal the way out.
8. **[PROPOSED]** `tunnel-fg-left` and `tunnel-fg-right` SHALL be drawn only at the outer screen edges, outside the three lanes.
9. **[PROPOSED]** The alternate route SHALL cross-fade in `waterfall`, `waterfall-splash`, `cliff-wide`, `cliff-tall` and `tree-moon` in place of normal scenery, then cross-fade back.
10. **[PROPOSED]** A small "tunnel ahead" cue SHALL show which lane the arch is in, at least 3 s before it arrives at cruise speed. It's informational only.

### R6 — Configurable ride [APPROVED: nothing locked]
1. One config object (`src/game/config.js`, overridable through `window.SPIRIT_CONFIG` before the scripts load) SHALL hold every value below:
   - `rideLength: null`
   - `tunnelCount: null`
   - `collectGoal: null`
   - `endCondition: null`
   - `tunnelEnabled: true`
   - `firstTunnelSec: 10` (arch reaches the cart about 10 s into the ride; approved Nov 27 as a starting value)
   - `tunnelGapSec: [15, 25]` (time from the end of one route to the next arch's arrival; approved Nov 27 as a starting value)
   - `tunnelLane: 'random'`
   - `routeSec: 12`
   - `seed: 1`

   `null` SHALL mean "not enforced". Build 02 SHALL NOT end the ride.
2. Timing values SHALL be measured at cruise speed. They are placeholders, not decisions.
3. No ride length, tunnel count or goal SHALL be hard-coded outside the config.

### R7 — Loading and fallback (Build 01 keeps working) [PROPOSED]
1. Sprites SHALL load only from one manifest listing the 29 files in §0.3. The source sheets and the `_to_delete` folder SHALL NOT be loaded.
2. The core set SHALL load before Start is enabled. Start SHALL be usable within 10 s even if loading is incomplete. The tunnel and alternate-route sets SHALL load in the background after that.
3. IF a sprite is missing or fails, THEN that element SHALL fall back to its Build 01 placeholder with no uncaught error. IF the tunnel set isn't ready when a tunnel is due, THEN that tunnel SHALL use placeholder geometry or be skipped.
4. `?placeholder=1` SHALL force the full Build 01 renderer.
5. The game SHALL still run from a double-click (file://) and from `python -m http.server`, with no build step or dependency.
6. The debug readout SHALL also show: art loaded/total, current route (`open` / `cave` / `alt`), and worst frame time in the last 5 s.

### R8 — Performance and comfort [PROPOSED — exact numbers in §3, needs Director answer]
See §3, "R8 — Performance and comfort targets".

### R10 — Cart and passenger slots [APPROVED requirement; PROPOSED file names]
1. THE renderer SHALL draw the cart through a replaceable slot. WHEN the manifest names a cart image and it loads, it SHALL be used. Otherwise the Build 01 placeholder cart SHALL be drawn.
2. Up to two passenger slots SHALL be drawn seated inside the cart, so that the cart's high back covers their lower bodies.
3. The current front-view cart sprites SHALL NOT be used.
4. Slot file names and offsets SHALL be set in the manifest, so the Librarian's final file names can be swapped in without code changes.
5. Until the art exists, the slot file names SHALL be `null`. The game then requests no missing files, which keeps the browser console free of load errors (README check 1).

### R9 — Build 01 behaviour preserved [APPROVED]
1. All 13 checks in `README_START_HERE.md` SHALL still pass. This includes the title screen, the separate Rhythm Ride placeholder (the cart journey and rhythm ride are both required), and the Town placeholder with its immediate house-access text.
2. Keyboard and touch controls, three-lane gameplay, collectible feedback and no-punishment behaviour SHALL be unchanged.

### R11 — Gameplay review gate [APPROVED]
1. WHEN implementation is done, Kiro SHALL save screenshots for Director review at 1920×1080 and 800×360 of:
   - the open track;
   - the arch approaching in one lane;
   - inside the cave;
   - the alternate route;
   - the tunnel exit.
2. No track-world or tunnel asset SHALL be marked complete or approved until it's integrated and the Director has reviewed it in gameplay.

### R12 — Records and compliance [APPROVED]
1. Provenance SHALL be recorded as the Director stated it. Per-file attribution SHALL be "pending verification", not claimed. The track-world/tunnel set and the earlier 51-sprite character/cart/lantern/gem/UI set SHALL be kept as separate records.
2. The submission SHALL disclose the art as AI-generated, pre-existing work.
3. `docs/PROGRESS.md` SHALL get a dated Build 02 entry that separates what was verified from what was not.
4. Source PNGs SHALL NOT be edited, moved or renamed.
5. Nothing SHALL be published or pushed, and no repository visibility SHALL change.

### R13 — GRAB hint setting [APPROVED Nov 27]
**User story:** As a player, I want to turn the "GRAB!" hint off once I know the timing.
1. THE title screen SHALL have a button "GRAB hint: on / off". The default SHALL be on.
2. WHEN it is off, THE "GRAB!" text SHALL NOT be drawn. The lantern glow, collect feedback and collect window SHALL be unchanged.
3. THE choice SHALL be remembered on the same device between visits, using `localStorage`. IF storage is unavailable, THEN the game SHALL fall back to on with no error.

### R14 — Grab window ready for difficulty settings [APPROVED Nov 27]
1. THE collect window (Build 01's `GRAB_NEAR` / `GRAB_FAR`) SHALL move into the config object as `grabWindow: { near: -1, far: 7 }`, with unchanged values. Build 02 SHALL NOT change how forgiving grabbing feels.
2. WHEN the Gentle / Standard / Playful difficulty settings are built (a later build, not Build 02), they SHALL set this window, for example a wider window on Gentle. That is where loosening for missed gems belongs, per the Director.

---

## 3. Director decisions (approved Nov 27, 2026)

**D1 — How the three lanes are drawn.** Proposed: **hybrid**. Keep Build 01's geometric rails and ties, recoloured to the art palette (lavender rails, warm wood ties, purple cobble bed). Line the outer edges with flower, rock and fence sprites. The single-track sprites (`track-straight-*`, `track-perspective`) are not tiled into lanes. The reference build also uses geometric rails.
- *Alternative:* a short spike that tiles `track-straight-small` per lane, with screenshots.
- *Separate option:* switch to a fixed 960×540 logical canvas like the reference. It makes art scaling simpler, but it changes how Build 01 renders.

**D2 — Tunnel shape.** Replaced by the Director's Nov 27 rule (one-lane arch). Proposed details:
- The arch's width at the cart is **1.3× one lane's spacing**, so the other two lanes stay visibly open.
- The arch's lane is random from the seeded RNG.
- The cave interior wraps all three lanes once entered.

**D3 — Scene frames.** Proposed: **visual reference only** in Build 02, used to guide the order and colour of scenery zones. They are not drawn in game and not used as tiles. (The Director allows temporary backgrounds; I don't propose any for Build 02, because they're portrait and about 348×495.)

**D4 — Cart and lantern.** Proposed:
- The cart uses the R10 slot, with the Build 01 placeholder until the Librarian's rear-view cart arrives.
- The collectible stays the Build 01 placeholder lantern.
- The current front-view cart sprites are not used.

**D5 — Out of scope for Build 02.** Proposed:
- station building and platform;
- bridges (`bridge-*`, `beam-*`);
- `wisteria-tree-and-arches-merged`;
- ghosts as characters;
- pickup variety;
- the conductor;
- turns and side view;
- curves.

Waterfalls and cliffs are **in scope** for the alternate route only.

**R8 — Performance and comfort targets.** Proposed numbers:
1. **Frame rate:** median **≥ 50 fps** over a 60 s ride that includes one cave and one alternate route. Measured with the debug readout on, in Chrome on Janky and in Chrome on the Galaxy S23.
2. **Hitches:** no frame over **100 ms** after the first 5 s of the ride.
3. **Core art:** at most **1.0 MB** (currently 593 KB). On Janky over localhost, Start is enabled within **3 s**, and never more than **10 s** on any device.
4. **Total art:** the whole manifest is at most **5.0 MB** (currently 4,553 KB). Tunnel and alternate-route sets load in the background.
5. **Resolution:** canvas device pixel ratio capped at **2**.
6. **Comfort:** mist drift at most **2 % of screen width per second**. Tunnel fades take at least **0.5 s**. WHERE the OS requests reduced motion, mist drift and cart wobble are off.

---

## 4. Not in Build 02
- Pickup variety, route length or end, and the start and arrival scenes.
- Curves and visibly splitting track junctions (the one-lane tunnel is the junction), bridges, the station, turns and side view.
- The Gentle / Standard / Playful difficulty picker itself (R14 only prepares for it).
- Character and UI art, and the final cart art, beyond the slot.
- Tilt, gamepad or Balance Board input; any drivers or hardware.
- The Rhythm Ride and Town. Both stay required and stay as placeholders.
