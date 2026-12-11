# Build 02, Part 2 — Lanterns, Keys and Gems: Requirements

**Status:** **APPROVED by the Director, Nov 28, 2026** ("use the art in the temp folder and yes to all"). Recommended answers are taken for Q1–Q6:
- Q1: look, sound and count only;
- Q2: mixed spawns plus one key on every route;
- Q3: saving, with "Clear saved items";
- Q4: use the temp art (`lantern-lit.png`);
- Q5: drawn key until art exists;
- Q6: passengers wait for the rear-view cart.

Tags below that still read [PROPOSED] are now approved.
**Scope (from `BUILD_ORDER.md`, Build 02 split note):** lantern, key and gem pickups with distinct functions, and clear feedback, on the existing cart ride. Built on Build 02 part 1.

**Tags:**
- [APPROVED]: a Director decision already on record.
- [PROPOSED]: needs a Director answer (see §3).

---

## 1. What the record already says

| Source | Decision |
| --- | --- |
| Master Decisions §3 | **[APPROVED]** The ride collects lanterns, keys and gems. They have **distinct functions**. Gems support **decorative rewards**. The house has a "house key/return method and **persistent inventory**". |
| Master Decisions §3 | **[APPROVED]** The lantern is *chosen before the ride*, and its colour changes what is revealed. **That choice belongs to the station scene (FRAME scope), not this build.** |
| Handoff, CORE tier | **[APPROVED]** lanterns and keys pickups with distinct functions; save/resume is a baseline proposal. |
| Director, Nov 27 | **[APPROVED]** Space grabs. Pressing Up several times for higher items is for the Rhythm Ride. Loosening the grab window belongs to Gentle/Standard/Playful. Add no new game systems. |
| Asset inventory (re-checked Nov 28) | **Gems:** four clean exports in `assets/props/gems/` (blue, gold, pink heart, purple). **Lanterns:** nine sprites, all in `assets/temp/spirit-town-sprites/lanterns/`, marked *NOT certified production-ready*; there are no cleaned copies. `lantern-lit.png` (75×109) was checked by eye: clean edges and a warm glow, but small. **Keys:** no key sprite in the project, and none found outside it (that search was incomplete; see `ASSET_INVENTORY.md`). **HUD icons:** `icon-lanterns`, `icon-gems` (clean). **New:** `assets/track-world/librarian-v2/` holds rear-view passengers (`cat-rear-sit` and three reach poses, `cat-rear`, `bunny-rear`) but no rear-view cart. |

### Conflicts surfaced
- **"Distinct functions" vs "no new game systems":** most of what keys and gems *do* (open the house, buy decorations) happens in the Town (Build 05). I propose that part 2 gives each pickup a distinct **look, sound, value and saved count**, and records what each will be used for later. Nothing is spent or unlocked yet.
- **Lantern art is in `assets/temp/`,** which the handoff README reserves for review only. Using it in the game needs your OK (Q4).
- **Keys and the optional tunnel:** if keys appeared only in the cave, skipping a tunnel would mean missing a key, which conflicts with your "no penalty" rule. Q2 below avoids this.

---

## 2. Requirements

### P1 — Input and part 1 unchanged [APPROVED]
1. The three input files SHALL NOT change; the SHA-256 test SHALL keep passing.
2. All 58 current tests SHALL keep passing. Assertions that refer to "Lanterns" MAY be updated only where the pickup type is now chosen by config.
3. Part 1 behaviour (tunnels, routes, art, fallback, GRAB hint) SHALL be unchanged.

### P2 — Three pickup types [PROPOSED, see Q1]
1. The ride SHALL spawn three pickup types: **lantern**, **key** and **gem**. Each SHALL be grabbed the same way as today (Space or GRAB, in its lane, inside the grab window).
2. Each type SHALL look different: a different sprite (or placeholder shape), a different glow colour, and a different floating text ("+1 Lantern!", "+1 Key!", "+1 Gem!").
3. Each type SHALL have its own sound, generated in code. A key's sound SHALL be noticeably special, but soft.
4. Gems SHALL come in four colours (blue, gold, pink heart, purple). Each colour SHALL be counted.
5. More than one pickup MAY be on the track at a time, but never two in the same lane within 10 units of each other, so a grab is never ambiguous.

