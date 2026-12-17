---
inclusion: always
---
# Board controls: note from Claude, 12/1 (evening)

Source: `docs/board-tests/2026-12-01-board-test-3.json` (recorded with the transmitter closed; Board Lab over WebHID works on its own).

What the recording shows (lean runs -1 to +1; the 3-second phases are approximate):
- Left/right and toes/heels all move the lean values in the right directions.
- Resting position is not the board's middle (about x +0.12, y -0.30), and it is steady (drift about 0.03).
- Weight with feet only is 13-20 kg, well above the 3 kg in-use threshold.

Recommendations for the game (Tiva decides):
1. Recenter at the start of a ride so the player's resting spot becomes neutral, and let them recenter any time (a button or hold).
2. Steer from lean divided by total weight, so heavier and lighter players feel the same.
3. Lower sensitivity than the transmitter default: full steering at about 0.3 lean (default there is 0.5). Make it adjustable.
4. Make the deadzone adjustable (start near 0.05) so small wobbles don't steer. This helps seated players whose feet drift.
5. Ignore the board below 3 kg.
6. Chrome picker lists the board as "Nintendo RVL-CNT-01". If you filter devices by name, use that, or just match vendor 1406 / product 774.
Seated and feet-only don't need separate modes: recenter plus sensitivity covers both.
