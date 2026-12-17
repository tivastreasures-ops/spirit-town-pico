# SPIRIT TOWN — MASTER DESIGN DECISIONS & KIRO HANDOFF

**As of November 18, 2026 | Single starting reference | Not a claim of an existing build**

> Preserved to file on November 19, 2026, exactly as consolidated by the Director. This file is the source of truth going forward; update it only when the Director confirms changes. The status labels (APPROVED / PROPOSED / VERIFIED / NOT VERIFIED) are part of the record and must not be smoothed over.

---

## Purpose and status

This document consolidates prior decisions for Spirit Town (formerly Ghost Railway), the Kiroween 2026 Resurrection game. The game has **NOT** been built yet. The Wii Balance Board has been tested successfully with the original Wii and Wii Fit, but connection to Windows/Android or Spirit Town remains unverified. Where decisions evolved or conflict, this document marks them rather than guessing. The user wants a playable submission finished by **DECEMBER 1**, ahead of the contest deadline **December 4, 2026 at 2 PM PT**.

## 1 | Project identity and core promise — APPROVED

Spirit Town is a cozy, humorous, magical town between the living and spirit worlds. Not all residents are dead. The entry is for Kiroween's Resurrection category. The resurrected object is the original Nintendo Wii Balance Board; Kiro is the required game builder. The first chapter centers on the ghost railway, restoring the lights, arriving in town and meeting its residents. Tone is welcoming, playful and mysterious, never scary or punishing.

## 2 | Player and opening — APPROVED

The story begins at 2:14 AM at a moonlit railway station. The player chooses a name and an identity: Human, Ghost or Something Else. The identity is changeable later, with modest cosmetic/dialogue differences; it must not require three story branches. Ghost Girl welcomes and guides the player. Help and hints are optional, accessible when wanted, rather than interrupting constantly.

## 3 | Game loop, town and ending — APPROVED DESIGN, SCOPE TO BE TRIMMED

Player chooses a lantern before a railway ride; lantern color affects what is illuminated or what secrets are revealed. Changing lantern is possible between rides. If the player has no lantern, a loaner is available. The ride involves collecting lanterns, keys and gems, with cozy exploration and secrets rather than punishment. The first accessible town area is a compact square with a noticeboard (gossip, hints and optional errands), a home, and a handful of residents. Lanterns/keys/gems have distinct functions; gems support decorative rewards. The chapter ends with lights restoring to the map/town, a spontaneous celebration, a mysterious new passenger, and an illuminated window at the player's house. Residents' different reactions and bigger mysteries unfold on later visits.

**House access ruling:** the player's house is available **immediately upon arrival**, with the house key/return method and persistent inventory. A recent preliminary five-scene MVP suggestion put the first home visit at the END; this is **NOT an approved replacement**. When writing specifications, preserve early access to the house and treat the ending as a **return to it, not its first unlock**.

## 4 | Residents — APPROVED CAST, DEPTH DEFERRED

- **Ghost Girl** — guide/host.
- **Auntie Means-Well** — kind but unreliable witness.
- **Honey Bunny** and **Best Bestie** — residents with personalities to define in detail.
- **Kit** — human shopkeeper; the family-run shop is **Orbit and Wonder**, with the first name Kit passed down through generations.
- **The Librarian** — magical being, connected to the library, brilliant and distractible.
- **Neighbor** — unusual household, including **Leonardo**, a small mischievous dragon who knowingly borrows, hides, trades, returns or forgets belongings.

Additional resident conversations and favors are optional; do not make every character essential to the initial MVP. Residents may first appear in silhouette and grow clearer when lights return.

## 5 | Controls and accessibility — APPROVED INTENT, UNTESTED IN GAME

The entire game must remain playable without uncommon hardware. Touchscreen (Android phone) and keyboard are independent baseline inputs. Wii Balance Board is the showcase resurrected controller and needs a demonstrated working integration for a strong Resurrection entry. Wii Remotes and ordinary joystick/gamepad are desired input options, not required to hold up the first playable shell. Use a replaceable input abstraction mapping controls such as steer/move, collect, interact and rhythm tap; never couple story logic to a specific physical device.

Balance Board candidate modes: standing gentle weight shift; seated tapping/pressing its four corners, potentially two corners or zones if four cannot be reliably distinguished. Board has four pressure sensors, **not** four discrete buttons. Measure resting pressure, detect changes and debounce; distinguish tapping from sustained leaning and cross-talk. Support Gentle / Standard / Playful settings independently of physical controller. Seated play and low-motion comfort are priorities. No physically attached joystick, soldering or controller surgery in this Resurrection MVP. Software joystick emulation is worth exploration, but not a committed implementation.

A Windows Bluetooth bridge is a candidate for receiving sensor data and forwarding commands to the game if direct Android Bluetooth access fails. This is a proposal, **not verified architecture**. No working board connection to phone or computer has been confirmed. Wii Fit success does **NOT** establish four individually accessible sensor channels.

## 6 | Rhythm game — RECENTLY APPROVED FEATURE; DETAILS PROPOSED

