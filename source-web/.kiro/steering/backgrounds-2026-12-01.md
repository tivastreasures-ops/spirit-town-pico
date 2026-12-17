---
inclusion: always
---
# Background art for the layered ride scene: 12/1/2026

Note for Kiro, dated 12/1. Tiva made the background pieces from `docs/ART_REQUEST_CHATGPT.md` (ChatGPT). Four of the five are here. Tiva has not said whether they are final; ask her before treating them as approved.

## Files: `assets/backgrounds/`
| File | Size | Transparent? | What it is |
|---|---|---|---|
| `sky-night.png` | 1672 x 941 | no | Starry violet night sky with lilac clouds. It has **wisteria hanging in the top-left and top-right corners** that the request did not ask for. |
| `horizon-far.png` | 2172 x 724 | yes | Far hills, town windows and a stone viaduct. Art covers rows 386 to 639; **85 blank rows at the bottom**. |
| `horizon-near.png` | 2172 x 724 | yes | Nearer hills with blossom trees, lamp posts and crystals on both sides, low and open in the middle. Art covers rows 23 to 661; **63 blank rows at the bottom**. |
| `ground-meadow.png` | 2048 x 768 | yes | Purple meadow with a cobblestone path narrowing to the centre. Art covers rows 272 to 768; fills to the bottom edge. |

Names follow the ones the art request suggested.

## Things to check when wiring them in
- **Sizes differ from the request** (it asked for 2400 wide for the bands and ground, and 2400 x 1350 for the sky). Scale to fit; the aspect ratios are close but not the same.
- **The horizon bands do not end exactly on their bottom edge.** The request wanted a straight flat line at the bottom. Line up the bottom of the *art* (rows 639 and 661 above), not the bottom of the image, with the horizon at 36 % down. Do not edit the files; crop or offset in code.
- **The rear cart is missing.** `assets/cart/cart-rear.png` was not in the folder. The placeholder cart stays until Tiva supplies it.
- The optional Rhythm Ride pieces (floorboards, hallway) were not in the folder either.