### P3 — How often each appears [PROPOSED, see Q2]
1. Spawn rates SHALL be set in the config, not in code. Proposed starting values:
   - lanterns about 70 %;
   - gems about 25 %;
   - keys rarely on the open track (about 5 %).
2. Each cave and each waterfall route SHALL offer **one guaranteed key**, so both choices are equal.
3. Missing any pickup SHALL have no penalty, as today.

### P4 — HUD counts [PROPOSED]
1. The HUD SHALL show three counts: lanterns, keys and gems. It SHALL use `icon-lanterns.png` and `icon-gems.png`, and a drawn key shape until key art exists.
2. Counts SHALL update the moment an item is collected.

### P5 — Saved between rides [PROPOSED, see Q3]
1. Counts SHALL be saved on the device (`localStorage`) after each pickup, and restored when the game opens. This is the "persistent inventory" from the record.
2. The title screen SHALL show the saved totals.
3. IF storage is unavailable, THEN the game SHALL keep counts for the current visit only, with no error.
4. A **"Clear saved items"** button SHALL ask "Are you sure?" before clearing.

### P6 — Future functions recorded, not built [PROPOSED, see Q1]
1. Each type's future use SHALL be written in the config as a comment and in `docs/PROGRESS.md`, so later builds connect to it:
   - lanterns: light and restore the railway at arrival (Build 05 ending);
   - keys: open the house and secrets in Town (Build 05);
   - gems: decorations (later).
2. Part 2 SHALL NOT spend or unlock anything.

### P7 — Art and fallback [PROPOSED, see Q4]
1. Gems SHALL use the four clean files in `assets/props/gems/`.
2. Lanterns SHALL use the sprite you approve (Q4). Otherwise the Build 01 lantern shape stays.
3. Keys SHALL use a drawn placeholder key until you supply a key sprite. The art slot SHALL be in the manifest so it can be swapped in without code changes.
4. Any missing file SHALL fall back to a shape, with no console errors.

### P8 — Checks [PROPOSED]
1. Automated tests SHALL show:
   - each type can be collected and is counted separately;
   - spawn rates over 10,000 spawns land within ±3 % of the config;
   - each cave and each waterfall route offers exactly one key;
   - saved counts survive a reload, and clearing needs confirmation;
   - no two pickups share a lane within 10 units.
2. Review screenshots SHALL show each pickup type at 1920×1080 and 800×360.
3. `README_START_HERE.md` and `docs/PROGRESS.md` SHALL be updated. Nothing is published.

---

## 3. Questions for the Director

- **Q1 — What they do for now:** look, sound and count only, with their future uses written down, so nothing gets spent or unlocked in part 2. Recommended: yes.
- **Q2 — How often:** mostly lanterns, some gems, keys rare; plus one key guaranteed on *each* tunnel route, cave or waterfall, so neither choice misses out. Recommended: yes.
- **Q3 — Saving:** counts are kept between rides on the same device, with a "Clear saved items" button that asks first. Recommended: yes.
- **Q4 — Lantern picture:** the nine lantern pictures are in the not-yet-cleaned `temp` folder.
  - **a)** Use `lantern-lit.png` for now. It's marked "separated, needs final edge review"; it isn't one of the damaged ones.
  - **b)** Keep the plain lantern shape until a cleaned one exists.

  Recommended: a, with a note that it's temporary.
- **Q6 — Passengers (new, Nov 28):** the rear-view cat passenger exists (`librarian-v2/cat-rear-sit.png` and reach poses), but the rear-view cart doesn't. Today the slot shows passengers only once a cart picture exists.
  - **a)** Leave it until the rear-view cart arrives.
  - **b)** Show the cat sitting in the plain placeholder cart now.

  Recommended: a, because a detailed cat in a plain box may look odd on video. This is small either way.
- **Q5 — Key picture:** no key art was found in the project. The search outside the project didn't finish, so one may still exist somewhere; if you know where, tell me the folder. Until then I'll draw a simple key shape. If you'd like a real one, ask ChatGPT for a transparent PNG of a small glowing key in the same purple/orange style, about 120 px.
