---
inclusion: always
---

# Director's plan, Dec 3 2026 (approved; supersedes earlier notes where they conflict)

Deadline: Devpost closes **Fri Dec 4, 2:00 PM PT**. Work in the order below. Push after each part so the live site always works.
The layout rebuild (part E) goes on a branch `layout-rebuild` and is merged only when it looks right on the laptop.

## Judge funnel (the goal)
Title -> storybook (first launch, skippable) -> 20 s tutorial (first launch) -> menu.
A judge plays a **short cart ride**, then a **short Rhythm Ride** (Quick Play). Together these always earn the unlock.
When the totals reach the unlock, the **station lights up** and the **First Visitor arrives**. That **unlocks the whole game** (all menu items, all routes, all songs). Before that, the menu steers the player: Cart Ride is highlighted first, then Rhythm Ride, and anything else shows as locked with a short hint ("Light the station to open").

## A. Station ending and unlock (do first)
- Unlock when the saved totals across both rides reach **10 lanterns, 10 gems, 5 keys, 3 stars**. Keep these numbers in `config.js`.
- Sequence (about 8 s, skippable with any key or tap): `assets/station/station-lights-off.png` -> `station-building-lit.png` -> `station-all-lit.png` (cross-fades), `assets/sfx/station_chime.mp3` on each step, `ending_sting.mp3` at the end.
- Then the First Visitor fades in as a soft translucent figure on the platform: `assets/characters/first-visitor/first-visitor.png` (front view, transparent).
- Then the "Spirit Town is still being built, more is coming" card, then the menu with everything unlocked. Save the unlock in localStorage. Settings > "Clear saved items" resets it.
- The sequence runs once, at the end of whichever ride crosses the threshold. A menu item "Station" replays it after unlock.

## B. Title, menu, storybook
- **Logo:** `assets/ui/spirit-town-logo.png` (new, clean, transparent). The old `logo-original.png` is retired.
- **Wisps:** `assets/ui/wisp-1.png` to `wisp-4.png` drift on the title.
- **Title background:** dark, no rails. Use `assets/ui/title-background.jpg` (night sky, moon, distant town). **Do not draw the ride or the lane labels behind the title.**
- **Menu background:** `assets/ui/menu-background.jpg` (2400x1350, the empty counter room).
- **Button plates:** `assets/ui/button-plate.png`, `-hover.png`, `-pressed.png` are now the Director's ElevenLabs plates (replaced Dec 3). One picture per state, text drawn by the game, no filters or zoom.
- **Storybook opening:** 3 pages, fade-and-slide, tap / click / Space for next page, Skip always visible, Esc skips. Plays once on first launch before the tutorial; later under "Story" in the menu. Pictures `assets/storybook/page-1.jpg`, `page-2.jpg`, `page-3.jpg` (1920x1080, no baked text). The game draws these captions in a band at the bottom:
  1. "At 2:14 in the morning, Cat Girl could not sleep. Then a soft shimmer drifted past her window. It was Ghost Girl, smiling in the moonlight."
  2. "Ghost Girl led Cat Girl into Spirit Town. 'The lamp lights are disappearing,' she whispered. 'If we do not find out why, the town will stay dim and sleepy.'"
  3. "Cat Girl and Ghost Girl hurried to the railway. They rode a little cart beneath the moon, gathering dropped gems and lantern pieces."

## C. Small fixes
1. Remove the LEFT / MIDDLE / RIGHT lane labels everywhere.
2. Debug panel **off by default** (still in Settings and F3).
3. Android landscape: Start must request fullscreen and then lock landscape; if the lock fails, show the "turn your phone sideways" prompt. Test on Android Chrome.
4. Ghost Girl cheers stay (lanterns 5, 10, 15...).
5. Cat Girl's size in the cart: leave until part E is in; she must not hide gems or lanterns.

## D. README (judges read it)
Rewrite to match what is live: both rides playable; the station ending and unlock; the storybook; keyboard and touch work everywhere; the seated **Wii Balance Board is optional and experimental, desktop Chrome or Edge only** (WebHID), keyboard and touch are the fallback. Remove "Pages isn't live", "Rhythm Ride is a placeholder" and "board not connected". Music: ElevenLabs tracks and public-domain ragtime arrangements; sound effects and voice: ElevenLabs; art: ChatGPT image tools and ElevenLabs. Update `docs/ART_DISCLOSURE.md` to match.

## E. Layout rebuild (branch `layout-rebuild`)
Why: lane spacing is `min(w*0.2, h*0.42)`, so on a narrow screen the lanes, and every prop sized in lane units, shrink; the horizon picture is stretched to the screen width; the track picture is stretched up to many times its size near the camera.
1. **One camera.** Lane spacing from screen **height** (about h*0.42 at the cart); a narrow screen shows less to the sides instead of a smaller world. Horizon pictures keep their aspect and crop at the sides.
2. **One scale sheet** (lane = 1.5 m), all sizes in lane units at the cart, no per-item tweaks: lamp post 2.0, low fence 0.6, blossom tree 3.2, bush / flowers / rocks 0.5, crystal 0.8, waterfall 5.0, cliff 4.5, station building 6.0. Collectibles: lantern 0.45, gem 0.35, key 0.4. Cart width 0.9. Put the sheet in `config.js` so the Director can tune it.
3. **Track:** `assets/track/track-3lane-tile.jpg` (2048x2048, flat top-down, seamless top to bottom). Draw it in horizontal slices with perspective. **Curves:** no art needed; bend the track by shifting each slice sideways along a smooth offset (the same tile follows the curve). **Junction:** `assets/track/track-3lane-junction-right.jpg` (2048x1152, flat top-down): the right lane splits off to the upper right; `track-3lane-junction-left.jpg` is the mirror (left lane splits off to the upper left). Use them where a branch begins.
4. **Layers, back to front:** sky -> far hills/horizon strip (crop, never stretch) -> ground both sides -> track -> roadside props (scale sheet) -> collectibles -> cart and Cat Girl -> HUD.
5. **Side view** (waterfall, bridge, sideways rails in `assets/side-view/`): parallax layers sized from screen height: `sky-moon-backdrop.png` (fixed) -> `waterfall-panorama.png` (far, slow) -> `fence-waterfall-strip.png` / `stone-bridge.png` / `waterfall-tall.png` (mid) -> **`track-side-strip.png` (new, 1800x320, transparent, seamless left-right; tile it, never stretch)** -> `cart-side-with-girl.png` -> foreground. Track strip height about 0.12 of screen height; the cart sits on its rail.
6. Check at 1920x1080 (laptop first), 2340x1080 and 1080x2340. Commit screenshots of all three to `docs/review/layout/`.

## New art in the repo today
`assets/ui/` logo, wisps, plates, menu background; `assets/lamps/lamp-dark-1..6.png`; `assets/characters/honey-bunny/honey-bunny-point.png` (Rhythm Ride tutorial, she points at the floorboards); `assets/characters/first-visitor/`; `assets/characters/residents/` (reference sheets, not used yet); `assets/track/track-3lane-tile.jpg`; `assets/storybook/`. `assets/characters/cat-girl/cat-paws-on-board.png` (two cat paws on the board, top-down) for the board help screen, next to `cat-girl-on-board.png`.
