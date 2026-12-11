# Rhythm Ride art (DECIDED: the Director wants the Rhythm Ride)

Answers item 6 of docs/ART_REQUEST_CHATGPT.md. The Director has decided the Rhythm Ride is going ahead (Dec 2, 2026); these are finished art for it, not optional extras. Top-down wooden floorboards, 512 x 512, transparent PNG, four colours each in two states:

- `tiles/tile-<colour>-dim.png`: resting lane
- `tiles/tile-<colour>-lit.png`: stepped on

Colours: amber, teal, pink, violet.

Credits: the tiles were made by ChatGPT, recoloured in ElevenLabs, and rotated by the Director. (Claude trimmed them to 512 x 512, made the dim versions by darkening the lit ones, and hue-shifted violet from blue toward violet.) The tiles in `tiles/` are the Director's rotated versions: planks run vertically (lengthwise), matching the hallway floor. The amber pair was cropped by the Director and stretched slightly (about 15 percent wider) back to 512 x 512.

Known quirks: plank counts and joints differ a little between colours (amber 8, teal 7, pink 6, violet 7 with staggered joints). The dim pink looks dusty. The haunted hallway (item 7) is not in yet.

## hallway.png (item 7)

Made by ChatGPT, scaled up by Claude from 1672 x 941 to 2400 x 1350 (16:9, opaque). Straight-on, symmetrical, moonlit window centred at the far end, centre of the floor plain for the tiles. Floor planks run lengthwise towards the window. The walls are bright and busy; consider darkening the edges slightly so the cart and gems stay readable.

## Hallway pair for the walking feel (Dec 2 2026)
Made in ElevenLabs (gpt-image-2.5) from hallway.png, upscaled 1280x720 to 2400x1350 by Claude (a little soft; ask for a better upscale if it shows).
- hallway-long.png: much longer hallway, window tiny and far away. Use at the START of a song.
- window-closeup.png: the window with moon and town filling the frame. Fade/zoom to it as the song ENDS.
Same style and wall decorations as hallway.png.
