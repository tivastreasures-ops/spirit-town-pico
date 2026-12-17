# Spirit Town — Production Progress

**Recorded:** November 26, 2026. Internal target: **December 1**. Official deadline: **December 4, 2026, 2:00 PM Pacific**.

## Verified
- Four original Markdown planning documents copied, unmodified, into `docs/`.
- Three conversation reference graphics copied into `assets/references/`; the railway asset sheet is **not approved** for game integration.
- Wii Balance Board successfully paired with Windows computer **Janky** using `devicepairingwizard` and connected to **jfedor2 Wii Balance Board HID Transmitter**, release `r2026-11-10`.
- Transmitter showed approximately **98 reports per second**, four individual load sensor readings, seated foot pressure around **8.5–9.0 kg**, and a lowered **3 kg 'In use above'** setting that changed the status to **In use** and generated directional outputs inside the application.
- The application was **STOPPED**, with no receiver configured; this does **not** prove gamepad forwarding or Spirit Town control.

## Not yet verified
- Any playable Spirit Town game, Kiro codebase, repository, input bridge to the game, rhythm-game gameplay or official submission.
- Direct access to Janky's Downloads and the new local handoff folder is confirmed. Kiro is installed and open; opening this folder in Kiro was not verified because computer-use approval timed out.
- Complete assets, approved sprites, cleaned track kit, or Kiro's access to locally downloaded Drive files.

## Next milestone
- Kiro **Build 01**: title, forward-facing cart shell/three lanes, keyboard + touchscreen, `{speed, lane, grab}` input interface, debug meter, simple placeholders for Town and Rhythm, local test instructions.
- Do not postpone functional Build 01 for final art. Do not replace the standard cart ride with the separate rhythm activity.
- Keep house immediately accessible upon first arrival when the town is implemented.
- Export evidence of actual hardware measurement and verify connection to game in a later test.

**No source files modified, deleted, moved or overwritten in this preparation.**


## Recovery audit — November 26, 2026

This is a prepared handoff copy, not a replacement for Drive source documents. Four original planning Markdown texts are preserved without rewriting. 51 PNGs from two recovered ZIPs inspected for dimensions/transparency and reviewed together visually. See ASSET_INVENTORY.md for limited readiness labels. src/ remains empty. No application, controller integration, or Kiro specification has been implemented here.

Hardware findings are Director-reported and corroborated by the recovered Duet transcript, not a new live hardware test in this session. jfedor2 release r2026-11-10: https://github.com/jfedor2/wii-balance-board-hid-transmitter/releases/tag/r2026-11-10 . Approx. 98 reports/sec, four channels, seated input and 3 kg activation threshold. Mapped gamepad output inside the app is distinct from delivery to a receiver; forwarding remains untested. Later transcript estimates of ~19–20 kg total seated baseline and ~4–6 kg/corner are provisional and require Input Lab measurement. Do not treat 8.5–9 kg from earlier observations as a universal resting baseline.

Latest Director instructions preserve BOTH cart and separate rhythm rides, immediate house access, keyboard/touch baseline and the six-stage sequence. Older documents contain outdated hardware status, uppercase master filename, board-last ordering and seven-stage alternatives; preserve them as history. Actual master filename is Spirit_Town_Master_Decisions.md. Current BUILD_ORDER.md and this audit govern production sequencing; do not silently drop features.

Local handoff update (November 26, 2026): Extracted the verified handoff ZIP to `C:\Users\swing\Documents\Codex\2026-11-26\new-chat-2\work\spirit-town`. Both downloaded ZIP copies have the same SHA-256 and were retained. Kiro opened this local `spirit-town` folder successfully on Janky. The UI shows Restricted Mode; folder trust has not been enabled. No game implementation or spec run began.


## Build 01 status log — November 26, 2026 (Kiro, vibe session)

- **Written, pending Director review:** `index.html`, `styles.css`, `src/input/input-interface.js`, `src/input/keyboard.js`, `src/input/touch.js`, `src/game/ride.js`, `src/game/render.js`, `src/game/audio.js`, `src/ui/debug.js`, `src/main.js`, and an updated `README_START_HERE.md` (Windows run steps plus a 13-point acceptance checklist).
- **Stack used for Build 01:** plain HTML/CSS/JS with Canvas 2D. There are no dependencies and no build step, and it runs from disk. Three.js is not adopted; the stack stays a Gate 1 decision.
- **Input:** keyboard and touch adapters are separate files that both return `{speed, lane, grab}` through `InputManager`. Game code does not read devices.
- **Placeholders:** the Town screen states the immediate house-access rule. The Rhythm Ride screen states that it is a separate ride. Neither is implemented.
- **Verified by Kiro (no browser):** all 10 files exist on disk; all 8 JS files pass `node --check`; a temporary Node logic test outside the project (19 checks) passed for the `{speed, lane, grab}` contract, keyboard lane/speed/grab, collect, no-double-collect, wrong-lane hint, quiet miss, respawn, and never-stopping speed.
- **Not verified:** the shell has not been opened in a browser on Janky or on the Android phone. Rendering, touch, audio and layout are untested.
- **Not done (by design):** no Balance Board, tilt or gamepad code; no drivers or hardware configuration; no artwork used; no repository, git init, publishing or `.kiro` specs/steering created.
- **Process note:** the first two writes of the new code files were dropped, while the edits to existing files landed. After the Director trusted the folder, the files were rewritten and confirmed on disk. The rewrite also fixed two issues from the first review: the lane chosen on the title screen no longer carries into the ride, and a duplicate `preventDefault` line was removed.
- **Next:** Director runs the checklist, then approves or requests fixes. Build 02 does not start without approval.


## Build 02 spec status — November 27, 2026 (Kiro)

- **Written:** `.kiro/specs/build-02-track-world/requirements.md` v2. This is the requirements only; there is no design or tasks file yet. It's awaiting Director approval, and D1–D5 and the performance targets are explicitly unapproved.
- **Recorded:** the Director's provenance statement for the track-world/tunnel set, in `ASSET_INVENTORY.md`, with per-file attribution pending verification. It is kept separate from the earlier 51-sprite set.
- **Reviewed (read only):** the reference build at `C:\Users\swing\Downloads\spirit-town-claude-build` (`src/game.js`, `input.js`, `main.js`). Nothing there was modified. The approaches adopted and rejected are listed in spec §0.4.
- **Measured:** dimensions and sizes of the new tunnel kit; the proposed 29-file manifest totals 4,553 KB. Four `tunnel/layers` files are byte-identical copies of pieces.
- **Baseline for spec R1:** SHA-256 of the three input files, recorded in the spec.
- **No code changed.** Build 01 is as tested by the Director. Nothing has been published.
- **Director decisions (Nov 27, chat):**
  - Space-to-grab stays as implemented for now. "Steer into the lane to collect" is deferred, not adopted.
  - The cart ride stays forward-view only. Pressing Up several times to reach higher items is an idea for the Rhythm Ride, not the cart ride.
  - The one-lane tunnel works as the junction. Tunnels should appear more often, with outdoor scenery kept between them.
  - Kiro does not generate illustrated art. The Director will keep supplying assets.
  - Next: the Director plays Build 01 and gives feedback before answering the spec's D1–D5 and R8.
- **Director playtest of Build 01 (Nov 27):** it plays the same as the Claude build. Some gems were missed. The Director asked for a player setting to show or hide the GRAB hint; this is not urgent and is not built yet.

## Build 02, part 1 — implemented, Nov 28, 2026 (Kiro)

Spec: `.kiro/specs/build-02-track-world/` (requirements v3, design and tasks approved by the Director on Nov 27). All 14 tasks are done. **No track-world or tunnel art is marked complete** until the Director reviews it in gameplay.

