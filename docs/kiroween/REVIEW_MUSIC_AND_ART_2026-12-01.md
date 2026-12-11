# Review: music pack, main theme and 12/1 gems and lanterns (Kiro, Dec 1, 2026)

**Source:** GitHub `main`, two commits by Claude (`99c1e7b` at 00:39 and `774bd88` at 01:02, Dec 1). Kiro fetched them and merged them into its local copy as `0b3454a`. Nothing was pushed, and **no game code was changed**: the Director said "we'll talk about everything later this morning".

## Music (`assets/music/`)

- **What's there:** 3 ragtime pieces (The Entertainer, Maple Leaf Rag, Frog Legs Rag) × 6 versions (piano, organ, swing, rock, pop, electro swing) = **18 MP3s** of about 3.3–3.6 MB each. Each has a matching `.mid` and `_beatmap.json`. There is also a 60-second **main theme**, `main-theme/spirit-town-rag-main-theme.mp3` (1.4 MB).
- **Beat maps:** Kiro read all 18 with a script. Counts are cumulative: medium includes easy, and hard includes everything.

| Song | BPM | Length | Notes: easy / medium / hard | Closest easy notes | Easy notes per second |
| --- | --- | --- | --- | --- | --- |
| The Entertainer | 72 | 253 s | 180 / 416 / 789 | 0.833 s | 0.71 |
| Maple Leaf Rag | 72 | 240 s | 191 / 347 / 762 | 0.833 s | 0.80 |
| Frog Legs Rag | 76 | 235 s | 159 / 429 / 852 | 0.789 s | 0.68 |

- **Format:** each file has `beats` and `downbeats` (in seconds), and a `notes` list with time, duration, pitch, beat, bar, beat_in_bar and tier. The six versions of a song share the same note counts; the swing versions shift some times, as the README says.
- **For seated Balance Board play:** on easy, notes are never closer than about 0.8 s, and average under one per second. That suits a seated board, where a short press or lean has to be separated from noise. Hard averages about 3.4 notes per second, which is likely too fast for the board but fine for keyboard and touch.
- **Size:** about 62 MB of MP3s in total. The game should load **only the one track being played**, never the whole pack.
- **Rights:** the three compositions are early-1900s rags (Scott Joplin, and James Scott for Frog Legs Rag), which should be public domain. Whether a piece is public domain and who owns *these recordings* are separate questions. **Director to confirm:** where the 18 recordings and the main theme came from, and that the contest's "no third-party copyrighted music" rule is met. To be added to `docs/ART_DISCLOSURE.md`.
- **Known limits (from the README):** Frog Legs Rag was read from the score by software and hasn't been checked by ear. The Entertainer's bar 1 is its pickup measure.

## Gems (`assets/gems/`) and lanterns (`assets/lanterns/`)

- 5 gems and 9 lanterns, transparent PNGs about 260×375 to 415×395 px, plus the source sheets in `assets/_source/`. The steering note says these **replace** all earlier gem and lantern art, and that Tiva ruled them final.
- **⚠ Two gem files are swapped.** Checked by eye and by measuring each file's average colour:
  - `gem-pink-heart.png` contains the **iridescent star** (blue-violet).
  - `gem-rare-star.png` contains the **pink heart** (pink).

  The source sheet itself is correct. **Proposal:** Claude re-exports the two files with the right names. The project rule is that Kiro never renames source PNGs, so Kiro hasn't touched them. Until then, Kiro can point the game's manifest at the correct picture for each role.
- **The other 12 files match their names:** blue, purple and gold gems, and all 9 lanterns. Kiro first misread four lanterns as swapped, because several pictures shown together didn't appear in the order they were opened. Measuring the colours confirmed the lanterns are correct.
- **The game still uses the old art** (`assets/temp/.../lantern-lit.png` and `assets/props/gems/*-2.png`). Switching to the new files is a manifest change, waiting for today's discussion.

## Questions for later this morning

1. **Switch the ride's lanterns and gems to the new art** now? This includes adding the rare star gem as a fifth gem. A config setting would control how rare it is.
2. **Which lanterns appear in the ride?** Today it's one kind (lit). The steering note says common vs rare isn't decided yet, so it would go in config.
3. **Main theme:** play it on the title screen and during the ride, through the music slot built overnight?
4. **Rhythm Ride (Build 04):** use the beat maps, with easy as the default for the board. How should notes map to lanes or inputs? The steering note says that's a design choice the files leave open.
5. **Gem file swap:** Claude re-exports the two files, or Kiro maps around it in the manifest?
6. **Music rights:** where did the recordings and the main theme come from?
