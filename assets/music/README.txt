SPIRIT TOWN MUSIC PACK - how to use these files

Each song folder has six versions: piano, organ, swing, rock, pop, electro_swing.
Every version comes as three files with the same name:
  .mp3           the audio to play in the game
  .mid           the notes (use this for the beat map or to remix)
  _beatmap.json  every melody note with its exact time in seconds

TEMPO (2/4 time)
  the_entertainer  72 BPM    maple_leaf_rag  72 BPM (slowed to 60% of your file)    frog_legs_rag  76 BPM
  Rock and pop keep the original timing. Swing and electro_swing push the off-beat
  8th notes late (triplet feel), so their melody times differ slightly from the
  others. Always use the beatmap that matches the audio you are playing.

BEAT MAP FILE
  beats        time in seconds of every beat
  downbeats    time in seconds of the first beat of each bar
  notes        one entry per melody note (the top note of the right hand):
               time (s), duration (s), pitch (MIDI number), bar, beat_in_bar, tier
  tier         easy   = notes that land on a beat
               medium = easy plus the 8th notes
               hard   = every melody note
  A game can play a tier and everything below it.

KNOWN LIMITS
  - frog_legs_rag was read from the PDF score by software and has not been checked
    by ear. If a bar sounds wrong, tell Claude the bar number from the PDF.
  - the_entertainer: bar 1 in the beat map is the pickup measure. The bar lines
    stay in step with the music; only the numbering starts one earlier than sheet music.
  - Organ versions are softer; the very high notes may still be sharp.
