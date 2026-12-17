# Spirit Town — Art and Pre-existing Work Disclosure

The Kiroween 2026 rules require disclosing pre-existing work. This file records what the Director has stated. Per-file attribution is still **pending verification**.

## AI-generated art

- **Track world, tunnel, bridge, waterfall and cave scenery** (`assets/track-world/`, `assets/track-world/tunnel/`): created with OpenAI's ChatGPT image-generation tools on Nov 26–27, 2026, under the Director's instructions. Some pieces were regenerated on solid green backgrounds so they could be cut out. *(Director's statement, Nov 27, 2026.)*
- **Librarian v2 set** (`assets/track-world/librarian-v2/`: carts, rear-view passengers, curved track, side-view scenery): provenance **not yet stated**. *To be filled in by the Director.*
- **Earlier character, cart, lantern, gem and UI sprites** (`assets/characters/`, `assets/props/`, `assets/temp/`): generated in earlier chats, before this build, and recovered on Nov 26, 2026. This is a separate set with a separate history. Tool and dates: *to be confirmed by the Director.*
- **Reference graphics** (`assets/references/`): planning only, not used in the game.

## Code

All code in `index.html`, `styles.css`, `src/`, `tests/` and `tools/` was written with Kiro during the submission period (from Nov 26, 2026), under the MIT licence in `LICENSE`.

## Sound and music

- **Sound effects** (`assets/sfx/`, Dec 2, 2026): ten files **generated with ElevenLabs** (AI sound effects): lantern, gem and key pickups, the cart rolling loop, the ghost whoosh (into and out of the cave), the station chime, Rhythm Ride hit and miss, the ending sting and Honey Bunny's giggle. *(`.kiro/steering/sfx-2026-12-02.md`, Dec 2, 2026.)* A few small sounds are still generated in code (`src/game/audio.js`): the soft "whiff" for a missed grab, the rare-star chime, and quiet stand-ins used only if a sound file fails to load.
- **Voice** (`assets/voice/ghost_girl_tutorial_full.mp3`, 60 s): Ghost Girl reading the full tutorial script, **generated with ElevenLabs** (AI voice), Dec 2, 2026. Since the Director's play test (Dec 3) it plays as the first cart ride starts, explaining steering and grabbing.
- **Main theme** (`assets/music/main-theme/spirit-town-rag-main-theme.mp3`, 60 s): **generated with ElevenLabs** (AI music) by the Director. *(Director's statement, Dec 1, 2026; corrects an earlier note that said Claude made it.)* The Director owns the music, on a paid ElevenLabs account. *(Director, Dec 1, 2026.)*
- **Rhythm tracks** (`assets/music/<song>/`): 18 ragtime recordings (The Entertainer, Maple Leaf Rag, Frog Legs Rag, each in 6 styles), with MIDI files and beat maps.
  - **Made by Claude** (AI) from MIDI files. For Frog Legs Rag, a simple piano version was made from the original sheet music, and the variations were based on it. *(Director's statement, Dec 1, 2026.)*
  - **Compositions:** all three are public domain (early-1900s ragtime), which is why they were chosen. *(Director, Dec 1, 2026.)* No third-party recordings are used.
  - **Dec 2 update: pop, rock, country and K-pop.** The pop and rock versions of all three songs were replaced (same filenames), and a third new version was added: country for The Entertainer and Frog Legs Rag, K-pop for Maple Leaf Rag. They were **generated with ElevenLabs Music** (AI), using Tiva's own piano and organ arrangements as references. Each is 47 to 58 seconds. Their beat maps were rebuilt from the audio. The older Claude-made pop and rock files are kept in `assets/music/_superseded/` and are not used. *(`.kiro/steering/music-update-2026-12-02.md`, Dec 2, 2026.)* Piano, organ, swing and electro swing are unchanged (made by Claude from MIDI).
- **In the game today:** the main theme on the title, menu and settings screens (not under the story clips), during the cart ride (if that switch is on), and in the Rhythm Ride Tutorial and Quick Play. The rag tracks (21 versions) play in the Rhythm Ride.
- **Tutorial video** (`assets/tutorial/tutorial-20s.mp4`): Ghost Girl's voice generated with ElevenLabs, lip sync made with HeyGen *(`assets/tutorial/README.md`)*.

## Dec 2–3 art (title, menu, storybook, station)

- **Station pictures** (`assets/station/`) and **side-view pieces** (`assets/side-view/`): made with ChatGPT *(director decisions, Dec 2)*.
- **Logo, wisps, button plates, menu background** (`assets/ui/`), **lamp cut-outs** (`assets/lamps/`), **Cat Girl board pictures** (`assets/characters/cat-girl/`) and the **Rhythm Ride hallway pair** (`assets/rhythm-ride/`): made with ElevenLabs image tools (Claude and the Director, Dec 2–3). The final plates are the Director's ElevenLabs plates (Dec 3).
- **Storybook pages** (`assets/storybook/`): from the Director's own storybook "Cat Girl and the Missing Lamp Lights" (Nov 5), widened to 16:9 with the text removed and Cat Girl redrawn to match the game, with ElevenLabs image edit, Dec 3 *(`assets/storybook/README.md`)*. The captions are drawn by the game.
- **Made with ElevenLabs image tools by Claude, under the Director's direction** *(Director, Dec 3)*: the First Visitor (`assets/characters/first-visitor/`), Honey Bunny pointing (`assets/characters/honey-bunny/honey-bunny-point.png`), the track texture and junction tiles (`assets/track/`), the side-view rail strip (`assets/side-view/track-side-strip.png`), the cat paws (`assets/characters/cat-girl/cat-paws-on-board.png`), the title background and the menu background (`assets/ui/`), and the storybook edits. The logo was later replaced by a smaller copy of the same picture (1200 px).

## Story clips and narration (Dec 3 evening)

*(Director's answer, Dec 3, 2026, written by Claude and passed on by the Director.)*
- **Story page pictures** *(Director, Dec 3)*:
  - `page-1.jpg`, `page-2.jpg`, `page-3.jpg`: from the Director's own storybook "Cat Girl and the Missing Lamp Lights", whose pictures were made with ChatGPT. Claude regenerated some of them with ElevenLabs image generation (gpt-image model) so Cat Girl's colours match the game.
  - `page-4-hallway.jpg`, `page-5-home.jpg`: new, made by Claude with ElevenLabs image generation (gpt-image model), so the story ends the way the Director asked.
- **Story clips** (`assets/storybook/story-1-2.mp4`, `story-3.mp4`, `story-4.mp4`, `story-5.mp4`): page-turn clips assembled by the Director in the YouCut video editor. Claude then trimmed them, added fades and mixed in the narration with ffmpeg.
- **Princess narration** (`assets/voice/princess-1..5-*.mp3`, also mixed into the clips): an ElevenLabs designed voice ("Princess"), eleven_v4 text-to-speech. Claude wrote the script and the Director approved it. The game shows the same words as captions.
- No music plays under the clips.

## 12/1 gems and lanterns

`assets/gems/` and `assets/lanterns/` (cut from `assets/_source/` sheets) are the Director's new art, ruled final on Dec 1, 2026. They replace the earlier gem and lantern sprites in the game. Tool and date: *to be confirmed by the Director* (presumed AI-generated, like the rest of the art).

## 12/1 ride backgrounds

`assets/backgrounds/` (`sky-night.png`, `horizon-far.png`, `horizon-near.png`, `ground-meadow.png`): made by the Director with ChatGPT from the prompt in `docs/ART_REQUEST_CHATGPT.md`, Dec 1, 2026 *(Claude's note, `.kiro/steering/backgrounds-2026-12-01.md`; Director to confirm)*. In the game from Dec 1. **Not yet ruled final.**

## Text for the Devpost submission (draft)

> Spirit Town's code was built with Kiro during the Kiroween 2026 submission period. The illustrated art (scenery, tunnel and cave pieces, characters, lanterns and gems, the station, the storybook pages and the menu art) was generated with AI image tools (OpenAI ChatGPT and ElevenLabs) under the creator's direction. The tutorial video's lip sync was made with HeyGen. The story pages come from the creator's own ChatGPT-illustrated storybook, partly regenerated with ElevenLabs to match the game, plus two new closing pages made with ElevenLabs. The story clips were assembled by the creator in the YouCut video editor and finished with ffmpeg, with narration by an ElevenLabs designed voice (AI) reading a script written with Claude. Part of it was made before this build began, and it is disclosed here as pre-existing work. The main theme was generated with ElevenLabs (AI music). The rhythm tracks are public-domain ragtime compositions (Scott Joplin and James Scott): the piano, organ and swing styles were produced with Claude (AI) using MIDI and the original sheet music, and the pop, rock, country and K-pop styles were generated with ElevenLabs Music (AI) from the creator's own piano and organ arrangements. No third-party recordings are used. The sound effects and Ghost Girl's voice were generated with ElevenLabs (AI); a few small sounds are generated in code.
