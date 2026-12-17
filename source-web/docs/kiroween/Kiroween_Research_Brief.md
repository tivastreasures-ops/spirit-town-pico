# Kiroween Research Brief — Past Winners, Current Landscape, and Board Tooling

**Prepared November 19, 2026 for Spirit Town (Kiroween 2026, Resurrection category).**
Every fact below was verified against pages fetched on November 19, 2026 (except where explicitly marked as reported by another document). Sources are listed in §6. This brief complements `Spirit_Town_Master_Decisions.md` (decisions) and `Kiro_Quick_Start_for_Spirit_Town.md` (mechanics).

---

## 1 | Kiroween 2026 — the contest you are actually in (verified from the official pages)

**Dates (Official Rules, §1):**

| Event | Date (Pacific Time) |
| --- | --- |
| Registration period | Oct 13, 2026, 8:30 AM – Dec 4, 2026, 2:00 PM |
| **Submission period** | **Oct 30, 2026, 9:00 AM – Dec 4, 2026, 2:00 PM** — no extensions, late submissions not accepted |
| Judging period | Dec 16, 2026, 1:00 PM – Jan 29, 2027, 1:00 PM |
| Winners announced | On or around Feb 3, 2027, 9:00 AM |
| Credit request form deadline | **Dec 1, 2026, 12:00 PM** |
| Credit codes must be redeemed by | Dec 4, 2026 (unredeemed codes expire, not replaced) |
| Redeemed credits expire | Dec 31, 2026, 11:59 PM |

Note: the master document's "December 4, 2026 at 2 PM PT" contest deadline is **confirmed correct**. The "December 1" date that appears in the rules is only the cutoff for the credit request form. Your internal Dec 1 target gives you a three-day cushion before the real cutoff — worth keeping.

**Scale:** 16,625 registered participants as of Nov 19, 2026. Last year: 4,957 participants and 747 submissions. The field is ~3.4× larger this year.

**Resurrection category (your category):** "Bring your favorite dead technology back to life. Reimagine obsolete tech with today's innovations or solving tomorrow's problems." Stage One judging is pass/fail on whether the project "reasonably fits the theme and reasonably applies the required tools" — a Wii Balance Board entry is squarely on-theme.

**Judging criteria (Stage Two, equally weighted, 20% each):**

| Criterion | What the judges ask |
| --- | --- |
| Potential Impact | Real problem, real audience, demonstrated solution; useful, intuitive, accessible; "would someone actually use this?" |
| Technological Implementation | How thoroughly and skillfully the project uses **Kiro**; thoughtful AI-development strategy; variety of Kiro tools; deep understanding of features; experimentation |
| Design | Complete, coherent product experience, not a technical proof of concept; intuitive, polished, intentional |
| Innovation/Idea | Creative, novel concept; differs from existing concepts; unusual technologies or resources combined uniquely |
| Presentation | Video demonstrates the project end-to-end; pitch communicates problem/audience/why; easy to follow; creative and memorable |

Read that second row carefully: **Kiro usage is 20% of the score by itself**, and the write-up requirement (below) is how judges assess it.

**Submission requirements (exact, from the rules):**

- Working application URL (judges may test it free of charge through the judging period).
- Text description of features and functionality.
- **Demo video: under 3 minutes, uploaded to YouTube and public, showing the project functioning on the device for which it was built, no third-party trademarks or copyrighted music.**
- **Public GitHub repo (NOT GitLab or Bitbucket)** containing everything needed to run; public and open source with a license "detectable and visible at the top of the repository page (in the About section)."
- **`/.kiro` directory at the repo root showing usage of specs, hooks, and steering. Do NOT gitignore it — "this could disqualify your submission."**
- Category and bonus-category selection.
- **A write-up on how Kiro was used**, covering as many of these as you honestly used: Kiro IDE/CLI/Web/Crew; custom agents; agent hooks; spec-driven development (and how it compared to vibe coding); steering docs; MCP; property-based testing; Kiro powers.

**The hardware clause (this one is yours):** "If the Project includes software that runs on proprietary or third party hardware that is not widely available to the public… the Sponsor and/or Administrator reserve the right, at their sole discretion, to require the Entrant to provide physical access to the Project hardware upon request. Failure to provide access… may result in disqualification." A Wii Balance Board is exactly this kind of hardware. Practical reading: the browser game must stand on its own for judges (they will not have a board), and you should be ready to demo the board session yourself — your recorded-session plan already covers the proof, but be aware you could be asked to show the hardware live.