A short optional replayable rhythm challenge belongs in Spirit Town, inspired by the user's enjoyment of timing precision and retrying harder Nightbringer/Ruri Tunes levels. It should have immediately responsive inputs, clear hit/miss feedback, timing/latency calibration, replay and escalating challenge. Four note lanes aligned with Balance Board corners are a proposed design, **NOT yet validated technically**. Three difficulty levels and a lantern-signal musical setting are initial MVP proposals, not historically locked choices. Use original/licensed-for-use audio. Touchscreen responsiveness is important; calibration cannot repair missed hardware touches.

## 7 | Visual world and assets — APPROVED DIRECTION; INVENTORY NOT VERIFIED

Cozy whimsical supernatural storybook environment with moonlit railway station, lanterns, rail cart, glowing town-square lights, a small home and magical residents. Initial visual look book and character/story illustrations were generated in earlier chats, but asset locations, dimensions, licenses, usable formats and completeness have **NOT** been audited. Do not claim art assets are ready for import until files are located and inspected. The 'Cat Girl and the Missing Lamp Lights' Unity pop-up prototype is a separate experiment, **NOT** Spirit Town's playable Kiro build.

## 8 | Platform, delivery, Kiro process — DECISIONS + PROPOSALS

Approved goal: Spirit Town playable on a Samsung/Android phone WITH OR WITHOUT Balance Board, and also testable on a computer. Proposed efficient implementation: mobile-friendly browser game deployed at a public URL, with responsive landscape presentation, plus Windows hardware bridge if required; framework and host remain **UNSELECTED** until the first Kiro spec/architecture review. An APK is NOT a prerequisite for the first playable game unless the user later directs otherwise.

Required Kiroween practices from our saved primer: work must be built with Kiro and documented; public GitHub repo with open-source license and `.kiro` directory at root; under-three-minute public demo video showing the running project on intended device. Preserve original code history and disclose any pre-existing work if needed. Use Kiro specs (requirements.md, design.md, tasks.md), concise steering files and small tested milestones; avoid speculative agent loops and expensive hooks until justified. Credits: 4,000 Kiroween bonus credits were shown redeemed/available, 0 used at screenshot time; current balance must be rechecked later. User target: **COMPLETED submission by December 1**, not merely a draft.

## 9 | MVP: tentative production slice — PROPOSAL REQUIRES LOCK

A complete, approximately 7–10-minute first chapter: moonlit station + name/identity + lantern choice; one controllable railway ride with a few pickups; compact town square, optional noticeboard and 1–2 meaningful resident moments; short replayable rhythm activity; restoration of lights, a celebration, mysterious arrival and closing house moment. House should already be available on arrival, per earlier approved decision. Save/resume and touch/keyboard support are baseline proposals. Board-backed rail interaction must be tested and recorded for the Resurrection claim.

The goal is **not** a giant world, multiple train routes, all residents' quests, elaborate furnishing, procedurally generated mysteries or extra minigames. Proposed 'five scenes' is one way to package the slice, not an instruction to overwrite story order or approved house access.

## 10 | Current verified vs unverified

**VERIFIED (hardware):** original Wii boots and displays on TV, Wii Fit operates, and Wii Balance Board successfully completes the Wii Fit Walking Test after pairing. Samsung Bluetooth discovered Nintendo RVL-WBC-01 but pairing/streaming was not demonstrated. Screenshot confirms 4,000 Kiroween bonus credits present in the Kiro account (zero used at that moment).

**NOT VERIFIED:** Any Spirit Town source code, playable game, published URL, Kiro `.kiro` folder, GitHub repo, app runtime, controller bridge, raw four-channel sensor stream, actual mobile playthrough, asset inventory or submission. There is no pre-existing Spirit Town game to audit.

## 11 | First implementation gates (not marked complete)

- **Gate 1:** Confirm blank project and pin a framework/host after comparing simplicity and browser/input needs.
- **Gate 2:** Kiro generates requirements/design/tasks preserving this decision document; explicitly identify contradictions for director review.
- **Gate 3:** Create minimal mobile/desktop runnable shell with a publicly testable link.
- **Gate 4:** Implement first railway loop and input abstraction with touchscreen/keyboard.
- **Gate 5:** Establish real Board sensor bridge and recorded control session.
- **Gate 6:** Add story/rhythm/ending and saved progress; smoke-test on actual phone.
- **Gate 7:** Public repo, license, `.kiro`, demo, write-up, verified Devpost submission by Dec 1.

## 12 | Open decisions to make consciously

1. Choose framework/deployment after evidence, rather than assume.
2. Select exact initial art files after inventory.
3. Confirm how Wii Balance Board pairing/bridge works on actual Windows hardware.
4. Decide final 7–10-minute story order while preserving immediate house access.
5. Determine minimum acceptable rhythm-game feature set if time is tight.
6. Decide which residents are present in the first town square.
7. Decide whether gamepad/Wii Remote support can be completed without threatening the December 1 deadline.

## Source documents / historical notes

