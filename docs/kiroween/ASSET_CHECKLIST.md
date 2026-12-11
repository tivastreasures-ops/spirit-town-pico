# Spirit Town — Art Checklist (what Kiro's folder has, and what's still missing)

**Written:** Nov 28, 2026, by Kiro, for the Director to compare against other folders and requests.
**Project folder:** `C:\Users\swing\Documents\Codex\2026-11-26\new-chat-2\work\spirit-town`. Paste it into the File Explorer address bar. All art is under `assets\`.
**How this list was made:** from folder listings taken earlier in this session, when the shell still worked (Nov 27–28), and from `docs/ASSET_INVENTORY.md`. The shell is currently broken, so it was **not** re-listed today. Anything added since then won't show here.

Status words:
- **In game**: used by the current build.
- **Planned**: will be used in Build 02 part 2.
- **Available**: in the folder, not used yet.
- **Reference only**: not for in-game use.

---

## 1. In the folder

### Ride: sky, track and scenery — `assets\track-world\` (50 files)

| What | Files | Status |
| --- | --- | --- |
| Moon, mist | `moon-night-sky`, `cloud-mist` | In game |
| Lamp posts | `lamp-post-curved-v2` (used), `lamp-post-curved`, `lamp-post-straight` | In game / Available |
| Fences, walls | `fence-stone-rail-v2` (used), `fence-stone-rail`, `wall-low-flowers` | In game / Available |
| Trees | `tree-blossom-twin` (used), `tree-blossom-wisp`, `tree-blossom-drooping` | In game / Available |
| Bushes, flowers, rocks | `bush-flowers`, `flower-clump`, `rocks-moss` (used); `rocks-flowers`, `rocks-mossy-flowers` | In game / Available |
| Crystals, cave | `crystal-cluster`, `crystal-spires`, `cave-wall-lantern` | Available |
| Water | `waterfall-tall`, `waterfall-ledge`, `waterfall-splash-pool`, `cliff-waterfall-steps` | Available |
| Tunnels (single-track) | `tunnel-stone-arch`, `tunnel-flower-arch`, `tunnel-crystal-cave` | Available |
| Bridges | `bridge-stone-arches`, `bridge-ghost-arches`, `bridge-deck-lanterns` | Available |
| Station | `station-building`, `platform-lantern-banners`, `sign-ghost-station` (+v2), `banner-pole-ghost`, `sign-arrow-left`, `sign-arrow-right` | Available |
| Track pieces | `track-straight-small`, `track-straight-large`, `track-end-barrier` | Available; single-track, can't make three lanes |
| Ghosts, effects | `ghost-spirit`, `ghost-wisp`, `sparkle-trail` | Available |
| Full scenes 01–08 | `scene-01-…` to `scene-08-…` | Reference only |

### Tunnel kit — `assets\track-world\tunnel\`

| What | Files | Status |
| --- | --- | --- |
| Tunnel layers | `layers\tunnel-entrance`, `tunnel-exit`, `tunnel-fg-left`, `tunnel-fg-right`, `tunnel-interior` | In game (interior not used) |
| Cave walls (far, mid, near, both sides) | `pieces\cavewall-left-far/mid/near`, `cavewall-right-far/mid/near` | In game |
| Cave roof and floor | `pieces\cave-arch-overhead`, `cave-ceiling-strip`, `cave-ground-left`, `cave-ground-right`, `cave-crystal`, `cave-lantern-bracket` | In game |
| Waterfall route | `pieces\waterfall`, `waterfall-splash`, `cliff-wide`, `cliff-tall`, `tree-moon` | In game |
| Other pieces (about 25) | bridges, beams, ceiling rocks and vines, crystals, ghost lamp, lanterns, wisps, track, wisteria, … | Available |
| Source sheets | `tunnel_assets_1`, `tunnel_assets_2`, `pieces\cave_segments_sheet` | Reference only |

### Librarian v2 — `assets\track-world\librarian-v2\` (35 files)

| What | Files | Status |
| --- | --- | --- |
| Carts: front, ¾ and side | `cart-front-empty/-cat/-cat-bunny/-single`, `cart-34left-cat`, `cart-34right-cat`, `cart-side-empty/-cat/-cat-bunny` | Available. **Wrong view for the ride**, which needs a rear view |
| **Rear-view passengers** | `cat-rear-sit`, `cat-rear-reach-forward/-left/-right`, `cat-rear`, `bunny-rear` | Available. They wait for the rear-view cart (Director, Nov 28) |
| Side-view characters | `cat-side`, `bunny-side` | Available |
| Curved and side-view track | `track-curve-left`, `track-curve-right`, `track-side-straight` | Available |
| Side-view scenery | `side-bridge`, `side-cave`, `side-station`, `side-fence`, `side-lamp-curved`, `side-tree-big/-small`, `side-rocks-a/-wide/-crystal`, `side-rock-small`, `side-banner-pole`, `side-cloud`, `side-moon-clouds` | Available, for a sideways view (not in the current plan) |
| Effect | `sparkle-trail` | Available |

### Characters, pickups and UI — the earlier 51-sprite set

| What | Where | Status |
| --- | --- | --- |
| **Lanterns (9):** basic, lit, spirit, rare, star gold/pink/purple, moon blue, butterfly teal | `assets\temp\spirit-town-sprites\lanterns\` | **In game** (`lantern-lit`), temporary, from temp, approved by the Director Nov 28. Four are marked damaged: moon blue, butterfly teal, star gold, star pink. |
| **Gems** (clean): blue, gold, pink heart, purple | `assets\props\gems\` | **In game** (Build 02 part 2) |
| Gems (temp only): blue, gold, purple, rare star | `assets\temp\spirit-town-sprites\gems\` | Available |
| UI icons (clean): lanterns, gems, back, inventory, map, settings; start button | `assets\props\ui\` | **Planned** (lanterns and gems icons) / Available |
| Ghost Girl (clean, large): idle, point, wave | `assets\characters\ghost-girl\` | Available |
| Conductor: neutral, guide, welcome, excited | `assets\temp\…\ghost-girl-conductor\` | Available (temp; two need recutting) |
| Honey Bunny: main + 4 small expressions | `assets\temp\…\honey-bunny\` | Available (temp; expressions about 100 px) |
| Cat Girl: main + 3 small expressions | `assets\temp\…\cat-girl\` | Available (temp; expressions about 100 px) |
| Old carts: front, side, three-quarter | `assets\temp\…\cart\` | Available (temp; need recutting) |
| Effects: burst, ghost, sparkle portal, swirl | `assets\temp\…\effects\` | Available (temp) |
| Logo, dialogue box, station backdrop | `assets\temp\…\logo\`, `ui\`, `backgrounds\` | Available (temp) |
| Railway planning graphics (3) | `assets\references\` | Reference only; the railway sheet is rejected |

---

## 2. Wanted but NOT in the folder

Taken from the planning docs (Master Decisions, Build Order, Asset Inventory "Missing", the Build 02 specs). I couldn't check your other folders or chats, so some of these may exist elsewhere.

| Needed for | Missing art | Notes |
| --- | --- | --- |
| **Ride, now** | **Rear-view cart with a high back** | The Librarian is drawing it. The game already has a slot for it. |
| **Ride, Build 02 part 2** | **Key sprite** | Not found. The game draws a gold key shape for now. Ask for a small glowing key in the purple/orange style, about 120 px wide, with a transparent background. To use it, put its path in `pKey` in `src/game/assets.js`. |
| Ride | Cleaned lantern set | Only temp copies exist; four are damaged. |
| Ride | Three-lane or junction track | Only single-track and curve pieces exist (Kiro draws the lanes). |
| Town, Build 05 | Town square, noticeboard | Not found |
| Town, Build 05 | **Player's house: exterior and interior** | Not found. The house must be enterable on arrival. |
| Town, Build 05 | Residents: **Auntie Means-Well, Best Bestie, Kit, Orbit and Wonder shop, the Librarian, the Neighbor, Leonardo the dragon** | Not found. Ghost Girl, the Conductor, Honey Bunny and Cat Girl exist. |
| Ending, Build 05 | Lit window, celebration, mysterious new passenger | Not found |
| Station opening | Name/identity screen art (Human / Ghost / Something Else) | Not found |
| Rhythm Ride, Build 04 | Note icons, hit/miss feedback, rhythm backdrop | Not found |
| Everywhere | Music and sound | None in the folder. The game makes its own small sounds in code. Three key sound files in Downloads have an unknown source. |
| Larger copies | Honey Bunny and Cat Girl expressions | The current ones are about 100 px. |

---

## 3. Where else art lives (not Kiro's)

- `C:\Users\swing\Downloads\spirit-town-claude-build\assets\`: Claude's build with its own copies. Kiro doesn't use or change it.
- `C:\Users\swing\Downloads\LetterTown_Organized\` and `Letter_Town_VR_Asset_Pack\`: Letter Town, a different project.