**Prizes (verified):** 1st $30,000 · 2nd $20,000 · 3rd $10,000 · Best Resurrection $5,000 (one per category) · Best Startup Project $10,000 · Best Ghost of Kiroween Past $2,000 (requires having registered for Kiroween 2025 — only claim this if you did) · Best Kiro Crew App $1,000 · Best Student ×4 ($1,500 + 1-yr Pro Max) · Best Demo $1,000 (top Presentation score among the top 10% overall) · Bonus Blog: 2,000 Kiro credits to the **top 100** qualifying submissions · Social Blitz: 3-month Pro+ to 5 posts starting with `#KiroweenHackathon26`. An eligible project wins one Overall OR one Category prize, plus any number of Bonus Prizes. The Blog and Social Blitz bonuses are cheap extra lottery tickets — a blog post and a social post during the submission period cost you nothing but time.

**New projects only:** the project must be built during the submission period (after Oct 30, 2026), and **"you must disclose any other pre-existing code or work incorporated into the Project."** Your earlier-generated art (look book, character illustrations) is pre-existing work — disclose it in the submission description. This is compliance, not a penalty.

**Gallery status:** the official 2026 project gallery has not been published yet ("The hackathon managers haven't published this gallery yet, but hang tight!"). Draft submissions are encouraged early ("Click 'Enter a Submission' and save drafts as often as you like").

---

## 2 | Kiroween 2025 — what actually won the first edition

**Edition facts:** Oct 31 – Dec 5, 2025; 4,957 participants; 747 submissions; $100,000 across 12 prizes and 66 winners; same four categories (Resurrection, Frankenstein, Skeleton Crew, Costume Contest). Judging criteria were three-fold: Potential Value, Implementation (of Kiro), Quality and Design. A panel of 13 judges included Kiro developer advocates and external engineers/analysts.

**Grand Prize (1st place, $30,000): Kiro InteractionKit** — confirmed by the winner's own repo banner ("Winner of the Kiroween 2025 Grand Prize"). What it is: a clean, starter-friendly **template** that turns real-time **hand, face and head tracking** (Python + MediaPipe, computer vision) into simple game controls, with a featured PyGame demo ("Math-O-Lantern", a hand-controlled pumpkin-slicing math game) and an accessibility angle ("plug directly into games, creative apps & accessibility tools").

Why this matters for Spirit Town: **an input-device creativity project won the whole thing.** The winning ingredients were: one clever unified input abstraction, an immediately playable demo game, a template other developers could reuse, and a story about making computers more accessible. Spirit Town's replaceable input layer ({speed, lane, grab} behind one interface, keyboard → tilt → Balance Board) is the same species of idea — and the Balance Board adds the dead-hardware resurrection story that InteractionKit didn't even have.

**Other winner-tagged entries from the official 2025 gallery** (badge "Winner" verified on the gallery page; complete ranked list not independently retrievable — the winners announcement thread is on Reddit/Discord, which did not yield the ranking):

| Project | What it was | Relevance |
| --- | --- | --- |
| ELIZA EXHUMED | The 1966 ELIZA chatbot resurrected in a haunted CRT terminal, 1966-AI vs 2025-AI side by side | Textbook Resurrection entry: dead tech + modern twist + spooky skin |
| BlueKai | BlueSky client for KaiOS flip phones — "Retro hardware, future protocol" | Dead **hardware** resurrected — closest analogue to your board |
| Faxi | Fax resurrected for digitally-left-behind seniors: handwritten fax → two-way email/bookings/orders | Dead tech + human warmth (cozy-adjacent) |
| Dark Ledger | COBOL-verified payroll engine settled on Base — "Legacy Math. Future Money" | Resurrected a dead language for a modern problem |
| Haunted House Party | "A Kiro + Three.js Halloween thrill" — random 3D challenges behind doors | Three.js 3D games placed well — supports the quick-start's stack instinct |
| Zombie Blaster | 8-bit retro zombie game driving AWS cloud-identity remediation | Retro game aesthetic + real utility |
| SpookBnB | Vacation-rental site that turns into a horror escape room in dark mode | Costume Contest–style polish |
| Type To Death | Immersive pressure-based typing trainer | Input-skill game, small scope, winner |

