/*
 * Runs one Rhythm Ride song (Build 04): plays the music, keeps the song clock, feeds pad presses to the
 * session and draws each frame. main.js only calls start(), frame() and stop().
 *
 * The clock follows the music: it runs on the browser's timer for smoothness and is nudged back to the
 * music's own position whenever they drift more than 40 ms apart. If the song cannot play, the ride still runs
 * silently on the timer, so nothing ever gets stuck.
 */
(function (ST) {
  'use strict';

  const LEAD_IN = 2.0; // seconds of "Get ready" before the music starts

  class RhythmGame {
    // opts: { renderer, assets, pads, board, settings: { offsetSec }, onDone(result) }
    constructor(opts) {
      this.o = opts;
      this.view = new ST.RhythmRenderer(opts.renderer, opts.assets);
      this.session = null;
      this.audio = null;
    }

    get playing() { return !!this.session; }

    // song: { key (into ST.BEATMAPS), title, level, gentle }
    start(song) {
      this.stop();
      const map = ST.BEATMAPS && ST.BEATMAPS[song.key];
      if (!map) return false;
      // Director, Dec 4: the Tutorial is a fixed, slow corner-by-corner pattern (config.js rhythmTutorial).
      const chart = song.tutorial
        ? ST.Rhythm.buildTutorialChart(map, ST.CONFIG && ST.CONFIG.rhythmTutorial)
        : ST.Rhythm.buildChart(map, { level: song.level, gentle: song.gentle, every: song.every, seed: hash(song.key),
          sparseGapSec: this.o.settings && this.o.settings.sparseGapSec });
      const goodSec = this.o.board && this.o.board.isLive && this.o.board.isLive() ? 0.22 : 0.18; // a little kinder on the board
      this.session = new ST.Rhythm.RhythmSession(chart, { goodSec, starEvery: song.starEvery || 0, forgiving: !!chart.tutorial });
      this.loopLen = chart.duration > map.duration ? map.duration : 0; // the song repeats under a long tutorial
      this.song = song;
      this.bpm = map.bpm; // step rate for the walking motion
      this.offset = (this.o.settings && this.o.settings.offsetSec) || 0;
      this.anchor = performance.now() + LEAD_IN * 1000;  // clock time at which song time is 0
      this.started = false;
      this.stung = false; // ending sting not played yet
      this.audioOk = true;
      try {
        this.audio = new Audio(map.audio);
        this.audio.preload = 'auto';
        this.audio.volume = 0.55; // Dec 2: was 0.8; music sat over the sound effects on the Director's phone
        this.audio.loop = !!this.loopLen;
        this.audio.addEventListener('error', () => { this.audioOk = false; console.warn('[Spirit Town] rhythm song could not load: ' + map.audio); });
      } catch (_) { this.audio = null; this.audioOk = false; }
      this.o.pads.setActive(true);
      return true;
    }

    stop() {
      if (this.audio) { try { this.audio.pause(); } catch (_) { /* ignore */ } }
      this.audio = null;
      this.session = null;
      if (this.o.pads) this.o.pads.setActive(false);
    }

    // Song time in seconds (negative during the lead-in).
    songTime(now) {
      let t = (now - this.anchor) / 1000;
      if (!this.started && t >= 0 && this.audio && this.audioOk) {
        this.started = true;
        const p = this.audio.play();
        if (p && p.catch) p.catch(() => { this.audioOk = false; });
      }
      const a = this.audio;
      if (this.started && a && this.audioOk && !a.paused && a.currentTime > 0) {
        let at = a.currentTime;
        // A repeating song restarts its own clock at 0: add the repeats already played.
        if (this.loopLen) at += Math.round((t - at) / this.loopLen) * this.loopLen;
        if (Math.abs(at - t) > 0.04) { this.anchor = now - at * 1000; t = at; }
      }
      return t - this.offset;
    }

    frame(now) {
      const s = this.session;
      if (!s) return;
      const t = this.songTime(now);
      const pads = this.o.pads.poll();
      for (const lane of pads.taps) {
        if (!s.press(lane, t)) continue;
        const e = s.events[s.events.length - 1];
        ST.Audio.play('rhythmHit');
        if (e.bonus) ST.Audio.play('star'); // the special rising chime for the rare star (code-made)
        if (this.o.onReward) { this.o.onReward(e.reward); if (e.bonus) this.o.onReward(e.bonus); }
      }
      this.view.draw(s, t, pads, { bpm: this.bpm, title: this.song.title, tutorial: !!this.song.gentle, board: this.o.board && this.o.board.isLive && this.o.board.isLive() });
      s.update(t);
      // A soft sound for a floorboard that passed by (once per frame at most, so a cluster stays quiet).
      // Not in the tutorial: there a miss makes no sound at all.
      if (!s.chart.tutorial && s.events.some((ev) => ev.type === 'miss')) ST.Audio.play('rhythmMiss');
      // The ending sting, once, as the window close-up starts to light up.
      if (!this.stung && t >= ST.RhythmRenderer.windowTime(s)) { this.stung = true; ST.Audio.play('ending'); }
      const ended = this.audio && this.audio.ended && !this.loopLen;
      if (s.done || ended) {
        const gems = s.rewards.filter((r) => r.type === 'gem' && !r.bonus).length;
        const result = { title: this.song.title, lit: s.lit, total: s.total, perfect: s.counts.perfect, best: s.best, song: this.song,
          gems, lanterns: s.rewards.filter((r) => r.type === 'lantern').length, stars: s.rewards.filter((r) => r.bonus).length };
        this.stop();
        if (this.o.onDone) this.o.onDone(result);
      }
    }
  }

  // Small stable number from a song key, so each song always gets the same floorboard pattern.
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  ST.RhythmGame = RhythmGame;
})(window.SpiritTown = window.SpiritTown || {});
