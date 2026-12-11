# Spirit Town — Kiro Handoff Prompt (v3)

**How to use:** Commit `Spirit_Town_Master_Decisions.md`, `Kiro_Quick_Start_for_Spirit_Town.md`, and `Kiroween_Research_Brief.md` into the new repo under `docs/`, then paste the block below into Kiro's spec workflow as the opening instruction.

**Changelog:** v1 was the first gap analysis. v2 carried the master decisions (story, cast, house-access ruling, honest hardware status). v3 adds what the quick-start and today's research verified: exact contest rules and dates, the five judging criteria, the full submission compliance list, the input build order (keyboard → phone tilt → board), verified Balance Board tooling, the credits discipline, and the tiered scope lock.

```text
We are starting Spirit Town, a Kiroween 2026 Resurrection entry. Do not write
application code yet.

STEP 0 — SOURCES OF TRUTH (read all three, in order)
1. docs/SPIRIT_TOWN_MASTER_DECISIONS.md — every product decision, the cast,
   scope, hardware status, plus a Nov 19 addendum with verified contest facts.
2. docs/Kiro_Quick_Start_for_Spirit_Town.md — how Kiro works (Chat, Spec,
   Steering, Hooks), steering templates, prompt order, credits strategy.
3. docs/Kiroween_Research_Brief.md — verified contest rules, judging criteria,
   past winners, current competition, Balance Board tooling.
Where any input conflicts, flag the conflict for director review in the spec;
never resolve one silently.

CONTEXT (verified facts — do not change or re-derive)
- Spirit Town (formerly "Ghost Railway"): cozy, humorous, magical town between
  the living and spirit worlds; not all residents are dead. Welcoming, playful,
  mysterious; never scary or punishing. Non-horror.
- Resurrected hardware: original Nintendo Wii Balance Board (RVL-WBC-01). Only
  verified: it pairs and works with a real Wii and Wii Fit. NOT verified: any
  connection to Windows/Android/this game; raw four-channel sensor streaming.
- Contest: submission deadline December 4, 2026, 2:00 PM PT, no extensions.
  Internal target: fully submitted by December 1 (buffer). Judging criteria
  are five equally weighted 20% items: Potential Impact, Technological
  Implementation (Kiro usage), Design, Innovation/Idea, Presentation.
- 16,625 participants registered. The 2025 Grand Prize went to a gesture-input
  template (Kiro InteractionKit) — input-device creativity can win.
- Nothing exists yet: no code, repo, build, URL, bridge, or audited assets.
  The 'Cat Girl and the Missing Lamp Lights' Unity prototype is a separate
  experiment. The old primer's 'ghost riding through a mansion' premise is
  OBSOLETE. Do not use either.

HARD COMPLIANCE CHECKLIST (from the official rules — treat as requirements)
- Public GitHub repo (NOT GitLab/Bitbucket) containing everything needed to
  run; open-source license file detectable in the repo About section.
- /.kiro directory at repo root showing specs, steering (and later hooks).
  NEVER add /.kiro or subfolders to .gitignore — disqualification risk.
- Demo video: under 3 minutes, public on YouTube, showing the game on the
  devices it was built for (Android phone AND desktop), original audio only.
- Write-up on how Kiro was used (docs/kiro-write-up.md, started early): which
  Kiro surfaces we used (IDE/CLI, Chat, Spec, Steering, Hooks), what each
  contributed, and how spec-driven development compared to vibe coding.
  Honest coverage only — we record what we actually did.
- Disclosure of pre-existing work: earlier-generated art (look book,
  character illustrations) is pre-existing and must be disclosed.
- Hardware clause: judges may require physical access to the Balance Board.
  Plan for it; the recorded board session is the primary evidence.
- Project must be newly created during the submission period (after Oct 30).

WHAT TO PRODUCE NOW (spec workflow, gated)
1. Steering: the director will create .kiro/steering/ files BY HAND (no
   credits) from the quick-start templates, updated so product.md reflects
   the master document (full chapter shape, immediate house access, cast,
   cozy non-punishing tone), tech.md marks the stack as a proposal pending
   the architecture review, and structure.md keeps the {speed, lane, grab}
   input contract. When the Librarian's ride brief arrives, its story lines
   replace product.md's story lines.
2. requirements.md: user stories with EARS-format, testable acceptance
   criteria. Tag every requirement [APPROVED], [PROPOSED — needs director
   lock], or [UNVERIFIED RISK — needs a feasibility gate]. Include the
   compliance checklist above as requirements.
3. A "Contradictions and open decisions" section. Known starters: the
   five-scene variant that put the first home visit at the END is superseded
   (house access is immediate; the ending is a return home); rhythm difficulty
   levels and the lantern-signal musical setting are proposals; board modes
   are proposals pending hardware validation; MVP size (see SCOPE LOCK).
4. STOP after requirements.md and wait for explicit director approval before
   drafting design.md. Same approval gate before implementation begins.

SCOPE LOCK (the director must pick one at the requirements review)
Tiered model, built in this order, cut bottom-up never top-down:
- CORE (ship-safe): complete polished ride — moonlit station start, one
  ~2-minute rail journey, 3 lanes, lanterns/keys pickups with distinct
  functions, difficulty picker (Gentle / Standard / Playful), arrival screen
  where the railway lights come on, save/resume, keyboard + touch + tilt.
- FRAME (the chapter): station name/identity choice (Human/Ghost/Something
  Else, changeable, cosmetic/dialogue differences only), Ghost Girl guidance,
  opt-in hints, town square with noticeboard and 1–2 resident moments, early
  house access with persistent inventory, ending as a RETURN home (restored
  lights, celebration, mysterious new passenger, lit window).
- SHOWCASE (video heroes): Balance Board seated session with calibration and
  recorded evidence; short optional replayable rhythm activity.
The director chooses: CORE only, CORE+FRAME, or CORE+FRAME+SHOWCASE.

APPROVED PRODUCT SHAPE (spec it; do not relitigate)
- Opening: moonlit railway station at 2:14 AM. Ghost Girl welcomes and guides.
  Help/hints are opt-in, on demand, never constant interruption.
- Lantern: chosen before the ride; color affects what is illuminated or
  revealed; changeable between rides; a loaner exists for players with none.
- Ride: cozy exploration and secrets; no punishment. Lanterns, keys and gems
  have distinct functions; gems support decorative rewards.
- Town: compact square with a noticeboard (gossip, hints, optional errands),
  the player's home (available IMMEDIATELY on arrival), and a handful of
  residents. Chapter ending: lights restore to the town, a spontaneous
  celebration, a mysterious new passenger, an illuminated window at the
  player's house — a RETURN, never its first unlock.
- Cast (approved): Ghost Girl (guide/host); Auntie Means-Well (kind but
  unreliable witness); Honey Bunny and Best Bestie (personalities to define);
  Kit, human shopkeeper of the family-run shop Orbit and Wonder (name passed
  down generations); the Librarian (magical, brilliant, distractible); the
  Neighbor (unusual household including Leonardo, a small mischievous dragon
  who borrows, hides, trades, returns or forgets belongings). Residents may
  first appear in silhouette and grow clearer as lights return. Not every
  resident is essential to the MVP; extra conversations and favors optional.

INPUTS — BUILD ORDER AND HARDWARE TRUTH (verified Nov 19, 2026)
- Order: (1) keyboard first — the game must be complete without uncommon
  hardware; (2) phone tilt next (DeviceOrientation in Chrome on Android over
  https, same lean verbs as the board, calibration + deadzone + tap-to-start);
  (3) Balance Board last, only once (1) and (2) work.
- One input interface: every input mode returns the same {speed, lane, grab}
  object. Story logic never couples to a device. One file per input mode.
- The board talks Bluetooth Classic; Android browsers cannot read it (no
  WebHID on Android) — the phone gets keyboard/touch/tilt, the board is a
  desktop story. Candidate bridge paths, to be evaluated in the design spike,
  not assumed: (a) Windows app jfedor2/wii-balance-board-hid-transmitter —
  board becomes a STANDARD GAMEPAD (Gamepad API, no WebHID), updated Nov 2026,
  documents the Windows 11 blank-PIN pairing workaround (devicepairingwizard);
  (b) WebHID direct in desktop Chrome/Edge (experimental reader exists:
  drebel/wii-balance-board-webhid); (c) ESP32 running Bluepad32 streaming all
  four corners over Wi-Fi; (d) Raspberry Pi + xwiimote streaming four-corner
  data. Board has four pressure sensors, not buttons: measure resting
  pressure, debounce, distinguish taps from sustained leaning, handle
  cross-talk; fall back to two corners/zones if four are unreliable.
- Seated play and low-motion comfort are priorities. Gentle / Standard /
  Playful settings independent of controller. No soldering or controller
  surgery. Software joystick emulation: explore, do not commit.
- Wii Remote and conventional gamepad support: desired, not required; defer
  unless it clearly fits before December 1.
- A GitHub Pages page (https) cannot open a plain connection to a helper on
  the home network: for board demos the game is opened from the helper or
  locally; the public link stays keyboard + tilt. Handle this deliberately.

PLATFORM AND DELIVERY
- Targets: Samsung/Android phone (with or without board) and computer.
  Mobile-friendly browser game at a public URL; responsive landscape
  presentation. No APK prerequisite.
- Stack proposal to confirm at the architecture review (Gate 1), not assume:
  plain HTML/CSS/JavaScript with Three.js, static hosting on GitHub Pages,
  MIT license. Alternative lighter 2D stacks may be proposed with evidence.
- Save/resume and touch/keyboard support are baseline proposals to spec.
- Performance targets are not locked: propose measurable targets (frame rate,
  load time, asset weight) for approval rather than inventing numbers.

RHYTHM MINIGAME (approved feature; details proposed; SHOWCASE tier)
Short, optional, replayable; immediately responsive inputs; clear hit/miss
feedback; timing/latency calibration; replay; escalating challenge. Four note
lanes aligned to board corners is a PROPOSED design pending technical
validation. Three difficulty levels and a lantern-signal musical setting are
proposals to confirm. Original or licensed-for-use audio only. Calibration
cannot repair missed hardware touches.

ASSETS
Approved direction: cozy whimsical supernatural storybook — moonlit station,
lanterns, rail cart, glowing town-square lights, a small home, magical
residents. Earlier-generated art exists but is UNAUDITED: include an asset
inventory step; do not mark any asset ready until files are located and
inspected; select exact files after inventory; disclose pre-existing art in
the submission description.

CREDITS AND PROCESS DISCIPLINE (4,000 credits, one grant, no top-ups)
- Model set to Auto (named models cost ~1.3x for the same task).
- Spec mode for big pieces, Chat for small fixes; never a one-line fix in
  Spec mode. Thinking/wording/story happens outside Kiro; finished prompts
  get pasted in. Broken things get specific "fix only that" asks.
- Hooks stay OFF until the ride works; then one cheap hook near the end
  (e.g., "when a spec task finishes, add a line to docs/kiro-log.md").
- Small tested milestones; no speculative agent loops; start the Devpost
  draft submission early and save drafts often.
- Bonus-prize tasks during the submission period: one public blog post about
  Kiro + this build (top 100 get 2,000 credits) and one social post starting
  with #KiroweenHackathon26 (5 win Pro+). Cheap; do both.
- Current credit balance must be rechecked on the usage page before planning.

GATES AND PROPOSED SCHEDULE (adjust only with director approval; hard wall
Dec 4, 2:00 PM PT)
- Gate 1 (Nov 19-20): credits verified on the usage page; blank project;
  hand-written steering files; stack/host confirmed or amended with evidence.
- Gate 2 (Nov 21-22): requirements.md approved (scope lock decided),
  then design.md and tasks.md approved. All contradictions surfaced.
- Gate 3 (Nov 23): minimal mobile/desktop shell with a public test link.
- Gate 4 (Nov 25): CORE ride complete on keyboard; touch support.
- Gate 4.5 (Nov 26): phone tilt input + calibration; smoke test on the S23.
- Gate 5 (Nov 27-28): board bridge spike — try the jfedor2 transmitter path
  first (board-as-gamepad), then WebHID, then ESP32/Pi; recorded control
  session captured for the Resurrection claim.
- Gate 6 (Nov 29-30): FRAME story beats and/or rhythm per the scope lock;
  save/resume; one hook enabled; polish pass; smoke test on the actual phone.
- Gate 7 (Dec 1): demo video on YouTube, blog post, social post, README +
  license + Pages live, kiro-write-up.md finished, Devpost submission entered
  and verified. Buffer Dec 2-3; wall Dec 4, 2:00 PM PT.

DEFINITION OF DONE
- A judge can complete the experience on an Android phone (touch/tilt) and on
  a computer (keyboard) from the public link, with no crashes.
- Balance Board integration is demonstrated in a recorded session and in the
  demo video; behavior without the board is graceful and complete.
- All compliance items verified: public repo + license in About, /.kiro at
  root not gitignored, video < 3 min on intended devices, write-up complete,
  pre-existing art disclosed, submission verified on Devpost.
- Every requirement is met or consciously descoped with director sign-off.
```