**Patterns among 2025 winners:** (1) one clear resurrected artifact, named and loved; (2) a modern problem or modern stack wrapped around it; (3) a demo you can grasp in 30 seconds; (4) visible Kiro craft — specs, steering, hooks in the repo; (5) small scope executed with polish, not big scope half-done. The Resurrection winners each picked ONE dead technology and made the whole entry about it.

---

## 3 | Current public builds, as of November 19, 2026

- **Official Devpost gallery: not published.** Nobody's 2026 submission is visible on Devpost yet.
- **GitHub:** searching `kiroween` returns 875 repositories total; the 2026-cycle ones (created Oct 30 – Nov 17, 2026) are early and small, e.g. `JamesHu6657/agent-mesh-kiroween` ("Agent Mesh — a local multi-agent task mesh", 2 stars), `thinhquoc17091989-sudo/KiroweenDoppel`, `DarkerMinecraft/Kiroween2026`, `Azusa010/kiroween-`, `elhamnazif/kiroween26`, `plat16022005/kiroween2026`, `mukeshkbj/Kiroween26`. **No Wii Balance Board entry and no cozy rail-ride game found among them.** Most participants build quietly until submission week, so absence is not proof of absence — but as of today, no public project is doing what Spirit Town is doing.
- The 2025 cycle's repo trail (e.g. InteractionKit, created Nov 28, 2025) shows serious entries tend to appear on GitHub in the final two weeks — expect the same rhythm this year.

---

## 4 | Wii Balance Board → browser: the verified tooling landscape

This is your top-risk item; here is what actually exists, verified today.

