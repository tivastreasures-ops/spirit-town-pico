# Build 02, Part 2 — Lanterns, Keys and Gems: Design

**Status:** Nov 28, 2026. The requirements were approved with the recommended answers to Q1–Q6, which this design already assumes, so §9 no longer applies. This design and `tasks.md` still need the Director's go-ahead before code.
**Written without a shell.** No file sizes, hashes or tests were measured for this document. §10 lists those steps.

---

## 1. Approach in one paragraph

The ride keeps one grab rule (Space or GRAB, in your lane, inside the grab window). The single `collectible` becomes a short list of **pickups**, each with a `type` (`lantern`, `key` or `gem`) and, for gems, a `color`. The ride still never touches devices, images or storage:
- it reports what was collected as one-frame events;
- a new `inventory.js` turns those events into saved counts;
- the renderer and the audio module pick the look and sound for each type.

Part 1 behaviour (tunnels, routes, art, fallback, GRAB hint) is untouched.

## 2. Files

| File | Change | Req |
| --- | --- | --- |
| `src/input/*.js` | **Not touched** (the hash test stays) | P1 |
| `src/game/config.js` | New `pickups` block (§3) | P3, P6 |
| `src/game/ride.js` | Pickup list, typed spawning, lane-gap rule, route keys, typed events | P2, P3 |
| `src/game/inventory.js` | **New.** Counts, save/load, clear | P5 |
| `src/game/assets.js` | New `pickups` manifest group (§6) | P7 |
| `src/game/render.js` | Draws each type; drawn key fallback | P2, P7 |
| `src/game/audio.js` | Three sounds | P2.3 |
| `src/main.js`, `index.html`, `styles.css` | HUD counts, title totals, "Clear saved items" | P4, P5 |
| `tests/ride-logic.test.js` | New checks (§8) | P8 |

## 3. Config (`src/game/config.js`)

```js
pickups: {
  // Spawn mix on the open track. Must add up to 1. Starting values, easy to change.
  weights: { lantern: 0.70, gem: 0.25, key: 0.05 },
  gemColors: ['blue', 'gold', 'pink', 'purple'], // picked evenly
  routeKey: true,        // one guaranteed key on every cave AND every waterfall route
  routeKeyAt: 0.3,       // how far into the route it appears (0..1)
  minLaneGap: 10,        // world units: never two pickups in the same lane closer than this
  spawnEverySec: [1.4, 2.2], // time between spawns (implemented value; this draft first said 0.9–1.5)
  // Future uses (recorded, NOT built in part 2):
  //   lantern -> lights and restores the railway at arrival (Build 05 ending)
  //   key     -> opens the house and secrets in Town (Build 05)
  //   gem     -> decorations (later build)
},
```

`config.js` normalises `weights` so they always add up to 1, and clamps `minLaneGap` to at least `grabWindow.far − grabWindow.near` (8). That keeps two pickups from ever being in reach in the same lane at once (P2.5).

## 4. Ride logic (`src/game/ride.js`)

**State:** `this.pickups = []`, where each item is `{ type, color, lane, z, routeKey }`. The single `respawnIn` timer stays.

**Compatibility with Build 01 tests (P1.2).** `collectible` stays as a getter/setter:
- **get** returns the pickup with the smallest `z` that is still ahead (`z >= GONE_Z`), or `null`;
- **set** `{lane, z}` replaces the list with a single lantern at that spot (`null` empties it).

All 19 Build 01 assertions therefore run unchanged. `collected` stays as the **total** collected this ride; `counts` adds `{ lantern, key, gem: { blue, gold, pink, purple } }`.

**Spawning** (open track and both routes):
1. Count down `respawnIn`. At 0, pick a type with the seeded RNG from `weights` (gems also get a colour).
2. Choose a lane where no pickup sits within `minLaneGap` of `SPAWN_Z`. If all three lanes are blocked, wait one frame. Never spawn the same lane twice in a row, as in Build 01.
3. Push the pickup at `SPAWN_Z`, then reset `respawnIn` from `spawnEverySec`.