- **Built:**
  - track-world sky, moon, mist and side scenery;
  - lanes recoloured to the art and running to the bottom of the screen;
  - optional one-lane tunnel with a "Tunnel ahead" sign, crystal cave and moonlit waterfall/cliff route, with no penalty either way;
  - config object (first tunnel about 10 s in, then every 15–25 s; nothing ends the ride);
  - cart and passenger slot (empty until the Librarian's rear-view art);
  - GRAB hint on/off setting, saved on the device;
  - three new debug rows (art loaded, route, worst frame);
  - `?placeholder=1` (Build 01 look) and `?review=` links.
- **Verified by Kiro:**
  - `node tests/ride-logic.test.js`: **58 passed, 0 failed**. This includes the 19 Build 01 checks with unchanged assertions, the three input-file SHA-256 hashes (unchanged), tunnel timing, route choice without penalty, collecting and steering on both routes, fade timing, config limits, a 200-seed random-input sweep, and scenery placement.
  - Headless Edge took 14 screenshots (title, open, arch, cave, alt, exit, placeholder; at 1920×1080 and 800×360) into `docs/review/build-02/`. The Edge logs showed no page errors.
  - **Fallback:** in a temporary copy outside the project, a missing moon file fell back to the drawn moon, and stand-in images in the cart slot drew the passengers behind the cart body. No project file was changed for that check.
- **Fixed after the first screenshots:**
  - the cave walls now run to the screen edges, with more segments;
  - the track now reaches the bottom of the screen.

  `open`, `cave` and `exit` were retaken. The other screenshots predate these fixes.
- **Director playtest (Nov 28):** the cave is good but should have more walls; the outdoor scenery feels crowded. Kiro loosened the scenery spacing: lamps every 10 → 15 units, fences 6 → 15, trees 20 → 30, small props 4 → 7. Tests still pass. The screenshots were **not** retaken after this change.
- **Not verified:**
  - frame rate on Janky and the S23 (R8 needs the Director to read `fps` and `worst 5s`);
  - touch on the phone;
  - Chrome (only Edge was used).
- **Known minor issue:** at 800×360 the lantern and "GRAB!" can cover the MIDDLE lane label.
- **Nothing was published.**

## Build 02, part 2 — spec status, Nov 28, 2026 (Kiro)

- **Drafted:**
  - `.kiro/specs/build-02-pickups/requirements.md`, with questions Q1–Q6 unanswered;
  - `.kiro/specs/build-02-pickups/design.md`, which assumes the recommended answers.

  Neither is approved. No part 2 code has been written.
- **Art search (see `ASSET_INVENTORY.md`):**
  - no key sprite in the project, and the search outside it is incomplete;
  - `assets/track-world/librarian-v2/` (35 files) was found and inventoried. It has rear-view cat and bunny passengers but no rear-view cart;
  - `cave_segments_sheet.png` is in the project, contrary to a relayed note.
- **Shell problem:** from Nov 28, several shell commands came back with no output, and their output files never appeared. The Director asked Kiro to continue without the shell. Steps that need one are listed in design §10.

## Build 02, part 2 — implemented, Nov 29, 2026 (Kiro)

The Director approved the requirements on Nov 28 ("use the art in the temp folder and yes to all") and gave the go-ahead to build on Nov 29.

- **Built:**
  - lantern, key and gem pickups with one grab rule;
  - spawn mix 70 / 25 / 5 %, and one guaranteed key on every cave and waterfall route;
  - lane-gap rule;
  - its own floating text, glow and sound for each type;
  - HUD counts;
  - saved totals on the device (`src/game/inventory.js`), with "Clear saved items" behind a confirm;
  - `?review=pickups`.
- **Art used:**
  - lantern: `assets/temp/.../lantern-lit.png` (temporary; Director-approved);
  - gems: `assets/props/gems/*`;
  - HUD icons: `assets/props/ui/icon-lanterns.png`, `icon-gems.png`;
  - key: **drawn shape**, because no key art exists.
- **How checks were verified:** the shell returns output only for instant commands. Each test run writes a tag and a time to `tests/last-run.txt`, and Kiro read that file.
  - **Tests:** tag `p2b-final`, 2026-11-29 22:36:06: **88 passed, 0 failed**. This includes the 19 Build 01 checks (assertions unchanged), the 39 part 1 checks, the input-file hashes (unchanged), and 30 new part 2 checks.
  - **Syntax:** tag `syn1`: all 13 script files passed.
  - **Screenshots:** the 21:03 retake of title, open, arch, alt, pickups and placeholder-pickups, at both sizes. Kiro opened and looked at title, pickups and placeholder-pickups at 1920×1080.
- **Changed from the draft design:**
  - spawns every 1.4–2.2 s, not 0.9–1.5 s, to keep Build 01's calm pace;
  - the route key appears at 10 % of the route, not 30 %, so it arrives before the route ends.

  Both are recorded in design §9b.
- **Not verified:**
  - **sounds** (nobody has listened yet);
  - the confirm dialog and the saved totals surviving a reload in a real browser (the logic is tested with a fake store);
  - touch on the phone;
  - frame rate on Janky and the S23. Headless Edge showed 6 fps, which is meaningless there.
- **Looks to review:** the drawn key is small next to the lantern and gems; the art-mode lantern is small at grab distance.
- **Nothing was published.**
- **Director playtest (Nov 30):** "This was fun!" Reported issue: "the tunnel shows up small and doesn't grow until you are inside."
- **Fix (Nov 30):**
  - **Approach:** the arch is drawn up to 1.8× larger far away, easing back to the approved 1.3 lanes wide at the cart.
  - **Pass-through:** for 0.6 s after it arrives, the arch keeps growing around the cart (cave) or slides off to the side (waterfall route). It's drawn behind the pickups and cart, so nothing grabbable is hidden.
  - **Verified:** tests, tag `arch1`, 2026-11-30 23:00:39: **90 passed, 0 failed**, including two new archPass checks. The render.js syntax check passed (tag `syn2`). The `arch` screenshot was retaken at 23:01 and looked at: the arch is visibly larger far away.
  - **Not verified:** how the pass-through looks in motion; screenshots can't show it.

## Director standing instruction — Nov 30, 2026 (overnight)

> "Kiro may approve its own specs and tasks for submission prep and the gamepad test page. Do c (submission prep first, then the board test). Stop only for publishing, hardware, or anything that changes the approved story."

- **Repo:** `https://github.com/tivastreasures-ops/spirit-town-board`. Kiro fetched it as a logged-out visitor on Nov 30: it is empty and publicly visible.
- **The Director also asked:** "use everything you have access to so I can start fine tuning". Music and more assets are coming next. The Director may simplify the original story plans.
- **Kiro's reading of "publishing":** pushing to GitHub, turning on Pages, changing the repo's visibility, and anything on YouTube or Devpost. None of these will be done without the Director.

## Overnight work — Nov 30 to Dec 1, 2026 (Kiro, under the standing instruction)

- **Submission prep (done, not published):**
  - `LICENSE` (MIT, code);
  - `README.md` for judges, stating honestly that the board is not yet connected;
  - `docs/kiro-write-up.md` (draft, with *[Director: …]* notes to fill in);
  - `docs/ART_DISCLOSURE.md` (with draft Devpost text);
  - `docs/PUBLISH_CHECKLIST.md` (your steps: privacy check, push, About licence, Pages, video, bonus posts, Devpost);
  - `.kiro/steering/` `product.md`, `tech.md`, `structure.md` (written by Kiro from the quick-start templates);
  - `.gitignore`: scratch files, `_to_delete/`, and three personal records held back until you review them. `.kiro` is never ignored.
- **Board test, step B1 (done):** `input-lab.html` lists every gamepad the browser sees, with live axes and buttons, updates per second and a 10-second JSON sample. It's linked from the title screen. **Not tested with the board:** that needs you and the transmitter (task B1.2).
- **Fine-tuning prep (done):**
  - scenery variety from existing art: three blossom-tree kinds, plus rocks-with-flowers, mossy rocks and crystals. They load in the background, and the core sprite stands in until they arrive;
  - a **music slot**: put a file path in `MANIFEST.music.ride` in `src/game/assets.js`. A "Music: on/off" button then appears, and the choice is saved. Nothing plays until a track exists.
- **Checks:**
  - **Syntax:** all 14 scripts passed (tag `syn3`); `scenery.js` passed again after its fix (tag `syn4`).
  - **Tests:** tag `n30b` at 2026-12-01 00:04:24: **90 passed, 0 failed**. The run before it (`n30a`) found one failure: random picking could leave a required scenery kind out. The fix cycles through the kinds in order.
- **Not verified:** the music slot (no track exists yet); Input Lab with a real gamepad; the new scenery mix in motion.
- **Screenshots (Dec 1, ~00:05):** open, title, input-lab and pickups were retaken. Kiro looked at input-lab (it renders, showing "no controller", as expected in headless Edge) and open (a mix of tree kinds).
- **Local git (Dec 1):**
  - The repo was created (`git init -b main`) and committed as `be5d93c`. Read back from git: 288 tracked files, 12 of them in `.kiro`, the transcript not tracked, 0 uncommitted.
  - The remote `origin` is `https://github.com/tivastreasures-ops/spirit-town-board.git`. **Not pushed.**
  - Git first refused with "dubious ownership": the folder is owned by the Windows account `CodexSandboxOffline`, not `swing`. Kiro did **not** change the global Git settings. It used a one-off `-c safe.directory=…` flag on each command. Both push options are in the checklist.

## Dec 1, 2026 (early morning): music and 12/1 art from GitHub

- **What arrived:** Claude pushed two commits to GitHub `main`:
  - the music pack (18 MP3s, each with a MIDI file and a beat map) and a 60 s main theme;
  - 9 lanterns and 5 gems (marked final);
  - two steering notes (`music.md`, `assets-2026-12-01.md`).
- **Merged locally:** Kiro fetched both commits and merged them into its local work as `0b3454a`. There were no conflicts. Nothing was pushed. Kiro's local branch is now 3 commits ahead of GitHub, so **the push will work** with no extra steps.
- **Reviewed:** all 18 beat maps (by script), the README, both steering notes, and all 14 images (by eye and by colour). Findings and questions are in `docs/REVIEW_MUSIC_AND_ART_2026-12-01.md`.
- **Problem found:** `gem-pink-heart.png` and `gem-rare-star.png` have each other's picture. The source sheet is correct. Kiro has not renamed them.
- **No game code changed.** It's waiting for the Director's discussion later this morning.

## Dec 1, 2026: the Director's answers on music and art, and the changes made

**Answers:**
1. Switch the ride to the new lanterns and gems: **yes**.
2. Which lanterns: **"for now they all show up"** until further direction.
3. Main theme: **title screen**, and later the Rhythm Ride tutorial, which isn't built yet.
4. Rhythm Ride: easy by default, **yes**. Note-to-input mapping: the Director is still deciding.
5. The gem file swap: **Kiro fixes it**.
6. Music: made by Claude from MIDI. For Frog Legs Rag, from the original sheet music. All the songs are public domain.

**Changes:**
- **Pickups:**
  - all 9 lantern kinds appear, picked evenly from `pickups.lanternKinds` in config;
  - 5 gem colours, with the rare **star** added and picked evenly from `pickups.gemColors`;
  - every lantern kind counts as one lantern, and star gems are saved too.
- **Gem swap:** fixed in the manifest. `gemPink` points to `gem-rare-star.png` (the heart picture), and `gemStar` points to `gem-pink-heart.png` (the star picture). The files themselves were not renamed.
- **Superseded art removed from the game:** the temp lantern and the `-2` gems. A test checks this.
- **Loading:** the pickup art (about 2 MB) now loads in the background **after** Start is enabled, so the approved 1 MB start budget (R8) holds. Drawn shapes stand in for the first moment.
- **Main theme:** plays on the title screen only, from the first click or key press (a browser rule), and pauses when the cart ride starts. There's a Music on/off button on the title screen, and the choice is saved.
- **Disclosure updated** with the Director's music statement.

**Verified:**
- tests, tag `d1a`, 2026-12-01 01:26:12: **98 passed, 0 failed**. New checks cover the 9 lantern kinds being even, the star gem being collected and saved, the swap mapping, every pickup picture and the theme existing on disk, and no superseded art in use;
- syntax check, tag `syn5`: all scripts passed.

**Not verified:** the theme actually playing (headless screenshots have no sound; the Director should listen); how the new pickups look in motion.

## Dec 1, 2026 (about 2:15 AM): the key, and "I don't hear music"

- **Key:** the Director's key, `assets/props/gems/key.png`, was on disk (saved Dec 1, 00:07) but not yet wired in. It's a 1254×1254 RGBA PNG, 71 % transparent, showing a gold heart key with a ghost and a purple bow. It's now in `pKey`, so it replaces the drawn key. It's 1 MB, and it loads in the background with the other pickups.
- **Music:** Kiro checked it with headless Edge and the click-first rule switched off (`tools/music-check.ps1`, tag `m1`, 02:17:34). The browser console logged **"music playing: assets/music/main-theme/spirit-town-rag-main-theme.mp3"**, so the file loads and plays.
  - **Likely cause of the silence:** browsers block sound until the first click or key press. If that first click is **Start Cart Ride**, the theme starts and stops at once, because it plays on the title screen only.
  - **Fix:** the title screen now shows "♪ Click or tap anywhere to hear the music" until the first click. The console also notes whether the music is playing, waiting for a click, or couldn't load.
  - `index.html` was last changed on 11/30 at 23:58. That's expected: the music code is in `main.js` and `audio.js`, which were changed around 01:25.
- **New on GitHub (Claude, `ef0eee0`):** the steering note now says *"Tiva's instruction (12/1): play this song during the Tutorial and during Quick Play."* The Director told Kiro "title screen and the tutorial for the rhythm ride". **Open question:** is "Quick Play" a Rhythm Ride mode? Should the title screen keep the theme too? Until the Director answers, Kiro keeps the theme on the title screen.
- **Verified:** tests, tag `d1b`, 02:18:52: **98 passed, 0 failed** (this includes the key file existing). Syntax, tag `syn6`: no errors.

## Dec 1, 2026: Director playtest and decision on the main theme

- **Playtest:** the keys show correctly (the gold heart key). **No sound yet.** Kiro's headless check says the file plays, so the cause on the Director's machine is still unknown. Diagnosis pending (see the questions below).
- **Decision (Director):** the main theme plays on the **title screen**, in the Rhythm Ride **Tutorial**, and in **Quick Play**, a one-minute rhythm game. This matches Claude's steering note `ef0eee0`. Both Tutorial and Quick Play are part of the Rhythm Ride (Build 04) and are not built yet.
- **Correction (Director, Dec 1):** the main theme was made with **ElevenLabs**, not Claude. The disclosure and README are updated. Check the ElevenLabs plan's terms for public use and credit.
- **Director's ideas, thinking out loud (recorded as ideas, NOT decisions):**
  - The Rhythm Ride could be a walk through a haunted house, with the board's four corners as four coloured floorboards.
  - How do players grab with the board when seated? Should a Wii Remote and Nunchuk be added?

  **Conflicts to keep in view:** the master decisions call the old "ghost riding through a mansion" premise obsolete, *for the main game*. The rhythm setting was only ever a proposal, so a cozy (never scary) haunted house is open. The master decisions also say Wii Remote support is "desired, not required"; defer it unless it fits.
- **Gap found:** the main theme has **no beat map and no MIDI file**. Only the 18 rag tracks have them. A rhythm game needs timed notes, and the music steering note says beat maps must be generated, never made by hand. **Needed from Claude:** `spirit-town-rag-main-theme_beatmap.json` (and the `.mid`), in the same format as the others, before Quick Play can be built. The Director will ask Claude.

## Dec 1, 2026 (midday): pushed to GitHub

- **Music, "could not load":** the Director's browser console showed "music file could not load", then "waiting for a click or key press".
  - Kiro checked the file: a real MP3 (1,457,642 bytes, starting with an `ID3` header).
  - Every one of the 67 paths the game loads matches its real file name **letter for letter** (GitHub Pages treats capital letters as different).
  - The cause on the Director's laptop is unknown. The console message now also prints the browser's error code and the page address type, to help narrow it down.
- **Added:**
  - `docs/TUTORIAL_SCRIPT.md` (Ghost Girl's cart-ride tutorial, in 60-second and 20-second versions, for the ElevenLabs avatar);
  - `docs/ART_REQUEST_CHATGPT.md` (a prompt for the background layers and the rear-view cart, plus optional haunted-house rhythm pieces).
- **Credit fix:** the main theme was made with ElevenLabs. The Director owns it, on a paid account.
- **Verified:** tests, tag `d1c`, 2026-12-01 12:16:41: **100 passed, 0 failed**.
- **Pushed (Director asked: "push to git"):** `tools/push.ps1`, tag `push1`, 12:24:40, exit 0: `ef0eee0..8b5b8d9 main -> main`, and afterwards GitHub and local are **0 ahead / 0 behind**.
- **GitHub Pages:** not on yet. The link returned **HTTP 404** at 12:25. The Director needs to switch it on (Settings → Pages). Kiro can't do that, because it has no GitHub login.

## Dec 1, 2026: main-theme beat map from Claude (`d230212`, 12:27)

- **Merged** with a fast-forward: local and GitHub are 0 ahead / 0 behind (tag `g14`). Claude's steering note `assets-2026-12-01.md` gained a "Main theme rhythm map" section.
- **Kiro's read of** `assets/music/main-theme/spirit-town-rag-main-theme_beatmap.json`:
  - 104 BPM, 2/4, no swing, 60.03 s, 103 beats, 52 downbeats;
  - **193 notes: 97 easy, 96 medium, no hard tier** (the tune has no 16th notes, so hard would be the same as medium);
  - first beat at 0.629 s; last note (the closing chord) at 56.01 s, followed by silence;
  - same note fields as the rag beat maps.
  - **Source:** measured from the MP3 by software (no MIDI exists). Claude says the times are within about 16 ms of the real notes. **The pitch values are estimates: do not use them to choose lanes.**
- **For the Rhythm Ride design (not decided):** easy on the main theme is **much busier** than easy on the rags. That's about 1.7 notes per second, as little as 0.58 s apart, against 0.7–0.8 per second and at least 0.8 s apart on the rags.
  - For seated Balance Board play, Quick Play may need a gentler option, for example only the first beat of each bar (52 notes, about 1.15 s apart).
  - That would be the game **choosing which notes to use**, not editing the beat map (the music steering note forbids hand edits).
  - Director to decide when the Rhythm Ride is designed.

## Landscape on phones (Director, Dec 1)

- The Director asked for the game to turn sideways by itself on her phone. It already plays well in landscape when the phone is turned by hand.
- **Added:** tapping Start Cart Ride on a touch device asks the browser for fullscreen and a landscape lock (`goLandscape()` in `src/main.js`). **Android Chrome** supports this. **iPhone Safari does not** allow an orientation lock on the web.
- **Fallback:** while riding with the phone held upright, a "Turn your phone sideways to ride" screen covers the game (`#rotate`, CSS only). It never shows on the title screen, so Start can still be tapped.
- Fullscreen stays on after the ride until the player leaves it or the browser does. The rhythm of the ride is unchanged.

## Ride backgrounds wired in (Kiro, Dec 1 evening)

Claude's landscape change (above) was reviewed. It touches `index.html`, `src/main.js` and `styles.css` only; the three input files are unchanged (hash test passes).

- **Added:** the four 12/1 background layers (`assets/backgrounds/`) as a new manifest group, `backgrounds`. Drawing order: drawn sky gradient and stars, **sky picture**, moon, mist, **far hills band**, **near hills band**, **meadow**, then the lanes and everything else.
  - **Loading:** about 5.9 MB, so they load in the background after Start (the 1 MB start budget is kept). Each layer fades in over 0.6 s when it arrives (instantly with reduced motion). Until then, or if a file is missing, the drawn sky, hills and ground stay.
  - **Horizon bands:** screen-wide, with the bottom of the art (row 639 far, 661 near) on the horizon at 36 %. The blank rows under the art are cropped in code; the files are not edited.
  - **Sky:** covers the whole sky with its row 760 (just above the low fog) on the horizon, so the **wisteria corners are mostly cropped off** on landscape screens.
  - **Meadow:** its flat ground line (about row 400, where the cobble path vanishes) sits on the horizon, at one even scale (no stretching). The sides are cropped on landscape screens, so the cobble path fills the ground under the three lanes. The lane beds turn 60 % see-through once it is in.
- **Not changed:** gameplay; the cave (it still covers the backgrounds as it fades in); placeholder mode (`?placeholder=1` still shows plain shapes).

**Verified:** tests tag `bg2` (Dec 1 19:03): 101 passed, 0 failed, including a new check that the four layers exist and are not in the pre-Start group. `node --check` on every `src` file: no errors. Headless Edge screenshots at 1920x1080: `open` (taken before the meadow fix), `cave`, and `alt` (after the fix; looks right).
**Not verified:** the phone-size screenshots (800x360) were still being taken when this was written. Not yet seen on a real phone. Load time on mobile data.
**Open for the Director:** are these four pictures final? The sky's wisteria corners were not in the request. The near band's right-hand tree partly covers the moon sprite. The rear cart (`assets/cart/cart-rear.png`) and the Rhythm Ride pieces are still to come.

Later the same evening: the phone-size screenshots (800x360) finished and were checked by eye; they look right.

## Board Lab: direct Balance Board test page (Kiro, Dec 1 night)

**Why:** the Director connected the board and ran the jfedor2 transmitter, but the Input Lab page saw no controller. The transmitter showed "Receiver IP not set". It is the transmitter half of jfedor2's **HID Forwarder** (github.com/jfedor2/hid-forwarder): it sends readings to a separate **receiver**, a Raspberry Pi Pico or Pico W that plugs in by USB and acts as a game controller. Without a receiver, no controller exists for the browser to see. This explains the earlier result ("Janky can see it"; the browser cannot).

**Director's choice (Dec 1):** try reading the board directly in the browser with WebHID first ("yes go on"). Fallback: a Pico W receiver (hardware; the Director's call).

**Threshold:** the transmitter's "in use" threshold is **3 kg** (lowered with ChatGPT; that part of the chat was lost; Director confirmed the value, Dec 1).

- **Added:** `board-lab.html`, `src/ui/board-lab.js` and `src/ui/wii-board.js`. Separate page; the game and the three input files are untouched.
  - Press Connect board, pick the Nintendo device, and the page starts the board's sensors, reads its factory calibration (0, 17 and 34 kg per corner) and streams the four corner weights.
  - It shows the weight on each corner, the total, and a dot for the centre of balance.
  - "Record a 15-second test" saves `spirit-town-board-test.json`: still, then left, right, toes, heels. It includes a step-by-step log, so a failure can be diagnosed from the file.
  - Message layouts follow the public WiiBrew documentation of the Wii Remote and Balance Board.

**Verified:** tests tag `bl1` (Dec 1 20:21): 110 passed, 0 failed (9 new checks of the message and kilogram helpers, using made-up numbers). `node --check` on both new scripts: no errors.
**Not verified (at the time):** nothing had run against the real board yet.

## First recorded Balance Board session (Director, Dec 1, 20:28 PT)

The Director ran Board Lab from the GitHub Pages link on Janky (Chrome/Edge, secure context), with the transmitter closed. The recording is `docs/board-tests/2026-12-01-board-test.json` (public in the repo: the Director agreed, Dec 1). The Director later explained the unclear left/right: the old transmitter was still running and she did not follow the prompts. A second recording is pending. The B2–B6 design is drafted in `.kiro/specs/build-03-balance-board/design.md` (Director said yes to writing it; the design itself awaits approval). Summary by `tests/board-summary.js`.

**Verified, from the recording:**
- The browser talks to the board **directly over WebHID**: no transmitter, receiver or driver. Windows offered it as "Nintendo RVL-CNT-01" (vendor 0x057e, product 0x0306).
- Every start-up step worked: sensors started, sensor id `00 00 a4 20 04 02` (balance board), factory calibration read.
- **99 readings per second** for 15 s (1484 readings); largest gap 48 ms.
- Seated weight on the board: 13 to 21 kg, well above the 3 kg "in use" threshold.
- **Toes / heels is clear:** toes y = +0.78 on average, heels y = -0.68.

**Not yet clear:**
- **Left / right:** "lean left" gave x = +0.46 (the page calls + "right"), and "lean right" averaged +0.10 with a wide spread. Either the left-right direction is mirrored, or the leans were late or small. Needs a short second test.
- **Resting position is not centred:** sitting still, y = -0.54 (more weight on the heels) and x wandered (spread 0.21). The game will need a "sit comfortably" calibration at the start, and a dead zone.
- Not yet used by the game: no board adapter exists yet (Build 03, B2-B6 still unapproved).

## Third Board Lab recording: the good one (Director, Dec 1, 20:38 PT)

Old transmitter off, prompts followed. The Director says this one (`spirit-town-board-test (2).json` in Downloads) has the correct test; saved as `docs/board-tests/2026-12-01-board-test-3.json`. (The second file, 20:38:27, was a run-through just before it.)

**Verified, from the recording** (averages, skipping the first second of each step):

| Step | x (left - / right +) | y (heels - / toes +) | total kg |
|---|---|---|---|
| still | +0.12 | -0.29 | 13.1 |
| lean left | **-0.44** | -0.26 | 17.4 |
| lean right | **+0.49** | -0.37 | 17.4 |
| toes | +0.05 | **+0.81** | 14.3 |
| heels | +0.18 | **-0.89** | 21.0 |

- **All four directions are clear and correct:** left is negative, right positive, toes positive, heels negative. **Not mirrored**, so `flipX` stays off.
- **Steady when still:** spread 0.03 side to side, 0.01 front to back (the first test's 0.21 came from the transmitter running too).
- Resting centre is off-centre (x +0.12, y -0.29), so the "sit comfortably" centring is needed.
- Measured from that centre: left -0.55, right +0.37, toes +1.10, heels -0.60. Right and heels are the weaker directions.
- 98 readings/s; one gap of 184 ms in 15 s.
- The first "Connect" try showed no device (log: "No device chosen"); the second worked, about a minute later. **Director (Dec 1): before it worked, she had to disconnect the board and reconnect it with `devicepairingwizard`** (Win + R, `devicepairingwizard`, red sync button). So after the old transmitter has been used, the board may need re-pairing in Windows before the browser can see it. The connect screen (B2.5) and the README's board steps should say this.

**Fourth recording (20:45 PT):** the Director closed the transmitter, which had still been open, and ran the test again; it still worked. Saved as `docs/board-tests/2026-12-01-board-test-4.json`. Steadier still (spread under 0.01), all four directions correct. Her resting position had moved (x +0.32, y -0.43, against +0.12, -0.29 before), which confirms the game must find the centre at the start of each session, not reuse a fixed one.

**Numbers for the design (from this recording):** lane step at 0.22 from the centre (60 % of the weakest lean, right), re-arm under 0.10; speed dead zone 0.10, full speed at 0.45 either way. All in `config.js`, adjustable.

## Build 03 built: Balance Board in the game, Settings, still scenery, approved cart (Kiro, Dec 1 night)

**Director's instructions (Dec 1):** "yes and yes" = make recording 1 public **and** start the build. Later: re-centre at any time; a Settings screen with music on/off, collection sounds on/off and re-centre; trees, fences, lamp posts, waterfalls and anything else that moves but shouldn't become part of the still background ("fewer is better"); use the approved cart. Claude's note (`.kiro/steering/board-controls-2026-12-01.md`, merged) recommends the same re-centre, lean-by-weight steering, adjustable sensitivity and dead zone, and the 3 kg cut-off.

- **Balance Board (B2-B5):** `src/input/board.js` (new adapter, same `{speed, lane, grab}` contract) and `src/input/wii-board.js` (moved from `src/ui/`; Board Lab updated). The three original input files are unchanged (hash test).
  - **Connect Balance Board** on the title screen, shown only where WebHID exists (Chrome/Edge on a computer). After the first time, the board reconnects on page load without the device list.
  - **Sit comfortably:** 3 s after connecting; the resting position becomes the middle. Saved on the device.
  - **Re-centre any time:** Settings, a **Re-centre** button at the top of the ride, or the **C** key. Keys and touch carry on during the 3 s.
  - **Lean left/right** = one lane per lean (0.22 from rest; back inside 0.10 before the next). **Toes/heels** = faster/slower (dead zone 0.10, full at 0.45, smoothed 0.1 s). Steering already uses lean divided by total weight (Claude's point 2). Under 3 kg = ignored. All values in `config.js` → `board`.
  - **Grab:** automatic in your lane while a board player is on the board (`ride.autoGrab`, collects at 1.5 units); the front button also grabs. Keyboard and touch rides are unchanged.
  - **Disconnect or readings stalled over 0.5 s:** the ride carries on, a short note says keys and touch still work. If the browser lists no board, the message explains the re-pairing steps.
  - Debug readout (F3): board status, readings/s, kg, auto-grab, raw x/y and distance from rest.
- **Settings screen** (title → Settings): Music on/off (moved here), **Collection sounds on/off** (new; saved), Re-centre Balance Board (when a board is connected).
- **Still scenery:** side pieces are now a short fixed list (9 on the main track, 7 on the waterfall route) drawn at fixed distances; they no longer slide along with the track. Only the rails and ties, pickups, the tunnel arch and the cave walls move. Placeholder mode (`?placeholder=1`, the Build 01 look) is unchanged.
- **Cart:** `assets/approved-2026-11-29/cart/cart-rear-empty.png` with Cat Girl (`librarian-v2/cat-rear-sit.png`) behind the seat-back, per `docs/ART_APPROVED_2026-11-29.md`. It loads right after Start with the pickups; the drawn cart shows for the first moment.

**Verified:** see the test tag in the commit below. Tests include replays of recordings 3 and 4 through the real mapper (still = no lane change and cruise; left → left lane; right → back right; toes faster; heels slower), a pretend board answering the real start-up messages, re-centring mid-ride, disconnects, blocked storage, no-WebHID browsers, auto-grab, still scenery, and the cart paths.
**Not verified:** **nobody has ridden the game with the real board yet.** Not yet seen in a browser: the Settings screen, the cart's size and Cat Girl's position, and the still scenery layout. **No claim of Balance Board support until the Director's recorded ride (B6).**

**Pushed:** commit `941c74f`, confirmed on GitHub and on the live page.

## Director's first rides with the board (Dec 1, late)

Director's notes (screen recordings only so far; a recording of her and the screen together is next, for B6):
- **Feet only is a little hard.** Even after re-centring, her feet were not always in the same place. **Sitting on the board is easier.** (So seated-on-the-board is a real way to play; no code change yet. The sensitivity numbers may need retuning from a seated recording.)
- **The scenery needs to move after all** ("you were right and I didn't understand"). Kiro put the moving scenery back exactly as it was before Dec 1 (the Nov 28 spacing).
- **Pickups were too close together in time.** Spawn gap raised from 1.4-2.2 s to **2.2-3.2 s** (`config.js`, `pickups.spawnEverySec`).
- **Idea recalled (not decided):** one original idea was that the colour of lantern you choose changes what you see. Logged for a later design; not built.
- The Director is checking on ChatGPT's Rhythm Ride work, and liked the 20-second tutorial; she will send it.

These two changes (moving scenery, wider spacing) were held back so the live game did not change during her recording.

**Later the same night:**
- **Music during the ride:** new Settings switch, "Music during the ride", on by default (Director: "I wanted to hear music when I played... let that also be a toggle and we'll stick to the theme on a loop for now"). The main theme loops during the ride. The main Music switch still silences everything.
- **Claude's board-test notes** (`docs/board-tests/README.md`, stills, a 40 s reel, the 20 s tutorial clip) merged. The Director reports leaning **left** is harder than right, and at about 0:23 the board acted as if leaned the wrong way until she re-seated. Recording 4 agrees: her left lean from rest was the weaker (about 0.34 against 0.43). **Lane step lowered from 0.22 to 0.18** (re-arm 0.10 to 0.08), still six times the 0.03 sitting-still wobble. A Board Lab recording made sitting ON the board would let this be tuned properly.
- The 20 s tutorial script did not change from `docs/TUTORIAL_SCRIPT.md` (Director). Where the clip plays in the game is not decided yet.

## Dec 1-2 night: How to Play, track art, Rhythm Ride (Build 04), side-view art request

- **Pushed earlier:** `b038c24` (moving scenery, wider pickup spacing, ride music switch, easier lean) and `8ad3e00` (**How to Play** button: plays `assets/tutorial/tutorial-20s.mp4`, then Start Cart Ride; title music pauses during it).
- **Track art (Director: "fix the tracks to match the art work"):** each lane is now drawn from `track-straight-large.png` itself. Rows 180-230 of the picture (one tie and its stones) repeat down the lane in perspective and scroll with the cart. Far away it fades to a plain bed so it doesn't shimmer. The drawn rails stay as the fallback. Checked in a headless Edge screenshot (800x360): the art and the approved cart show.
- **Rhythm Ride, Build 04** (Director: "Let's get the rhythm game done"; design in `.kiro/specs/build-04-rhythm-ride/design.md`): Tutorial and Quick Play on the main theme, plus 18 rag songs at Easy/Medium/Hard; four floorboard lanes in the haunted hallway; keys D F J K / arrows, touch, Balance Board corners; kind results, no penalties.
- **Side view:** `docs/ART_REQUEST_SIDE_VIEW.md` lists the six pieces ChatGPT should make at one scale, with seamless repeats and a fixed rail line, for the waterfall-and-bridge route seen from the side.
- **Director's notes recorded:** in Claude's version grabbing used left, right and forward reaches at different heights (Director looking for the screenshot; not built). The story may become stills with speech bubbles (Director).

**Verified:** tests tag `r4a` (Dec 2 01:12): 163 passed, 0 failed (new: all 19 songs copied with identical note times; chart rules; judging with no penalty; board corners). `node --check` on every `src` file: no errors.
**Not verified:** the Rhythm Ride has not been played by a person yet; not tried on the board; music sync not checked by ear. A headless screenshot (`docs/review/build-02/rhythm-1920x1080.png`) shows the hallway, the four pads and gems coming down; gems were then made smaller and the pads taller (not re-shot). The top progress bar looked full in that screenshot, which may be the headless clock; check in a real browser.

## Rhythm Ride: floorboards come to you, gems as rewards (Director, Dec 2)

Director after playing: "the rhythm game is fun but HARD and that's just the easy version." Her idea, built:
- **No gems on the way in.** The glowing floorboards themselves slide toward the player; their colour shows which lane to press.
- **Catching a board gives a gem or a lantern of its colour**, in turn (amber: gold gem / gold star lantern; teal: blue gem / teal butterfly lantern; pink: pink heart gem / pink star lantern; violet: purple gem / purple star lantern). They are added to the saved collection, the same as the cart ride's. *(Kiro: the colour pairs and the gem-then-lantern order.)*
- **Every 10 caught in a row also gives the rare star gem**, with the special chime.
- **Quick Play test: a quarter of the beats** (every 4th easy note: 25 boards, about 2.3 s apart). Tutorial and songs unchanged.
- Results say how many boards were caught and the gems, lanterns and stars won.

**Verified:** tests tag `r4b`: 167 passed, 0 failed (new: quarter chart, colour rewards, gem-then-lantern, star after ten in a row). `node --check` clean.
**Not verified:** not played by a person or shown in a browser since this change. The Director has more notes coming.

## Tunnel growth fixed (Dec 2)

Director, with `docs/reference-screens/claude-build/`: frame 02 (huge close-up of the portal) is how Kiro's tunnel looked and is **not correct**; frames 01, 03, 04 are the target, where the tunnel grows larger gradually as the cart approaches. Change in `render.js`: the arch's width now grows by the same proportion every moment of the approach (a tenth of the screen when it appears, 1.3 lanes at the cart), instead of plain perspective plus a boost. The pass-through no longer swells to 2.4 screen widths; it grows to about one screen width and fades quickly into the cave. Not yet seen in a browser.

## Rhythm Ride: feels more like walking (Dec 2)

Director: "It doesn't feel like someone walking, but it was fun! Maybe the tiles need to be angled a bit?" Changes in `rhythm-render.js` (drawing only; timing and rules unchanged):
- **Longer, angled planks:** each floorboard is drawn as a long plank lying along the floor (7 depth units), so it narrows toward the window in perspective instead of a flat square.
- **Walking motion:** a gentle step bob and side sway in time with the song's tempo, and the view drifts slowly toward the far window over the song (zoom up to 1.14). Off when the system asks for reduced motion.
- **Plank joints** slide toward the player along every lane, so the floor itself seems to move under you.
- **The hallway shows behind the menus** (song list and results) instead of a blank screen.

**Verified:** tests tag `walk1`: 167 passed, 0 failed. Headless screenshot shows the hallway and dimmed lanes behind the results card.
**Not verified:** the moving planks, bob and sway have not been seen mid-song (the screenshot reached the results screen) or played by a person.

## Rhythm Ride: walk down the long hallway to the window (Dec 2, director decision E)

Director after playing: "Bob is too much... the hallway needs to move, so the window at the end is small and the end of the game is a close up of the window." Claude supplied `assets/rhythm-ride/hallway-long.png` and `window-closeup.png`. Changes in `rhythm-render.js` (drawing only):
- **Step bob removed.** A tiny side sway remains (about a sixth of before; none with reduced motion).
- **The long hallway grows toward you over the song**, zooming around the far window, slowly at first and faster near the end, like walking down a hall (1x to 2.5x by the last floorboard).
- **After the last floorboard the window close-up fades in** and settles, so the song ends looking out at the moon and the town. The results screen sits over the close-up; the song list sits over the start of the long hallway.
- The first `hallway.png` stays as the fallback if the long one is missing.

**Verified:** tests tag `hall1`: 167 passed, 0 failed (includes "every loaded path matches a real file", now with the two new pictures). `node --check` clean on the three edited files.
**Not verified:** not seen in a browser mid-song; the 2.5x zoom may look soft (the pair was upscaled from 1280 x 720, per its README).

## Start flow, menu, balance board help, Dec 2 music (Dec 2, director decisions A, C, F1 and the music update)

- **Title:** the logo, six drifting wisps (still with reduced motion) and the Start plate. Nothing else. The old title buttons moved: touch, debug, GRAB hint and clear saved items to Settings; board connect to the new help screen. The Town placeholder is no longer reachable from the menu (it was a "not built" page; the Town is still a required feature).
- **First launch:** Start fades into the 20 s tutorial clip (Skip button, Esc), which fades into the menu. Remembered on the device (`spiritTown.introSeen`), so later launches go straight to the menu; the clip stays under How to Play.
- **Menu:** art buttons (Cart Ride, Rhythm Ride, How to Play, Balance Board, Settings) on `station-all-lit.png`, with the saved totals. Until the blank plates arrive, each button is `assets/ui/button-plate-original.png` (corrected Dec 2: an earlier version of this note said `button-start.png`) with its baked "Start" covered by a purple panel and the game's own text. The game picks up `assets/ui/spirit-town-logo.png`, `ghost-wisp.png`, `button-plate.png`, `button-plate-hover.png` and `button-plate-pressed.png` by itself when they appear. Every Back button and Esc now go to the menu.
- **Balance board help** (Cat Girl on the board): pairing, connecting, two ways to ride, and what to do if it fails, with the Connect button. Generic "balance board" in the copy; the only brand name is the device name in the pairing list. Cat paw pictures not in yet.
- **Music update** (`.kiro/steering/music-update-2026-12-02.md`): pulled the new ElevenLabs pop, rock, country and K-pop versions; `tools/build-beatmaps.js` now copies 22 versions (country for The Entertainer and Frog Legs Rag, K-pop for Maple Leaf Rag) and never reads pitch. The Style list only shows versions a song has; the Play button shows the real length. **Sparse Easy:** if a song's Easy notes average more than 2 s apart (`rhythm.sparseGapSec`), Easy uses its downbeats instead. That applies to the_entertainer rock (12 Easy notes in 58 s), frog_legs_rag country (13 in 58 s) and maple_leaf_rag pop (19 in 47 s). Checked that same-size mp3 pairs are different files (different SHA-256; same length at a constant bitrate). Disclosure updated.

**Verified:** headless screenshots of the title, menu and help screen (1920 x 1080, `docs/review/build-02/`). Tests: see the tag below.
**Not verified:** the intro fade and Skip, hover and pressed looks, the menu on a phone, and the new songs with their beat maps by ear.

## Sound effect files (Dec 2, `.kiro/steering/sfx-2026-12-02.md`)

Claude delivered ten ElevenLabs sound effects in `assets/sfx/`. Listed in `assets.js` (`MANIFEST.sfx`) and played by `audio.js`:
- **Cart ride:** lantern, gem and key pickups use their files. The cart rolling loop plays only while the cart ride runs, at 30% volume under the music, and its playback rate follows the cart's speed (0.8x to 1.25x). The ghost whoosh plays on entering and on leaving the cave.
- **Rhythm Ride:** the hit sound on every caught floorboard (it replaces the gem and lantern chimes there), the miss sound, very soft (20%), once per frame at most, and the ending sting once, as the window close-up starts to fade in.
- **Ready, not yet heard:** the station chime and Honey Bunny's giggle are loaded and named (`station`, `giggle`), but the station ending and the Honey Bunny screen are not built yet.
- **Still code-made:** the "whiff" for a missed grab and the rare-star chime (not in the list). If any file fails to load or play, its code-made stand-in plays instead; nothing throws.
- The Settings switch is now called **Sound effects** (it covers the roll too).
- **Not wired in, on purpose:** Ghost Girl's full tutorial narration (`assets/voice/`), as instructed. The 20 s tutorial video is unchanged.
- Disclosure: sound effects and voice added (ElevenLabs).

**Verified:** see the test tag below (new checks: all ten files listed and present, file plays instead of the code chime, both fallbacks, roll loop volume and speed cap, roll stops off the ride, the switch silences everything, narration not referenced in the code).
**Not verified:** none of the sounds heard in a browser yet; the volumes are first guesses.

## Dec 4 late morning: Rhythm Ride tutorial pattern (branch `tutorial-dec4`, NOT on main; Claude merges if checked by 12:30)

Director's board test this morning: Quick Play works on the board (16 of 25 caught, 8 on the beat, "SO FUN"), but the Tutorial (random floorboards) was too hard. The Tutorial is now a fixed pattern on the main theme's beat (`config.js` `rhythmTutorial`, `ST.Rhythm.buildTutorialChart`):
- **Round 1, fours:** left toes x4, left heel x4, right heel x4, right toes x4, alternating toes (left, right) x4 pairs, alternating heels x4 pairs. **Round 2, twos** and **Round 3, ones:** the same order with 2 and 1. **Round 4:** an 8-press mix (seeded, never the same corner three times running).
- **Pace:** one press every 2 beats (about 1.15 s, `stepBeats`); a different corner never on the next beat (`changeBeats` 2). **Rests:** 2 extra beats between moves, 4 between rounds (config floors: never below 2 and 4).
- **Cues:** the corner's name ("left toes", with the key for keyboard players) shows one beat before its floorboard lights (`cueBeats`); the floorboard lights one beat before the press (`lightBeats`). Only that floorboard is shown and its pad at the line glows. "Rest your feet" shows in the gaps, with the next round's name.
- **No misses count:** no miss sound, a miss doesn't break the run, the HUD shows "Caught: n" (no "of N"), and the results say "Tutorial done!" with what was won.
- **Length:** 64 presses, about 1 min 50 s. The theme repeats under it (clock follows the repeat); no move is placed across the quiet end of the theme.
- Quick Play and the songs are unchanged. `?review=rhythm-tutorial` opens it for screenshots.

**Verified:** 289 passed, 0 failed (13 new: the round order, on the beat, rests, no different corners on back-to-back beats, the repeat, cue names, forgiving misses). Screenshots: see `tests/tut-steps.txt`. **Not verified:** played on the board or by ear; the looping seam of the theme in a browser.

## Dec 4 morning: `fixes-dec4` merged into main (Director: "merge the game")

- **Board name:** the help screen said "Nintendo RVL-CNT-01" for the pairing list and the Connect list. That is the Wii Remote's model number (the board reports it over Bluetooth, see recording 3). The text now says **Nintendo RVL-WBC-01** "or a similar Nintendo name", so either name the player sees matches. The game finds the board by vendor and product number, not by name, so nothing else changed. README already said RVL-WBC-01.
- **Pairing step** (Director: the normal Bluetooth pairing doesn't work for her): the help screen's step 1 now says Win + R, `devicepairingwizard`, and to remove an old listing first, matching the README. Step 3 also mentions the keyboard icon.
- **Side view:** the 1920x1080 screenshot showed a strip of bare blue sky under the rail strip (the strip ends at 90% of the screen height). It is now filled with dark ground. Also seen, kept on purpose: two moons (the sky picture's moon peeks over the far-waterfall picture, which has its own). Director: "it is a spirit world!" The README says so, so judges know it's a choice.
- **Cave:** screenshot looks right (walls meet the track, no navy gaps).
- **Merge:** `tests/pmerge.ps1` commits on `fixes-dec4`, merges GitHub's main, syntax-checks, runs the tests, takes the side-view screenshot, pushes the branch, then pushes it to main only if the tests passed (a fast-forward of main; no force).

**Verified:** see `tests/merge-steps.txt`. **Not verified:** the side view, board corners and plate hover on the live site in a browser; the Director's waterfall ride and Board Lab check are still needed.

## Dec 4 overnight: branch `fixes-dec4` (NOT on main; Claude merges only if the screenshots are clearly better)

1. **Board calibration.**
   - *Re-centre:* the 3 s step now ignores its first 40% (1.2 s). Pressing C or the Re-centre button means leaning toward the computer, and that lean used to become the "resting" position, which would explain drift that re-centring did not fix. The new centre replaces the saved one straight away, a reload loads the new one (test), and the player sees "Centred ✓" (ride HUD, Settings, help screen). The step's message says "Sit back, hands off the keys".
   - *Rhythm Ride corners:* the centring step now also keeps the resting weight and each corner's resting weight. A press is one corner gaining `rhythm.cornerPressOn` (12%) of the resting weight, about 1 kg for 8.5 kg seated feet. It re-arms below 6%, and a different corner becoming the strongest presses straight away. Before, a press was a lean of 0.25 from rest that only re-armed back inside 0.12 of rest; with a wrong centre it would never re-arm, which would explain feet registering nothing. An older saved centre without corner weights uses the old rule until the next re-centre.
   - *Board Lab:* new live corner meter (left toes, left heel, right heel, right toes) using the game's own centring and press rule, with the press line, the resting weight, the kg needed and a list of presses.
   - *Help screen:* "Seated setup: put the board flat on the floor in front of your chair, with your heels and toes both on the board."
   - *Tests:* settle ignores the reach; Re-centre replaces the saved centre and survives a reload; the corner rule; the Director's recordings 3 and 4 replayed through the new rule (still = nothing, toes = a toes board, heels = a heel board, same presses with 25% lighter feet). The three hashed input files are untouched.
2. **Plate hover, third attempt.** Likely cause found: the plain `button:hover { background:... }` shorthand is more specific than `.plate`, so on hover it reset each plate's background size, position and repeat (a corner of the picture: half a plate or a gold swirl). It now skips plates. The three plate pictures are also stacked in every plate button, and hover and press only move layers (no picture swap). Screenshots use `?hover=` and `?press=` to show plates mid-hover.
3. **Cave walls:** with the layout rebuild on, rock fills from each screen edge to the track's outer edge down to the bottom of the screen, the wall pictures' inner edge sits on the track edge, and the fixed corner rocks (squeezed and cut off) are gone.
4. **Tunnel scale:** near walls, pillars and overhead arches no longer fade out before the cart; they keep growing with depth and pass off the screen edges. The entrance arch is now 1.3 lanes wide in the world, drawn through the same perspective as the ties, and keeps coming at the cart's speed after it arrives, so you ride through it. `layout.archDepthScale: false` brings back the Dec 2 steady growth (the Director rejected a sudden close-up then, reference frame 02).
5. **Side view** (Director, Dec 3 11:29 pm: the trigger is taking the left or right route instead of a tunnel). On the waterfall route, from 15% to 85% of the way through (`config.js` `sideView`), the view fades to the side: moon sky (fixed), far waterfalls (a tenth of the speed), tall waterfalls and the fence strip (half speed), the rail strip tiled at the cart's speed (0.12 of the screen height, never stretched), and the cart with Cat Girl on the rail. Pickups float ahead along the rail, and any that reach the cart are collected, since there are no lanes to aim at. The 13 MB of side-view art loads last, in the background; until all of it is in, the ride stays forward (`ride.sideAllowed`). Not used yet: `stone-bridge.png` (its rail would need lining up). `sideView.enabled: false` turns it off. Tests: the waterfall route turns to the side and back, the cave never does, pickups in any lane are collected in the side view, and nothing changes without the art.

**Verified:** see `tests/dec4-steps.txt` (the script runs the syntax check and tests before pushing the branch). **Not verified:** nothing seen in a browser or on the board by Kiro; the corner threshold (12%) needs the Director's Board Lab check; real hover needs a mouse.

## Dec 3, 8 pm: fixes from the Director's first-time play test (pushed to main)

- **Automatic first-time flow, no clicks** (only Skip and "Tap to begin" are optional): title -> story-1-2 -> the first cart ride (45 s, `config.js` `firstCartRideSec`; later rides keep 90 s) with Ghost Girl's tutorial voice (`assets/voice/ghost_girl_tutorial_full.mp3`, music turned down while she speaks) -> story-3 -> story-4 -> Quick Play starts by itself -> results -> after 6 s the station lights up -> First Visitor -> the card goes on by itself after 13 s -> story-5 -> menu. The 20 s tutorial clip is no longer in this flow; it stays under How to Play. Extra first-ride keys moved to 3, 9, 15, 21, 27 and 33 s so all of them reach the cart inside 45 s.
- **No caption plate on the story** clips or stills (MVP); the lines stay in `story.js` behind `SHOW_CAPTIONS`.
- **Rotate prompt:** set by the game only when a touch screen is really taller than wide (and the screen reports portrait), never during a story clip; a tap closes it until the phone is turned again.
- **Rhythm Ride taps:** measured from the canvas edge and matched to the four floorboards as drawn at the hit line (they were quarters of the screen, wider than the floor). The pad that took a tap flashes with a bright outline.
- **Cat Girl:** her head and shoulders, above the seat-back, are drawn over the pickup arriving in her lane and its gold ring. Cart size unchanged.

**Verified:** see `tests/main-steps.txt` (the push script runs the syntax check and tests before pushing).
- **First ride waits for Ghost Girl** (Director: "extending til she's finished is fine"): it ends at 45 s or when her 60 s explanation finishes, whichever is later, never past 75 s (`firstCartMaxSec`). If the voice can't play, the ride ends at 45 s.

**Not verified:** not played through in a browser by Kiro.

## Dec 3 evening: story clips, game flow, layout fixes (branch `layout-rebuild`, not on main)

- **Story clips** (`src/ui/story.js`, replaces `storybook.js`, which is no longer loaded): story-1-2 on a fresh start (then the 20 s tutorial the first time, then the menu); story-3 after the first cart ride; story-4 right before the first Quick Play, cutting straight into the song; story-5 after the First Visitor on the first unlock, then the menu. Each plays once per save (`spiritTown.story.<id>`); Clear saved items resets them. "Skip ›" appears after 1 s; Esc skips. Captions are the `assets/voice/README.md` lines word for word on the gold story plate, from the narration start. If the browser refuses sound, a "Tap to begin" card asks once; if a clip fails, the still page plays with its Princess mp3 and caption. Never muted; no music under the clips. Story in the menu replays every chapter seen so far.
- **Unlock (item 7):** needs the first cart ride AND the first Quick Play played, plus 10/10/5/3 (`Unlock.ready`).
- **Station picker (item 8):** after the unlock, Station opens a route (Crystal Cave / Waterfall) and lantern (amber, teal, pink, violet, all colours) choice over the lit station. A chosen route is taken at every arch whichever lane the cart is in; a colour makes 70% of lanterns that colour (`config.js` `lanternColors`, `chosenLanternShare`). Lanterns are not drawn dimmer or brighter by colour yet. The lighting sequence plays only the first time.
- **Item 9:** the station card is the gold story plate along the bottom. **Item 10:** saved items on one icon plaque in the menu's top-right; the Station plate shows the progress (icons and have/need) before the unlock; the ride counts sit on a matching plaque.
- **Fix 1:** cart width 0.9 -> 0.63 lanes, and Cat Girl raised in the cart (`passengerOffsets` y 0.55 -> 0.8). Scaling alone could not help: she scales with the cart, so the seat-back hid the same share of her. **Fix 2:** in art mode the GRAB hint is a pulsing gold ring around the pickup, no text. **Fix 3:** the cave's flat navy gaps are filled with a dimmed back wall made from the mid cave-wall picture, plus an extra pair of near walls halfway between segments near the cart. **Fix 4:** junction tiles end at left/right arches (none for middle-lane arches). **Fix 6:** lane spacing is capped at width / 3.3 so all three lanes stay on screen in portrait.
- **Not done:** side view (waits for the screenshots of fixes 1 to 3); plate aspect ratio after Claude's 900 px plates (check after the merge).

**Verified:** nothing run by Kiro (the shell does not execute commands). `tests/pe.ps1` runs a syntax check, the tests and the screenshots before pushing the branch.
**Not verified:** not seen in a browser; the cave back wall and Cat Girl's new height need the screenshots.

## Dec 3 plan, part E: layout rebuild (branch `layout-rebuild`, not on main)

- **E1 One camera:** in art mode the lane spacing is 0.42 x screen height (`config.js` `layout.laneOfHeight`), never shrunk by a narrow screen. The horizon pictures keep their shape: sized as if the screen were 16:9 at its height (or to the width on wider screens) and centred, so narrow screens crop the sides. Placeholder mode keeps the Build 01 look.
- **E2 Scale sheet** (`config.js` `layout.sizes`, heights in lanes at the cart): lamp post 2.0, low fence 0.6, blossom trees 3.2 (all tree kinds), bush / flowers / rocks 0.5, crystal 0.8, waterfall 5.0, cliffs 4.5, station 6.0 (not drawn in the ride yet), lantern 0.45, gem 0.35, key 0.4, cart width 0.9. Items not on the sheet (the waterfall splash) keep their old size.
- **E3 Track:** `assets/track/track-3lane-tile.jpg` drawn in two-pixel slices with perspective, centred on the middle lane at each distance; about one tile pixel per screen pixel across at the cart. Ties every 0.7 world units (`layout.tieZ`) so the track looks foreshortened; it fades to the bed colour past about z = 25 to avoid shimmer. **Bends:** everything drawn through the camera shifts sideways by `bend` x z^2 lanes, drifting slowly left and right (`layout.bend`, `layout.bendPeriod`; 0 = straight). None in review screenshots. The older track picture stays as the fallback until the tile loads.
- **E4 Layers** already ran sky, horizon, ground, track, props, pickups, cart; unchanged. New: pickups just ahead in the cart's lane are drawn in front of the cart, so the cart and Cat Girl never hide them (C5).
- **Not done yet:** E3 junction tiles (the ride has no branch point; the tunnel is an arch in a lane), E5 side view (no side-view mode exists yet; it needs a trigger in the ride), Cat Girl's size.
- **E6:** `tools/layout-shots.ps1` takes open, pickups, arch, cave, alt, title and menu at 1920x1080, 2340x1080 and 1080x2340 into `docs/review/layout/`; `tests/pe.ps1` commits them to the branch.

**Verified:** see `tests/branch-steps.txt` after the branch push (tests and screenshots run there).
**Not verified:** not seen by Kiro. At 1080x2340 (portrait) the outer lanes will be partly off screen, as E1 asks ("a narrow screen shows less to the sides"); phones show the "turn sideways" prompt in portrait.

## Dec 3 plan, part C (small fixes)

1. **Lane labels removed** everywhere (both drawing modes). The "Tunnel ahead" chip now shows an arrow (◀ ▲ ▶) instead of a lane name.
2. **Debug panel off by default.** Settings, F3 or `?debug=1` shows it.
3. **Android landscape:** Start (on the title) asks for fullscreen, then a landscape lock; Cart Ride asks again. If the lock fails or the phone is held upright, every screen after Start shows "Turn your phone sideways to play" (it was the ride only). **Not tested on Android Chrome by Kiro**; the Director's phone test is needed.
4. Ghost Girl cheers unchanged (lanterns 1, 5, 10, 15...). 5. Cat Girl's size: left for part E.
- Disclosure: the Director's tool answers (ElevenLabs image tools, by Claude) for the First Visitor, Honey Bunny, track tiles, side-view rail strip, cat paws, title and menu backgrounds, storybook edits; smaller logo noted.

## Dec 3 plan, part A follow-up (the funnel always reaches the unlock) and part B (title, menu, storybook)

Director's answers on part A: keep help screens open, routes stay open, keep 10/10/5/3, and make the first runs always reach it.
- **First cart ride** (`config.js` `firstRun`, `Ride.setBoost`): five extra guaranteed keys at 12, 28, 44, 60 and 76 s of riding, on top of the tunnel keys, and a spawn mix of 55% lanterns, 40% gems, 5% keys. Normal amounts once a cart ride has finished.
- **First Quick Play:** a star for every 5 floorboards caught (no streak needed). Normal rule (10 in a row) after one finished Quick Play. New saved flag `spiritTown.quickDone`, cleared with Clear saved items.
- **Test:** a pretend player who lets every 5th item go by plays a first cart ride and a first Quick Play; the totals must reach the unlock, and the same player without the first-run extras gets fewer keys and stars.
- **Part B:** the new logo (`assets/ui/spirit-town-logo.png`) on the title and menu; `logo-original.png` retired. The four new wisps. Title background `title-background.jpg`; the ride is no longer drawn behind the title, menu, story, station or tutorial. Menu background `menu-background.jpg`. Plates named directly in CSS (the Director's final ElevenLabs plates), one picture per state. The menu now has Story and Station; the two rides are large, the rest smaller in a grid so seven buttons fit a laptop screen.
- **Storybook** (`src/ui/storybook.js`): three pages with the Director's captions in a band at the bottom; tap, click, Space, Enter or the right arrow for the next page (fade and slide); Skip and Esc leave at once. First launch: Start, storybook, the 20 s tutorial, then the menu. Later: Story in the menu. The main theme plays under it.
- Start now also asks phones for fullscreen and landscape (part C3, started early).

**Verified:** see the push result (tests run by the push script; the Kiro shell is not running commands).
**Not verified:** none of it seen in a browser. The new logo file is 3.5 MB, so the title may take a moment on a phone.

## Dec 3 plan, part A: station ending and unlock (`.kiro/steering/director-plan-2026-12-03.md`)

- **Unlock rule** (`src/game/unlock.js`, numbers in `config.js` `unlock`): saved totals across both rides reach 10 lanterns, 10 gems, 5 keys, 3 stars. Stars are the rare star gems and are not also counted as gems.
- **Short cart ride:** ends after `cartRideSec` (90 s, decision B4) with the station chime. Then the station sequence if the totals were just reached, otherwise the menu, where Rhythm Ride now glows.
- **Sequence** (`src/ui/station.js`, `#screen-station`): lights off, building lit, all lit (1.4 s cross-fades, a chime on each), the First Visitor fades in at 72% opacity on the platform, the ending sting, then the card "Spirit Town is still being built. More is coming soon." Any key or tap jumps to the card; another goes to the menu. The unlock is saved before the sequence starts, so skipping loses nothing. Runs once, at the end of whichever ride crosses the line; the menu's Station item replays it after that.
- **Menu before the unlock:** Cart Ride glows, then Rhythm Ride after the first finished cart ride; Station is dimmed with the hint "Light the station to open: 4/10 lanterns · ..."; the Rhythm Ride offers only Tutorial and Quick Play ("More songs open when you light the station"). Story, How to Play, Balance Board and Settings stay open (help must always be reachable).
- **Settings > Clear saved items** also resets the unlock and the finished-cart-ride flag.
- **Not done:** routes are not locked before the unlock (the cave/waterfall choice works as before).

**Verified:** new tests written (unlock numbers, stars not double-counted, hint caps, flags survive reload and clear, blocked storage, step order and sounds, pictures exist). Not run by Kiro: the Kiro shell stopped executing commands; the push script runs them before pushing.
**Not verified:** not seen in a browser.

## Dec 3: blank plates, Ghost Girl cheers

- **Plates:** Start and every menu button now use the same `.plate` rules: one picture per state (`button-plate.png`, `-hover`, `-pressed`, Claude, 672 x 225), the game's text on top, and every plain-button style (colour, border, rounded corners, minimum height) switched off. Start no longer has the original "Start" picture hard-wired. The purple panel that covered the baked text on the old plate is removed once the blank plate loads; with it, the plate's frame showed above and below the panel, which is what looked like stacked frames. The dark rounded panel behind the menu column is gone.
- **Ghost Girl cheers** (`src/ui/cheer.js`): lower-left corner during the cart ride; welcome line at the start, "First light! Keep rolling." on the first lantern, then a rotating cheer on lanterns 5, 10, 15 ... Each line about 3 s, then fades. Bubble above her, never beside, so it stays off the left lane; on touch screens she sits above LEFT/RIGHT. She never catches taps.
- **Later, from the Director's laptop screenshots:** on hover and press, Start and How to Play showed half a plate (a large gold curl and an offset purple box). The three plate files are clean, so the cause is the glow filter plus zoom animation (Chrome redrew the plate in pieces). Removed: hover and press now only swap the picture. Likely also the "grid" on click; to be confirmed by the Director.
- **Earlier note, not found:** the "grid" the Director saw when pressing Start. Not reproduced in the code or the headless screenshots; waiting for her phone photos.

**Verified:** tests 188 passed, 0 failed (new: cheer lines and order, sprites exist, plate rules, Start uses the plate rules, cheer placement rules).
**Not verified:** none of this seen in a browser or on a phone yet.

**Music quieter (Dec 2, later):** Director, playing on her phone: the music was louder than the sounds. Main theme 0.35 -> 0.22, Rhythm Ride songs 0.8 -> 0.55. Sound effect volumes unchanged. Not yet heard on the phone.
