---
inclusion: always
---

# Spirit Town music (rhythm mode)

All rhythm-mode music is in `assets/music/`, one folder per song:
`the_entertainer`, `maple_leaf_rag`, `frog_legs_rag`. Read `assets/music/README.txt` first.

Each song has six versions: `piano`, `organ`, `swing`, `rock`, `pop`, `electro_swing`.
Each version is three files with the same name:
- `<song>_<version>.mp3` - the audio the game plays
- `<song>_<version>.mid` - the notes
- `<song>_<version>_beatmap.json` - every melody note with its time in seconds

Rules:
- Use the beat map that matches the audio being played. Swing and electro_swing push off-beat
  8th notes late, so their note times differ from the other four versions.
- The beat map has `beats`, `downbeats`, and `notes` (time, duration, pitch, bar, beat_in_bar, tier).
- `tier` is the lowest difficulty a note appears in: `easy` (on a beat), `medium` (adds 8th notes),
  `hard` (all notes). Players on the Wii Balance Board are seated, so default to `easy`.
- Tempo: the_entertainer 72 BPM, maple_leaf_rag 72 BPM, frog_legs_rag 76 BPM. Time signature 2/4.
- Do not edit the beat maps by hand to fix timing; ask for a regenerated one.
- Lane or input assignment is a game design choice and is not in the files.
- Known limits: frog_legs_rag notes were read from the score by software and not checked by ear;
  the_entertainer bar 1 is its pickup measure.
