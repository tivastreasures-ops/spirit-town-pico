# Spirit Town — Exact Kiro Build 01 Prompt

Paste the following into Kiro's **Spec** workflow after opening a local project folder containing these documents. Stop at the requirements review before implementation if Kiro's approval workflow requires it.

```text
You are building Spirit Town, a cozy, whimsical Kiroween 2026 Resurrection game. Read docs/Spirit_Town_Master_Decisions.md, docs/Kiro_Quick_Start_for_Spirit_Town.md, docs/Kiroween_Research_Brief.md, docs/Spirit_Town_Kiro_Handoff_Prompt.md, docs/PROGRESS.md, and docs/BUILD_ORDER.md first. Respect approved story decisions and surface any conflicts; do not silently change them. Nothing has been built in Kiro yet.

Build 01 ONLY: propose a lightweight browser-friendly implementation, then create a runnable shell with (1) title and start screen, (2) forward-facing railway/cart with three visible lanes and simple placeholder geometry, (3) keyboard and touchscreen controls, (4) one reusable controller-independent input interface returning {speed, lane, grab}, (5) a visible input-debug readout, (6) a simple collectible with feedback, and (7) clearly labeled placeholder entry points for the Town and the SEPARATE Rhythm ride. Include clear Windows local run/test steps and a concise status log. Prioritize a responsive desktop and Android browser experience; do not require a Balance Board to run.

Preserve the approved project structure: the cart journey AND the separate rhythm ride are required eventual features. When Town is implemented, the player can enter their house immediately upon arrival, not just at the ending. The original Wii Balance Board paired with Janky and jfedor2's app displayed four pressure readings and seated control output, but NO working game integration exists. Do not claim otherwise or install drivers/configure hardware without an explicit task.

Use temporary geometry and placeholders instead of blocking on artwork; the existing railway sheet needs correction and is NOT game-ready. Keep each input device in a separate adapter so the game logic never depends on a controller directly. Do not build the full town, all characters, or the full rhythm system in Build 01. Do not publish a repository or change visibility without authorization. Produce testable acceptance criteria and stop for Director approval before larger implementations.
```
