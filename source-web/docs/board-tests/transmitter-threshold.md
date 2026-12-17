# Transmitter "In use above" threshold (Nov 23, 2026)

Tool: jfedor2 Wii Balance Board HID Transmitter (release r2026-11-10), used before the game read the board directly.

**Change: "In use above" 15 kg -> 3 kg.** Sensitivity 0.50, deadzone 0.05 and the linear curve were not changed.

Why: sitting, only the feet press on the board, about 8.5-9 kg. The default 15 kg threshold read that as "Nobody on it", so left/right and forward/back stayed at 0.

| Screenshot | What it shows |
|---|---|
| transmitter-threshold/01_before_15kg_nobody.jpg (21:07:35) | 15 kg, status "Nobody on it", outputs +0.00 |
| transmitter-threshold/02_after_3kg_in-use.jpg (21:11:15) | 3 kg, status "In use", 9.0 kg, left/right +1.00, forward/back +0.26 |
| transmitter-threshold/03_chatgpt_instruction.jpg (21:17:26) | ChatGPT telling her to lower it from 15 kg to about 3 kg |

Status: Build 03 reads the board directly over WebHID (commit 941c74f), so this setting no longer affects the game. It only matters for anyone using the transmitter app with the board seated.