- Spirit Town — Build & Resurrection Running Log (hardware evidence and snapshot): <https://docs.google.com/document/d/1afLEfetC6Hf7be4Ykw5fJlOirwMr8aYjmTtzBVT3lhs/edit>
- Kiro Primer and Write-Up Log for Kiroween (older planning and rules; **IMPORTANT: includes OBSOLETE 'ghost riding through a mansion' starter prompt; DO NOT USE AS CURRENT GAME PREMISE**): <https://docs.google.com/document/d/1ApGwm0gCZSm0m4UbYnymUMjMq72LM13ze_bW9lmWPpU/edit>
- Historical design discussions: Nov 3 consolidated Spirit Town decisions, Nov 6 hardware tests, Nov 12–13 mobile/controller/rhythm exploration, and Nov 18 scope/deadline discussion. These were discussion records, not all separately saved in an authoritative design bible. Source of truth going forward: this master decision document, updated when the Director confirms changes.

---

## Addendum — recorded November 19, 2026 (confirmed by the Director via chat; verified against official sources)

These entries are part of the record. They do not alter the approved decisions above except where explicitly noted.

### History: how the cart ride came about

A haunted house walk-through controlled by the Wii Balance Board was explored and **confirmed as viable** (concept validation in earlier discussions — no playable build ever existed). The Director then **pivoted to the rail-cart ride**, which became Spirit Town's first chapter. This explains why some early notes may reference a haunted-house walk-through; it is history, not the current premise. This is also why seated, weight-shift input matters: the walk-through's core verb (moving by shifting weight) survives in the ride's lean-to-steer verbs.

### New reference documents preserved alongside this file (Nov 19, 2026)

- **`Kiro_Quick_Start_for_Spirit_Town.md`** (prepared Nov 18, 2026 by @Cat Mom) — tactical Kiro onboarding: what Chat/Spec/Steering/Hooks are, steering file templates, a five-prompt build order (keyboard ride first, board last), credits strategy, judge-readiness checklist. Reconciled against this document:
  - Its stack recommendation (Three.js + GitHub Pages + MIT) is a **PROPOSAL for Gate 1**, consistent with §8's "framework and host remain UNSELECTED."
  - Its MVP ("The Railway Lights": ~2-minute ride, 3 lanes, 5 lanterns + 3 keys, difficulty picker, arrival screen) is **narrower than §9's approved 7–10-minute chapter**. One scope must be locked at Gate 2; recommended resolution is a tiered lock (CORE ride / FRAME chapter / SHOWCASE board+rhythm). Not resolved here — it is the Director's call.
  - It adds a third input candidate not in §5: **phone tilt** (DeviceOrientation) on Android Chrome over https, using the same lean verbs as the board.
  - Its finding that the S23 cannot read the board directly (Bluetooth Classic; no WebHID on Android) is **verified** against external sources (see research brief §4).
  - One citation in it is broken (`OscarIHG/wii-board-module`, 404) — replacement identified in the research brief.
- **`Kiroween_Research_Brief.md`** (Nov 19, 2026) — verified contest rules, past-winner analysis, current public builds, and board-bridge tooling.

### Contest facts verified against the official rules (kiroween.devpost.com, fetched Nov 19, 2026)

- Submission deadline **confirmed: December 4, 2026, 2:00 PM PT**, no extensions. Judging Dec 16, 2026 – Jan 29, 2027; winners ~Feb 3, 2027. The internal Dec 1 target stays as the buffer.
- Credit rules: request form by **Dec 1, 12:00 PM PT**; redeem codes by **Dec 4**; redeemed credits expire **Dec 31, 2026**.
- Judging criteria (equally weighted): Potential Impact, **Technological Implementation (Kiro usage)**, Design, Innovation/Idea, Presentation — each 20%.
- Required submissions: public **GitHub** repo (not GitLab/Bitbucket) with an OSI license visible in the About section; **`/.kiro` at repo root, never gitignored (disqualification risk)**; **YouTube demo video < 3 minutes** showing the intended device, no third-party copyrighted music; a **write-up on how Kiro was used** (IDE/CLI/Web/Crew, custom agents, hooks, spec-driven development, steering, MCP, property-based testing, Kiro powers).
- **Hardware clause:** judges may require physical access to proprietary hardware (the Balance Board qualifies) on request; failure to provide access may mean disqualification. Mitigation: hosted game fully playable without the board + recorded board session + readiness to demo live.
- **Pre-existing work disclosure required:** the earlier-generated art (§7) must be disclosed in the submission.
- 16,625 registered participants as of Nov 19, 2026 (2025: 4,957 participants, 747 submissions, 66 winners).
- Kiroween 2025 Grand Prize went to **Kiro InteractionKit** — a gesture-input template (hand/face/head tracking → game controls). Input-device creativity can win; the Balance Board strategy is validated.
- 2026 project gallery not yet published as of Nov 19, 2026; no public Wii Balance Board or rail-ride entry found on GitHub.
- Cheap bonus prizes to claim: Bonus Blog (2,000 credits, top 100 qualifying) and Social Blitz (#KiroweenHackathon26 post, 5 winners) — both earned by publishing during the submission period.