**Route key (P3.2):** on the `route:cave` or `route:alt` event, set `routeKeyPending = true`. Once `routeProgress >= routeKeyAt`, spawn one key, marked `routeKey: true`, in a free lane, and clear the flag. Each route therefore offers exactly one key, whichever route the player took. Normal spawning also continues on the route.

**Grab (rising edge, as today):** among pickups in the cart's lane inside the grab window, take the one with the smallest `z`. The lane-gap rule makes it unique. On collect:
- increment `collected` and `counts`;
- remove the pickup;
- push events `'collect'` and `'collect:<type>'`, plus `'collect:gem:<color>'` for gems;
- add the sparkle burst and floating text: "+1 Lantern!", "+1 Key!" or "+1 Gem!".

On a grab at nothing, the soft hint is unchanged.

**Movement and removal:** every pickup moves by `-step`. Past `GONE_Z` it is removed quietly, with no penalty. While a review state is frozen, pickups hold still.

**Review hook:** a new `?review=pickups` state places one lantern, one key and one gem side by side in the three lanes, near the cart.

## 5. Inventory and saving (`src/game/inventory.js`)

```js
ST.Inventory = {
  load(),            // read localStorage 'spiritTown.inventory.v1'; on any error -> zeros, savedOk=false
  add(type, color),  // +1 and save immediately (try/catch: if saving fails, keep counts for this visit)
  totals(),          // { lantern, key, gem: {blue,gold,pink,purple}, gemTotal }
  clear(),           // zeros + save
  savedOk            // false if storage is unavailable
};
```

- `main.js` calls `Inventory.add` for each `collect:<type>` event. The ride never touches storage (P1, P5).
- **Saved format:** `{ v: 1, lantern, key, gem: { blue, gold, pink, purple } }`. Unknown or corrupt data resets to zeros; it never throws.
- **"Clear saved items"** uses the browser's own `confirm("Clear all saved lanterns, keys and gems on this device?")`. It clears only if the player confirms (P5.4).

## 6. Art manifest additions (`src/game/assets.js`)

```js
pickups: {
  lantern: 'assets/temp/spirit-town-sprites/lanterns/lantern-lit.png', // Q4 = a (TEMPORARY, from temp/)
  key: null,                                                           // no key art yet -> drawn key
  gemBlue: 'assets/props/gems/gem-blue-2.png',
  gemGold: 'assets/props/gems/gem-gold-2.png',
  gemPink: 'assets/props/gems/gem-pink-heart.png',
  gemPurple: 'assets/props/gems/gem-purple-2.png',
},
ui: { iconLanterns: 'assets/props/ui/icon-lanterns.png', iconGems: 'assets/props/ui/icon-gems.png' },
```

- Only non-null entries are requested, as with the cart slot, so the empty key slot causes no failed request.
- The `pickups` group loads with `core`, before Start, because pickups appear in the first second.
- The weight of these files has **not been measured** (see §10). The sprites are small (about 60–110 px), so I expect them to stay within R8's 1 MB core budget, but that is unconfirmed.

## 7. Drawing, sound and HUD

**Renderer:** a `_pickup(item)` method replaces `_collectible`. Size, position and bob are the same as today's lantern, so the grab feel is unchanged.

| Type | Sprite | Fallback | Glow |
| --- | --- | --- | --- |
| Lantern | `lantern` (aspect kept) | Build 01 lantern shape | warm gold |
| Key | `key` slot | **Drawn key:** gold ring bow, shaft, two teeth, soft outline | pale gold with a slow sparkle |
| Gem | `gem<Color>` | Drawn diamond in that colour | that colour |

- Draw order: pickups and the arch are sorted far to near together, as in part 1.
- The GRAB hint setting applies to all types.

**Audio (`audio.js`, generated in code):**
- lantern: today's two-note chime;
- gem: a higher, brighter three-note sparkle;
- key: a soft rising arpeggio of four notes. Special, never loud.

