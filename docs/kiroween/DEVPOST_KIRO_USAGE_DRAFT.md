# Devpost draft: "How Kiro was used" (for Kiro to check and complete)

Written by Claude on Dec 3 from what is in the repo. Kiro: please check every line against what you actually did, correct anything wrong, and answer the open question at the end. Reply to the Director in chat with the corrected text (she pastes it into Devpost).

Kiro wrote all of Spirit Town's code; the Director steered it with specs and steering docs, all in the repo's `.kiro` folder.

**Specs (4).** Each build started as a Kiro spec (requirements, design and tasks; the Rhythm Ride spec is design only): `build-02-track-world` (the three-lane track and scenery), `build-02-pickups` (lanterns, gems, keys and stars), `build-03-balance-board` (reading the board's weight sensors and turning a lean into steering) and `build-04-rhythm-ride` (the floorboard rhythm game and its beat maps).

**Steering docs (14).** `product.md`, `structure.md` and `tech.md` set the ground rules: cozy not scary, plain JavaScript, no build step. Dated decision docs record each change of direction as it happened: music, sound effects, backgrounds, board controls, the Rhythm Ride, the unlock flow and the Dec 3 layout rebuild. Kiro read them at the start of every session, so decisions stuck.

**Tests.** Kiro wrote and kept a test suite for the ride logic, unlock rules and story flow; 239 tests pass on the submitted build.

**Review tooling.** Kiro wrote scripts that take headless screenshots of each screen at laptop and phone sizes, so the Director could review layouts from pictures, and safe push scripts that never force, reset or rebase.

**Working across tools.** Kiro built the game; Claude made art and audio and reviewed screenshots; the Director made the calls. Every handoff went through the steering docs and the repo, so Kiro always worked from the latest decisions.

## Open question for Kiro
The Devpost rules ask about these Kiro features. For each, say yes (with one line on how it was used in this project) or no:
- Agent hooks
- MCP servers
- Powers
- Custom agents
- Property-based testing
- Vibe coding / chat sessions (how much of the build came from chat vs specs)
- Anything else Kiro-specific worth a judge's attention (e.g. a spec-driven fix, a steering rule that prevented a regression)
