---
inclusion: always
---

# Music update, Dec 2 2026 (read this with music.md)

New AI-made pop, rock and country (or K-pop) versions replace the old software-made pop and rock. The pop and rock **filenames are unchanged**, so existing code that loads `<song>_pop.mp3` and `<song>_rock.mp3` now plays the new audio. Their beat maps were rebuilt from the audio and must be used with the new files.

| Song | pop | rock | new third version |
| --- | --- | --- | --- |
| the_entertainer | yes | yes | `country` |
| maple_leaf_rag | yes | yes | `kpop` |
| frog_legs_rag | yes | yes | `country` |

Unchanged: `piano`, `organ`, `swing`, `electro_swing` (still MIDI-based; their beat maps are as before). The old pop and rock files are kept in `assets/music/_superseded/<song>/`; do not load them.

## What changed in the files
- Every new track was trimmed so it starts exactly on a downbeat (the first bar line) and ends on a bar line with a 3 second fade-out. Lengths are 47 to 58 seconds, shorter than the old 4 minute versions. If the game needs a longer song, loop the track at its last downbeat or ask for a longer one.
- Tempo is exact: 72 BPM (the_entertainer, maple_leaf_rag) and 76 BPM (frog_legs_rag), 2/4.
- Beat maps keep the same top-level keys as before (`beats`, `downbeats`, `notes`, `bpm`, `seconds_per_beat`, `duration_sec`, `tiers`) plus `"source": "audio_derived"`.
- `notes` are note onsets found in the audio, not melody notes. They have `time`, `duration`, `beat`, `bar`, `beat_in_bar` and `tier`, but **no `pitch`**. Do not read `pitch` for these versions.
- `tier` rules are the same as before: `easy` = onset on a beat, `medium` = adds 8th notes, `hard` = every detected onset. Detection is automatic and can add or miss a note; for the seated Balance Board mode use `easy`, and if easy feels sparse (the_entertainer rock and frog_legs_rag country have the fewest notes) fall back to `beats` or `downbeats`.
- Do not edit the beat maps by hand; ask for a regenerated one.

## Credit
The new audio was generated with ElevenLabs Music from Tiva's own piano and organ arrangements as references. Add it to the AI disclosure in `docs/ART_DISCLOSURE.md` (music section).
