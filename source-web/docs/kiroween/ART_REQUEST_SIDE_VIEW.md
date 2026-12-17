# Art request for ChatGPT: the side-view waterfall and bridge route (Dec 2, 2026)

**What it's for:** when the player does NOT ride into the tunnel, the camera swings round (using the existing three-quarter cart, `cart-34right-cat.png`), and for about 12 seconds the cart rolls left to right along a stone bridge past waterfalls, seen from the side. Then it swings back to the normal view behind the cart.

**Why new pieces are needed:** the existing side pieces (`side-bridge.png` 719 x 217, `side-*.png`, `cart-side-cat.png` 347 x 290) were drawn at different scales. Next to the bridge, the cart would be as tall as the arches. And none of them repeat (tile) left to right, so a moving scene would show seams.

## Same style for every piece
Paste this first, then one item at a time:

> Cozy, magical night scene in the same style as the attached pictures: violet and lilac palette, glowing amber lanterns, little smiling ghost emblems, pink and purple flowers, soft painted look. Seen exactly from the SIDE (no perspective, no tilt). Transparent background unless I say otherwise. Not scary.

Attach `side-bridge.png`, `cart-side-cat.png` and `scene-06-bridge-moon.png` as style references.

## The pieces (all must repeat seamlessly left to right, so the right edge joins the left edge)

| # | File name | Size (px) | Background | What |
|---|---|---|---|---|
| 1 | `side-sky.png` | 2400 x 1350 | opaque | Night sky with moon, stars and soft clouds; distant violet hills and tiny lit town windows along the bottom third. Repeats left to right. |
| 2 | `side-far-falls.png` | 2400 x 700 | transparent | Far cliffs with two or three thin glowing waterfalls and mist, bottom edge flat. Repeats left to right. |
| 3 | `side-bridge-deck.png` | 2400 x 600 | transparent | A long stone railway bridge: one straight track on top, low stone railing with small lamp posts, three arches below with ghost emblems. **The rails sit exactly on row 150** (150 px from the top), level across the whole width. Repeats left to right. |
| 4 | `side-waterfall-near.png` | 700 x 1350 | transparent | One big waterfall falling from the top of the picture to a splash pool at the bottom, with glowing mist. It will sit behind the bridge, so it is fine for the bridge to cover its middle. |
| 5 | `side-foreground.png` | 2400 x 350 | transparent | Flowers, mossy rocks and crystals along the bottom edge, close to the camera. Tall at the ends, low in the middle third so the cart stays visible. Repeats left to right. |
| 6 | `cart-side-cat-scaled.png` | 520 x 420 | transparent | The SAME cart and Cat Girl as `cart-side-cat.png`, facing right, redrawn at the bridge's scale: **wheels resting on row 150 of the bridge = the cart's bottom edge, and the cart is about one arch wide.** (If ChatGPT cannot match the scale, skip this one; Kiro can scale the existing cart.) |

## Put them here
`assets/side-view/`, lowercase names exactly as above. Then tell Kiro; Kiro checks the seams and the rail line in the game.

## Already available (no need to make again)
- Three-quarter carts for the turn: `cart-34left-cat.png`, `cart-34right-cat.png`.
- Pickups (lanterns, gems, key): the 12/1 art works sideways too.