## What changed in v3 (why this version exists)

1. **Exact contest compliance replaced generalities** — GitHub-not-GitLab, license visible in About, `/.kiro` never gitignored (explicit disqualification risk), YouTube video under three minutes on the intended devices, no third-party music, and the required Kiro write-up topics.
2. **Judging criteria are now design inputs** — five equally weighted criteria, with Kiro usage alone worth 20%; the process section plans honest coverage of the write-up topics instead of hoping.
3. **Input build order made concrete and evidence-based** — keyboard → phone tilt → board; board bridge candidates verified on Nov 19 (jfedor2's board-as-gamepad Windows app is the new front-runner; WebHID, ESP32/Bluepad32, and Raspberry Pi paths retained). The broken `OscarIHG/wii-board-module` citation is replaced.
4. **The scope conflict is now a single explicit decision** — CORE ride / FRAME chapter / SHOWCASE board+rhythm, tiered and cut bottom-up, resolved at the requirements review rather than left implicit between the quick-start and the master document.
5. **Credits discipline and bonus prizes added** — Auto model, Spec-vs-Chat split, hooks off until late, blog post + #KiroweenHackathon26 post for the free bonus lottery, Devpost draft early.
6. **Hardware clause incorporated** — judges may require physical access to the board; the recorded session plus readiness to demo live is the mitigation.
7. **Schedule compressed to real dates** — gates mapped against Nov 19 → Dec 1 internal, with the Dec 4, 2:00 PM PT wall stated as non-negotiable.

## Relation to the other files

- `Spirit_Town_Master_Decisions.md` — decisions and status; its Nov 19 addendum records everything v3 encodes.
- `Kiro_Quick_Start_for_Spirit_Town.md` — Kiro mechanics and prompt order; v3 defers to it on tactical prompts (1, 2, 3A, 3B, 4, 5) and steering templates.
- `Kiroween_Research_Brief.md` — the verified facts and sources behind v3's contest claims.
