# Art requests for ChatGPT (written by Kiro, Dec 1, 2026)

## Why layering needs new pieces

The scenery pieces already in the folder (lamp posts, trees, fences, cave walls) are great, and the game layers them. What's missing is the **background behind them**. The 8 full scenes are tall, portrait pictures with the track painted in, so they can't fill a wide game screen.

To get the rich look of those scenes, the game needs wide, separate **layers**: sky, a far horizon band, and optionally a ground texture. They must line up with how the game draws the track:
- The horizon line is **36 % down from the top** of the screen.
- The vanishing point is at the **centre**, and the camera faces **straight forward**.
- The three lanes run down the middle, so the middle stays plain. The game draws the rails itself.

**Tip:** attach 2–3 existing pictures to the chat so the style matches, for example `assets/track-world/scene-01-moonlit-fence-lanterns.png`, `lamp-post-curved-v2.png` and `tree-blossom-twin.png`.

---

## Prompt to paste into ChatGPT

> I'm making a cozy, whimsical, never-scary storybook game called Spirit Town. Please match the style of the attached images: soft painted fantasy, purple and violet night palette, warm amber lantern light, pink and lilac blossoms, gentle glow. No text, no logos, no characters.
>
> Please create these as **separate images**, each exactly the size given:
>
> **1. Night sky (2400 × 1350, landscape, opaque).** A wide starry night sky in deep indigo fading to soft violet near the bottom, with a few wispy lilac clouds. **No moon** (I add it separately), **no ground, no hills**. The lower edge should be the lightest part.
>
> **2. Far horizon band (2400 × 600, transparent PNG).** A long, low silhouette of distant hills, with the tiny glowing windows and rooftops of a cozy magical town in the centre, and a far-off stone viaduct. The **bottom edge is a straight flat line** (the horizon), and everything above the shapes is **fully transparent**. Soft and slightly hazy, as if far away.
>
> **3. Near horizon band (2400 × 500, transparent PNG).** A closer row of rounded purple hills and blossom-tree tops, darker than image 2, with the bottom edge a straight flat line and transparency above. Leave the **middle 30 % low and simple**, so a railway can run into the distance there.
>
> **4. Ground (2400 × 900, opaque), seen from a low camera looking forward.** Soft purple meadow with tiny flowers, getting smaller and hazier toward the top edge, which is the horizon. Keep a **plain, flat cobblestone band down the centre**, about 50 % of the width at the bottom narrowing to a point at the top centre, with **no rails or tracks** (the game draws them).
>
> **5. Rail cart, seen from directly behind (about 900 × 650, transparent PNG).** A small wooden and brass railway cart, same style, as if the player is sitting in it riding away from the camera. It has a **tall, high back** so seated passengers show only from the shoulders up. Flat bottom edge, wheels just visible, no passengers.
>
> All transparent images must have **truly transparent backgrounds**, not white, checkered or green.

---

## Rhythm Ride art (DECIDED Dec 2, 2026: the Director wants it; items 6 and 7 are delivered in assets/rhythm-ride/)

> **6. Four floorboard tiles (each 512 × 512, transparent PNG, top-down view):** cozy old wooden floorboards, one each in soft **teal, amber, pink and violet** glow. Please make **two versions of each**: dim, and brightly lit, as if stepped on.
>
> **7. Haunted-house hallway (2400 × 1350, opaque), straight forward view:** a long, cozy, slightly crooked hallway in a friendly haunted house, with candle sconces, portraits of smiling ghosts and a moonlit window at the far end. Warm, inviting, never scary. Keep the **centre of the floor plain** for the floorboards.

## Once they're made

Put the files in `assets/backgrounds/` (and the cart in `assets/cart/`), with short names like `sky-night.png`, `horizon-far.png`, `horizon-near.png`, `ground-meadow.png`, `cart-rear.png`. Then tell Kiro, who will wire them in and check them in the game.
