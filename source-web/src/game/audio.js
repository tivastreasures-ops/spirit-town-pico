/*
 * Sound effects come from assets/sfx/ (ElevenLabs, Dec 2), with small code-made sounds as the fallback and
 * for anything not in that list. The music track here is the Spirit Town main theme (assets/music/main-theme/),
 * made by Claude from public-domain material (see docs/ART_DISCLOSURE.md).
 * The audio context is created on the first user gesture, as browsers require.
 */
(function (ST) {
  'use strict';

  let ctx = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, gain, type) {
    const c = ensure();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    const t0 = c.currentTime + start;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  // Background music: the main theme (assets.js, MANIFEST.music.title), looping.
  // Director, Dec 1: plays on the title screen (and later the Rhythm Ride tutorial), NOT during the cart ride.
  // Browsers only allow sound after the player clicks or presses a key, so it starts on the first one.
  // A missing file is ignored quietly.
  let music = null;
  const MUSIC_VOLUME = 0.22, DUCK_VOLUME = 0.07; // ducked = while Ghost Girl's tutorial voice speaks
  let ducked = false;
  let musicOn = true;
  let wanted = false;   // true while a screen that should have music is showing
  let currentScreen = 'title';
  try { musicOn = localStorage.getItem('spiritTown.music') !== 'off'; } catch (_) { musicOn = true; }
  // Music during the cart ride: the same main theme, looping. Director, Dec 1: "I wanted to hear music when
  // I played", as its own toggle in Settings. On unless turned off. (The main Music switch still silences all music.)
  let rideMusicOn = true;
  try { rideMusicOn = localStorage.getItem('spiritTown.rideMusic') !== 'off'; } catch (_) { rideMusicOn = true; }
  // Sound effects (pickups, the "whiff", cart roll, cave whoosh, Rhythm Ride hits). Director, Dec 1: can be turned off in Settings.
  let soundsOn = true;
  try { soundsOn = localStorage.getItem('spiritTown.sounds') !== 'off'; } catch (_) { soundsOn = true; }

  function track() { return ST.MANIFEST && ST.MANIFEST.music && ST.MANIFEST.music.title; }

  function syncMusic() {
    const src = track();
    if (!src) return;
    try {
      if (wanted && musicOn) {
        if (!music) {
          music = new Audio(src);
          music.loop = true;
          music.volume = ducked ? DUCK_VOLUME : MUSIC_VOLUME; // Dec 2: was 0.35; the Director heard the music over the sound effects on her phone
          // Short notes in the browser console (F12), so it's easy to see why there is or isn't music.
          music.addEventListener('playing', () => console.info('[Spirit Town] music playing: ' + src));
          music.addEventListener('error', () => {
            // Error codes: 1 = stopped, 2 = network/file access, 3 = could not decode, 4 = file type or address not allowed
            const e = music && music.error;
            console.warn('[Spirit Town] music file could not load: ' + src + ' (error ' + (e ? e.code : '?') + (e && e.message ? ': ' + e.message : '') + '; page address: ' + location.protocol + ')');
            music = null;
          });
        }
        const p = music.play();
        if (p && p.catch) p.catch(() => console.info('[Spirit Town] music waiting for a click or key press (browser rule)'));
      } else if (music) {
        music.pause();
      }
    } catch (_) { music = null; }
  }

  // ---- Sound effect files (Dec 2, ElevenLabs; list in assets.js, MANIFEST.sfx) ----
  // Each file is loaded once; every play uses a copy, so quick repeats can overlap.
  // If a file fails to load or play, the small code-made sound below plays instead. Nothing ever throws.
  // Volumes are kept low so effects sit under the music (the cart roll at 30%, the miss softest of all).
  const SFX_VOLUME = {
    lantern: 0.5, gem: 0.45, key: 0.5, whoosh: 0.35, station: 0.55,
    rhythmHit: 0.4, rhythmMiss: 0.2, ending: 0.6, giggle: 0.5, roll: 0.3,
  };
  const sfx = {}; // name -> { el, ok }

  function sfxSrc(name) { return ST.MANIFEST && ST.MANIFEST.sfx && ST.MANIFEST.sfx[name]; }

  // The loaded element for a sound, or null if there is no file or it failed.
  function sfxEl(name) {
    if (!sfx[name]) {
      const src = sfxSrc(name);
      if (!src || typeof Audio === 'undefined') { sfx[name] = { el: null, ok: false }; return null; }
      try {
        const entry = { el: new Audio(src), ok: true };
        entry.el.preload = 'auto';
        entry.el.addEventListener('error', () => { entry.ok = false; console.warn('[Spirit Town] sound file could not load: ' + src); });
        sfx[name] = entry;
      } catch (_) { sfx[name] = { el: null, ok: false }; }
    }
    return sfx[name].ok ? sfx[name].el : null;
  }

  // Play a sound file. Returns false when there is no usable file, so the caller plays the code-made sound.
  function playFile(name) {
    const el = sfxEl(name);
    if (!el) return false;
    try {
      const copy = el.cloneNode();
      copy.volume = SFX_VOLUME[name] || 0.4;
      const p = copy.play();
      if (p && p.catch) p.catch(() => { sfx[name].ok = false; codeSound(name); });
      return true;
    } catch (_) { return false; }
  }

  // The small code-made sounds: the originals for pickups, plus quiet stand-ins for the newer events.
  // Every one peaks at 0.12 or below, so nothing is ever loud or sudden.
  function codeSound(name) {
    try {
      if (name === 'collect' || name === 'lantern') { tone(784, 0, 0.25, 0.12); tone(1175, 0.09, 0.35, 0.1); }
      else if (name === 'gem') { tone(1319, 0, 0.18, 0.08); tone(1568, 0.07, 0.2, 0.08); tone(2093, 0.14, 0.3, 0.07); }
      else if (name === 'key' || name === 'star') {
        // A soft rising arpeggio: special, never loud. The rare star in the Rhythm Ride keeps this one.
        [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.4, 0.09, 'triangle'));
        tone(1568, 0.36, 0.6, 0.05);
      }
      else if (name === 'whiff') { tone(220, 0, 0.12, 0.04, 'triangle'); }
      else if (name === 'rhythmHit') { tone(988, 0, 0.15, 0.08); }
      else if (name === 'rhythmMiss') { tone(196, 0, 0.12, 0.03, 'triangle'); }
      else if (name === 'whoosh') { tone(330, 0, 0.4, 0.03, 'triangle'); tone(247, 0.12, 0.4, 0.025, 'triangle'); }
      else if (name === 'station' || name === 'ending') { [659, 784, 988].forEach((f, i) => tone(f, i * 0.18, 0.8, 0.07)); }
      else if (name === 'giggle') { [1175, 1319, 1175].forEach((f, i) => tone(f, i * 0.08, 0.1, 0.05)); }
    } catch (_) { /* audio is optional */ }
  }

  // ---- The cart rolling loop: quiet, under the music, only while the ride is running ----
  let rollEl = null;
  let rollRate = 1;
  function setRoll(on, rate) {
    try {
      if (!on || !soundsOn) { if (rollEl) rollEl.pause(); return; }
      if (!rollEl) {
        const base = sfxEl('roll');
        if (!base) return; // no file: no rolling sound (there was never a code-made one)
        rollEl = base.cloneNode();
        rollEl.loop = true;
        rollEl.volume = SFX_VOLUME.roll;
        rollEl.preservesPitch = false; // faster cart = faster, slightly higher roll
      }
      // Follow the cart's speed gently; only touch the element when the change is noticeable.
      const r = Math.max(0.8, Math.min(1.25, rate || 1));
      if (Math.abs(r - rollRate) > 0.02) { rollRate = r; rollEl.playbackRate = r; }
      if (rollEl.paused) { const p = rollEl.play(); if (p && p.catch) p.catch(() => {}); }
    } catch (_) { rollEl = null; }
  }

  ST.Audio = {
    unlock() {
      try { ensure(); } catch (_) { /* audio is optional */ }
      Object.keys((ST.MANIFEST && ST.MANIFEST.sfx) || {}).forEach(sfxEl); // start loading the sound files
      syncMusic();
    },
    // on: true while the cart ride is running; rate: cart speed relative to cruise (1 = cruise).
    roll(on, rate) { setRoll(on, rate); },
    // Turn the music down (true) while a voice speaks, and back up (false).
    duck(on) {
      ducked = !!on;
      try { if (music) music.volume = ducked ? DUCK_VOLUME : MUSIC_VOLUME; } catch (_) { /* ignore */ }
    },
    hasMusic() { return !!track(); },
    get musicOn() { return musicOn; },
    setMusic(on) {
      musicOn = !!on;
      try { localStorage.setItem('spiritTown.music', on ? 'on' : 'off'); } catch (_) { /* this visit only */ }
      syncMusic();
    },
    // Called by main.js when the screen changes: music on the title, menu and settings screens, and during the ride
    // while "Music during the ride" is on. Off elsewhere (Town and Rhythm placeholders, review screenshots).
    musicFor(screen) {
      currentScreen = screen;
      // Dec 2: also the menu and the balance board help. Not the tutorial clips (they have their own sound).
      // Dec 3 evening: NOT the story clips (Director: "Don't add any music under the clips"; they carry the narration).
      wanted = ['title', 'menu', 'settings', 'board'].indexOf(screen) >= 0 || (screen === 'ride' && rideMusicOn);
      syncMusic();
    },
    get rideMusicOn() { return rideMusicOn; },
    setRideMusic(on) {
      rideMusicOn = !!on;
      try { localStorage.setItem('spiritTown.rideMusic', on ? 'on' : 'off'); } catch (_) { /* this visit only */ }
      ST.Audio.musicFor(currentScreen);
    },
    get soundsOn() { return soundsOn; },
    setSounds(on) {
      soundsOn = !!on;
      try { localStorage.setItem('spiritTown.sounds', on ? 'on' : 'off'); } catch (_) { /* this visit only */ }
      if (!soundsOn) setRoll(false);
    },
    // Names: lantern, gem, key, whoosh, station, rhythmHit, rhythmMiss, ending, giggle (files, with code-made
    // fallbacks), and whiff, star (code-made only: not in the Dec 2 list).
    play(name) {
      if (!soundsOn) return;
      try { if (!playFile(name)) codeSound(name); } catch (_) { /* audio is optional */ }
    },
  };
})(window.SpiritTown = window.SpiritTown || {});