All three have peak gain ≤ 0.12, the same as today.

**HUD:** the "Lanterns: n" chip becomes three chips: `[icon] n` lanterns, `Key n` (a drawn key icon in CSS until there's art), and `[icon] n` gems. They show **this ride's** counts.

**Title screen:** a "Saved: n lanterns · n keys · n gems" line and the "Clear saved items" button. If saving isn't available, the line reads "Saving is off on this browser".

## 8. Tests (added to `tests/ride-logic.test.js`)

1. The **19 Build 01 checks are unchanged**, through the `collectible` getter/setter. The **39 part 1 checks are unchanged**.
2. **Each type** can be collected; it is counted separately, and the right event and floating text appear. Gems are counted by colour.
3. **Mix:** over 10,000 seeded spawns, each type's share is within ±3 % of `weights`, and each gem colour is within ±3 % of 25 % of gems.
4. **Route key:** over 20 simulated routes (10 cave, 10 waterfall), each offers exactly one `routeKey` pickup.
5. **Lane gap:** in a 200-seed × 3-minute sweep, no two pickups in the same lane are ever closer than `minLaneGap`, and no grab ever has two candidates.
6. **No penalty:** missing any type changes no count, speed or lane.
7. **Inventory**, run against a fake `localStorage`:
   - `add` then reload keeps the counts;
   - corrupt data resets to zeros without throwing;
   - an unavailable store sets `savedOk = false` and keeps counts in memory;
   - `clear` empties the counts.

   The confirm dialog itself is checked by hand.
8. **Input hashes** are unchanged.

**Manual and screenshots:** `?review=pickups` at 1920×1080 and 800×360; the README gets new checks 22–25 (pickup looks, HUD counts, saved totals after reload, clear with confirm).

## 9. If an answer differs from the recommendation

| Question | Other answer | Change |
| --- | --- | --- |
| Q1 | Pickups should *do* something in the ride | New requirement and design section; this would conflict with "no new game systems", so it needs your ruling |
| Q2 | Keys only in the cave | Set `routeKey` to cave only. This conflicts with your no-penalty rule, so I'd flag it again |
| Q3 | No saving | Drop `inventory.js`, the title totals and the clear button; the HUD shows this ride only |
| Q4 | Plain lantern shape | `pickups.lantern: null` |
| Q5 | A key sprite is supplied | Put its path in `pickups.key`. No code change |
| Q6 | Show the cat now | Let the cart slot draw passengers over the placeholder cart; small render change |

## 9b. Changes made during implementation (Nov 29)

- **`spawnEverySec` is 1.4–2.2 s, not 0.9–1.5 s.** Build 01 had only one lantern on the track at a time, roughly every 10 s. The draft's 0.9–1.5 s would have been 7–10 times busier. 1.4–2.2 s matches the reference build, which the Director said "plays the same". It's one setting, easy to change after playtesting.
- **`routeKeyAt` is 0.1, not 0.3.** A key that appears at 0.3 travels 70 units and would arrive just *after* the route ends. At 0.1 it reaches the cart about 80 % of the way through the route. A test checks this.
- **Pickups use a separate seeded random stream from tunnels.** Adding pickups never changes tunnel timing or lanes.
- **HUD icons are plain `<img>` tags** (which hide themselves if a file is missing), not a manifest `ui` group. They're HTML, not drawn on the canvas.

## 10. Needs a shell (not done; waiting)

These steps need a working shell. None has been run for this document.
1. **File sizes** of `lantern-lit.png`, the four gem files and the two icons, to confirm the R8 core budget.
2. **Transparency check** (RGBA) of those files and of `librarian-v2/cat-rear-*.png`.
3. **Re-run `node tests/ride-logic.test.js`** to confirm it still passes after the scenery-spacing change. A run after that change returned "58 passed, 0 failed, ALL PASSED". Re-run before part 2 starts.
4. **Finish the key-art search** outside the project (Downloads, Documents, Desktop, Pictures).
5. **Retake part 1 screenshots** after the scenery-spacing change.