**The connectivity facts (confirmed):**
- The board talks **Bluetooth Classic** HID, not Bluetooth LE. Android browsers (Chrome, Samsung Internet) only reach BLE devices, and **WebHID does not exist on Android at all** — so the S23 can never read the board directly from a web page. (Consistent with Chrome's WebHID documentation and the caniuse table cited in the quick-start.)
- WebHID works in **desktop Chrome/Edge**. An experimental browser reader exists: `github.com/drebel/wii-balance-board-webhid` (verified live).
- **Windows 11 will not pair the board through the normal Settings UI** because the board wants a blank PIN. The standard workaround is the older `devicepairingwizard` utility (Win+R). Confirmed in the README of jfedor2's project.

**The best new find — `github.com/jfedor2/wii-balance-board-hid-transmitter` (updated Nov 10, 2026):**
A maintained **Windows application** that turns the board into a **standard gamepad**: leaning left/right and forward/back drives analog stick axes or triggers, leans past thresholds become buttons, and the board's own button works as a gamepad button. It auto-reconnects when the board drops, and pairs with the `devicepairingwizard` workaround above. It feeds jfedor2's `hid-forwarder` / `hid-router` ecosystem, so the board can appear as a virtual controller on the PC.

Why this is big for Spirit Town: a **standard gamepad is readable by the ordinary Gamepad API in any desktop browser** — no WebHID permission dance, no custom protocol. The quick-start's "Windows helper program" path (Prompt 3) may be as simple as "install this app, pair with devicepairingwizard, read a gamepad in JS." It also already solves leaning-vs-tapping mapping (axes vs threshold buttons), which is exactly the tap/lean distinction your master document worries about. Candidate for the Gate 5 spike, alongside the others.

**The verified tool shortlist:**

| Path | What it is | Verified | Best for |
| --- | --- | --- | --- |
| WebHID direct | `drebel/wii-balance-board-webhid` — browser reads the board via WebHID | Repo live | Desktop Chrome/Edge, no install; experimental |
| Windows gamepad bridge | `jfedor2/wii-balance-board-hid-transmitter` (+ hid-forwarder/hid-router) — board → standard gamepad | Repo live, active Nov 2026 | Desktop, any browser via Gamepad API; least custom code |
| ESP32 + Bluepad32 | ESP32 (classic, not S3/C3) running Bluepad32 reads all four corners, streams over Wi-Fi | Docs live; board officially supported | Cheap hardware helper; also the only plausible *portable* path |
| Raspberry Pi + xwiimote | `JohannesMerkt/wii-balance-board-pi` streams four-corner data | Repo live | Helper that can also host the game page, dodging the https mixed-content catch |
| Android direct | `timawesomeness/PairWiimote` pairs Wii peripherals on Android | Repo live | Pairing only — does NOT deliver readings to a browser; native app = detour (agree with quick-start: skip) |

**Broken citation to correct:** the quick-start's `github.com/OscarIHG/wii-board-module` returns **404 — the repo does not exist**. The jfedor2 transmitter above is a strictly better replacement for its intended purpose (Windows pairing workaround + board data). A correction note has been added to the preserved quick-start file.

**Architecture reminder for design.md:** a GitHub Pages page (https) cannot open a plain ws:// connection to a helper on your home network. For board demos you run the game from the helper (or locally), while the public link stays keyboard + tilt. The quick-start's Prompt 3B already asks Kiro to handle this; keep it.

---

## 5 | What this means for Spirit Town (implications, not new decisions)

1. **Deadline math:** 15 calendar days to the real cutoff (Dec 4, 2:00 PM PT); your internal target of Dec 1 leaves a 3-day buffer. The quick-start's "build backwards from Dec 1" is right; Dec 4 is the wall behind it.
2. **Kiro usage is a scored criterion, not paperwork.** Plan honest coverage of the write-up topics: specs (you're doing it), steering (hand-written, per the quick-start), one cheap hook near the end, and consider trying MCP or a custom agent once if it genuinely helps — the write-up asks "did you experiment?" Trying one thing deliberately is better than claiming five.
3. **The board entry is differentiating, and the field is big.** 16,625 participants vs 4,957 last year; nothing board-like is visible publicly. Resurrection judging rewards naming and loving ONE dead artifact — the Balance Board (RVL-WBC-01) should be the hero of the video's first 20 seconds.
4. **Judges play without a board.** Hosted link must be fully playable keyboard (+ tilt); the board is the video and demo-story layer. The quick-start already says this; the rules' hardware clause (§1) now makes it mandatory strategy.
5. **Grab the free bonus lottery tickets:** a public blog post about Kiro + your build during the submission period (top 100 get 2,000 credits each) and a `#KiroweenHackathon26` social post (5 win Pro+). Also record the demo video with the Best Demo prize in mind (top Presentation among top 10% overall).
6. **Disclose the pre-existing art.** Look book/character illustrations from earlier chats are pre-existing work; the rules require disclosure. One sentence in the submission description covers it.
7. **Scope decision is the one thing left to lock.** The quick-start's "The Railway Lights" ride-only MVP and the master document's 7–10-minute chapter (station/identity/town/rhythm/house) are different sizes. Decision belongs to the Director at Gate 2; the recommendation from all evidence is a **tiered lock**: CORE = complete polished ride + arrival + save (ship-safe), FRAME = station intro + identity + town square + house return (the chapter), SHOWCASE = Balance Board session + rhythm activity (video heroes). Build in that order; cut bottom-up, never top-down.

---

## 6 | Sources (all fetched or verified November 19, 2026)

- Kiroween 2026 main page (prizes, categories, judging criteria, requirements, gallery status): https://kiroween.devpost.com
- Kiroween 2026 Official Rules (dates, credit deadlines, submission requirements, hardware clause, write-up topics, full prize table): https://kiroween.devpost.com/rules
- Kiroween 2025 hackathon page (dates, participants, prizes, judges, criteria): https://kiroween-2025.devpost.com
- Kiroween 2025 submissions gallery, page 1 (winner badges and project descriptions): https://kiroween-2025.devpost.com/submissions
- Kiro InteractionKit — Kiroween 2025 Grand Prize winner (self-declared on repo banner, consistent with gallery badge): https://github.com/Harpita-P/Kiro-InteractionKit
- Kiro blog launch post for Kiroween 2025 ("$100,000 across 12 different prizes and 66 winners"): https://kiro.dev/blog/kiroween-2025
- Wii Balance Board HID Transmitter (README fetched: gamepad mapping, pairing workaround, hid-forwarder ecosystem): https://github.com/jfedor2/wii-balance-board-hid-transmitter
- WebHID Balance Board browser experiment (existence verified): https://github.com/drebel/wii-balance-board-webhid
- Raspberry Pi Balance Board reader (existence verified): https://github.com/JohannesMerkt/wii-balance-board-pi
- PairWiimote for Android (existence verified): https://github.com/timawesomeness/PairWiimote
- Bluepad32 supported gamepads (page live; board listed): https://bluepad32.readthedocs.io/en/latest/supported_gamepads/
- GitHub repository search API, query `kiroween` (875 results; 2026-cycle repos enumerated in §3)
- Chrome WebHID documentation (Android unsupported; desktop Chromium support): https://developer.chrome.com/docs/extensions/how-to/web-platform/webhid and https://support.google.com/chrome/answer/12576972
