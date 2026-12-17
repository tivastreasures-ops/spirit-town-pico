# How Kiro Was Used — Spirit Town (draft)

**Draft by Kiro, Nov 30, 2026, for the Director to edit.** It lists only what was actually used. The *[Director: …]* notes mark places that need your own words.

## Surfaces and features used

| Kiro feature | Used? | What it did |
| --- | --- | --- |
| **Kiro IDE** | Yes | All building happened in the IDE on the Director's Windows laptop ("Janky"). |
| **Chat (vibe)** | Yes | Build 01 (title screen, three-lane ride, keyboard and touch, input interface, debug readout, collectible, placeholders) was built in chat from one long prompt. Small fixes after playtests were also chat: scenery spacing, the tunnel arch size, the cave walls. |
| **Spec-driven development** | Yes | Two features went through full specs, each with requirements (EARS-style "SHALL" criteria), design and tasks, stopping for approval at every stage. **Build 02 part 1** (track-world art and the optional tunnel) and **Build 02 part 2** (lanterns, keys and gems with saving) are in `.kiro/specs/build-02-track-world/` and `.kiro/specs/build-02-pickups/`. A third spec (Build 03, Balance Board) is drafted in `.kiro/specs/build-03-balance-board/`. |
| **Steering** | Yes, late | `.kiro/steering/product.md`, `tech.md` and `structure.md` were written on Nov 30. Kiro wrote them from the quick-start templates, updated with the approved decisions. *[Director: confirm or edit.]* |
| **Agent hooks** | Not yet | *[Planned: one cheap hook near the end, e.g. "when a spec task finishes, add a line to docs/kiro-log.md".]* |
| **Sub-agents** | Yes, once | Kiro's built-in docs helper answered a question about Kiro's permission and spec modes. |
| **MCP, custom agents, Kiro powers** | No | |
| **Property-based testing** | In spirit | No property-testing library. The tests include randomised sweeps: 200 random seeds × 3 simulated minutes with random inputs, checking rules that must always hold (the lane stays 0–2, counts never go down, the route always returns to open, never two pickups in reach in one lane). |

## What spec mode was good for

- **It caught conflicts before code was written.**
  - `BUILD_ORDER.md` said Build 02 was "cart gameplay", but the request was an art pass. The spec surfaced this, and the Director split Build 02 into two parts, with a dated note in the plan.
  - Keys appearing only in the cave would have punished skipping a tunnel, against the "no penalty" rule. The spec proposed one guaranteed key on *every* route instead.
  - The lantern art sat in a "review only" folder. The spec asked first; the Director approved it as temporary.
- **It turned art into requirements.** Kiro measured all 50 scenery PNGs (sizes, transparency, file weight) and wrote findings into the requirements. For example: "the track pieces show one track in fixed perspective, so they can't make three lanes". That led to the decision to draw the lanes and use the art for everything around them.
- **It gave the Director plain choices.** Each spec ended with numbered questions and a recommendation for each, so the Director could answer "yes to all" by voice.
- **Testable acceptance criteria became real tests.** The suite grew from 19 checks (Build 01) to 90 (Build 02). It also checks that the three input files are byte-for-byte unchanged, which proves the `{speed, lane, grab}` interface stayed frozen while art and pickups were added.

## What vibe/chat was good for

- **Fast fixes after playtests:** "the artwork needs to be spaced out", "the tunnel shows up small". These were one-file changes, re-tested and screenshotted.
- **Answering questions** without starting a spec: how to play on a phone, whether Kiro can draw art (it can't generate illustrations), where the files are.

## Honest notes

- **The terminal broke for a while.** For part of Nov 28–29, the IDE's terminal often didn't return command output. Logs showed shell-integration timeouts. Kiro switched to writing each test run's results to a file with a tag and a time, and reading that file, and never reported a check as passed without a fresh result. *[Director: worth a sentence? It's a real "how we worked with the tool" story.]*
- **Kiro can't generate illustrated art.** All art came from ChatGPT image tools under the Director's direction. Kiro measured, placed, layered, faded and scaled it, and drew fallback shapes.
- **Several AI assistants were used in parallel** (ChatGPT, Claude). The code in this repo was written by Kiro. *[Director: describe how you split the work.]*

## Spec-driven vs vibe, in one paragraph

*[Director: your words. Kiro's suggestion:]* Spec mode was slower to start but cheaper overall. It found problems while they were still sentences, not code: build numbering, a hidden penalty, unapproved art. It also left a record the judges can read. Vibe mode was better for small, clear fixes once the structure existed. The pattern that worked: spec for anything with a new rule, chat for anything you can describe in one sentence and check by looking.
