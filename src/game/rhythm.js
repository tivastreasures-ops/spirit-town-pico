/*
 * Rhythm Ride logic (Build 04). Pure: no drawing, no sound, no devices. Tested in tests/ride-logic.test.js.
 *
 * A haunted-hallway walk with four coloured floorboard lanes (amber, teal, pink, violet). Glowing floorboards
 * slide toward the player in time with the music; press that lane as the board reaches the glowing line, and
 * it gives a gem or lantern of its colour (Director, Dec 2). Ten in a row also gives a rare star gem.
 * Cozy rules (product.md): no fail state, no score penalty. A miss just passes by quietly.
 *
 * Note times come from the beat maps (src/game/beatmaps-data.js, copied unchanged from assets/music).
 * Which floorboard a note uses is the game's choice (music.md: lanes are not in the files, and pitch must not
 * be used), so lanes are picked by a seeded random that avoids awkward repeats.
 */
(function (ST) {
  'use strict';

  const LANES = 4;
  const DEFAULTS = { perfectSec: 0.08, goodSec: 0.18, leadIn: 2.0 };

  // Seeded random (same as rng.js, inlined so this file stands alone in tests).
  function rng(seed) {
    let a = seed >>> 0 || 1;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // What a caught floorboard gives, by colour (Director, Dec 2): a gem or a lantern of that colour, in turn.
  // amber = gold, teal = blue / teal butterfly, pink = pink heart / pink star, violet = purple.
  const REWARDS = [
    { gem: 'gold', lantern: 'starGold' }, { gem: 'blue', lantern: 'butterflyTeal' },
    { gem: 'pink', lantern: 'starPink' }, { gem: 'purple', lantern: 'starPurple' },
  ];
  const BONUS_EVERY = 10; // every 10 caught in a row also gives the rare star gem

  // Build the list of notes to play.
  //   map:  { notes: [[time, tier], ...], duration }   (tier 0 easy, 1 medium, 2 hard)
  //   opts: { level: 0 | 1 | 2, gentle: boolean, every: n, seed }
  //   gentle = Tutorial: easy notes only, and only every other one (about one note per 1.15 s on the main theme).
  //   every  = keep only every n-th note (Dec 2: Quick Play uses 4, "a quarter of the beats").
  //   sparseGapSec = if a song's Easy notes are on average farther apart than this, Easy uses the song's
  //   downbeats (bar lines) instead (music update, Dec 2: the new audio-derived versions can be sparse).
  function buildChart(map, opts) {
    opts = opts || {};
    const level = opts.gentle ? 0 : Math.max(0, Math.min(2, opts.level == null ? 0 : opts.level));
    let picked = map.notes.filter((n) => n[1] <= level).map((n) => n[0]);
    let source = 'notes';
    const sparse = opts.sparseGapSec || 2.0;
    if (level === 0 && map.downbeats && map.downbeats.length > picked.length && map.duration / Math.max(1, picked.length) > sparse) {
      picked = map.downbeats.slice();
      source = 'downbeats';
    }
    const every = opts.every || (opts.gentle ? 2 : 1);
    if (every > 1) picked = picked.filter((_, i) => i % every === 0);
    // Two notes closer than 0.12 s would feel like one press: keep the first.
    const times = [];
    for (const t of picked) if (!times.length || t - times[times.length - 1] >= 0.12) times.push(t);
    const r = rng(opts.seed || 7);
    const notes = [];
    for (let i = 0; i < times.length; i++) {
      let lane = Math.floor(r() * LANES);
      const p1 = notes[i - 1], p2 = notes[i - 2];
      // Never the same floorboard three times running.
      if (p1 && p2 && p1.lane === lane && p2.lane === lane) lane = (lane + 1 + Math.floor(r() * 3)) % LANES;
      // Quick notes (under 0.35 s apart) stay on a neighbouring floorboard, so a seated player is not stretched.
      if (p1 && times[i] - p1.t < 0.35 && Math.abs(lane - p1.lane) > 1) lane = p1.lane + (lane > p1.lane ? 1 : -1);
      notes.push({ t: times[i], lane, result: null });
    }
    return { notes, duration: map.duration, level, source };
  }

  // Floorboard order matches the board's corners (rhythm-pads.js): 0 left toes, 1 left heel, 2 right heel, 3 right toes.
  const CORNER_NAMES = ['left toes', 'left heel', 'right heel', 'right toes'];
  const ROUND_NAMES = ['fours', 'twos', 'ones'];

  // The tutorial's moves, round by round (Director, Dec 4). Each move is a list of floorboards to press in order.
  function tutorialPlan(cfg) {
    const counts = cfg.counts || [4, 2, 1];
    const rounds = counts.map((c, r) => {
      const moves = [0, 1, 2, 3].map((lane) => ({ lanes: Array(c).fill(lane) }));
      const pairs = (a, b) => { const l = []; for (let i = 0; i < c; i++) l.push(a, b); return l; };
      moves.push({ lanes: pairs(0, 3) });   // alternating toes: left, right
      moves.push({ lanes: pairs(1, 2) });   // alternating heels: left, right
      return { name: `Round ${r + 1}: ${ROUND_NAMES[r] || c}`, moves };
    });
    // Round 4: a short random mix of all four corners (never the same corner three times running).
    const r = rng(cfg.seed || 11), mix = [];
    for (let i = 0; i < (cfg.randomCount || 8); i++) {
      let lane = Math.floor(r() * LANES);
      if (i >= 2 && mix[i - 1] === lane && mix[i - 2] === lane) lane = (lane + 1) % LANES;
      mix.push(lane);
    }
    rounds.push({ name: `Round ${rounds.length + 1}: mix`, moves: [{ lanes: mix }] });
    return rounds;
  }

  // The tutorial chart: the plan placed on the song's beats (the Easy notes, which are on the beat).
  // If the pattern runs past the end of the song, the beats carry on into the next repeat of the song
  // (main theme note: "add duration_sec per repeat"). A move never straddles the quiet gap at the end of a repeat.
  //   cfg: config.js rhythmTutorial. Returns a chart like buildChart's, plus tutorial: true and repeats.
  function buildTutorialChart(map, cfg) {
    cfg = cfg || {};
    const one = map.notes.filter((n) => n[1] === 0).map((n) => n[0]);
    const spb = 60 / (map.bpm || 104);
    const beats = [];
    for (let k = 0; k < 6; k++) for (const b of one) beats.push(b + k * map.duration);
    const step = Math.max(1, cfg.stepBeats || 2), change = Math.max(step, cfg.changeBeats || 2);
    const rest = Math.max(2, cfg.restBeats || 2), roundRest = Math.max(4, cfg.roundRestBeats || 4);
    // True if beats[i..j] has no gap longer than 1.5 beats (the silence at the end of a repeat).
    const steady = (i, j) => { for (let q = i; q < j && q + 1 < beats.length; q++) if (beats[q + 1] - beats[q] > spb * 1.5) return q + 1; return -1; };
    const notes = [];
    let bi = cfg.leadBeats == null ? 4 : cfg.leadBeats;
    tutorialPlan(cfg).forEach((round, ri, all) => {
      round.moves.forEach((move, mi) => {
        // Beats this move needs; start after any gap inside it.
        let need = 0;
        move.lanes.forEach((lane, k) => { if (k) need += lane !== move.lanes[k - 1] ? change : step; });
        for (let g = steady(bi, bi + need); g >= 0; g = steady(bi, bi + need)) bi = g;
        move.lanes.forEach((lane, k) => {
          if (k) bi += lane !== move.lanes[k - 1] ? change : step;
          notes.push({ t: beats[bi], lane, result: null, cue: CORNER_NAMES[lane], round: ri, move: mi, roundName: round.name, firstOfRound: mi === 0 && k === 0 });
        });
        const lastMove = mi === round.moves.length - 1;
        bi += step + (lastMove && ri < all.length - 1 ? roundRest : rest);
      });
    });
    const last = notes[notes.length - 1].t;
    return { notes, duration: last + 3, level: 0, source: 'tutorial', tutorial: true, spb,
      repeats: Math.ceil((last + 3) / map.duration) };
  }

  // One play of a chart. Times are song seconds (the music's own clock).
  class RhythmSession {
    constructor(chart, opts) {
      this.o = Object.assign({}, DEFAULTS, opts || {});
      this.chart = chart;
      this.notes = chart.notes;
      this.next = 0;               // first note not yet passed
      this.counts = { perfect: 0, good: 0, missed: 0 };
      this.streak = 0;
      this.best = 0;
      this.events = [];            // this frame: { type: 'perfect'|'good'|'miss'|'tap', lane, reward?, bonus? }
      this.rewards = [];           // everything caught: { type: 'gem'|'lantern', id, bonus? }
      this.done = false;
    }

    get total() { return this.notes.length; }
    get lit() { return this.counts.perfect + this.counts.good; }

    // Advance to song time t: notes that slipped past the window are quietly marked missed.
    update(t) {
      this.events.length = 0;
      while (this.next < this.notes.length) {
        const n = this.notes[this.next];
        if (n.result) { this.next++; continue; }
        // forgiving (the tutorial): a miss does not even break the run of catches.
        if (t - n.t > this.o.goodSec) { n.result = 'miss'; this.counts.missed++; if (!this.o.forgiving) this.streak = 0; this.events.push({ type: 'miss', lane: n.lane }); this.next++; }
        else break;
      }
      if (t >= this.chart.duration) this.done = true;
    }

    // A press on floorboard `lane` at song time t. Returns 'perfect', 'good', or null (nothing near: no penalty).
    press(lane, t) {
      let best = null, bestGap = Infinity;
      for (let i = this.next; i < this.notes.length; i++) {
        const n = this.notes[i];
        if (n.t - t > this.o.goodSec) break;
        if (n.result || n.lane !== lane) continue;
        const gap = Math.abs(n.t - t);
        if (gap <= this.o.goodSec && gap < bestGap) { best = n; bestGap = gap; }
      }
      if (!best) { this.events.push({ type: 'tap', lane }); return null; }
      best.result = bestGap <= this.o.perfectSec ? 'perfect' : 'good';
      this.counts[best.result]++;
      this.streak++; this.best = Math.max(this.best, this.streak);
      // Reward: a gem, then a lantern, then a gem... in the floorboard's colour.
      const r = REWARDS[lane];
      const reward = this.lit % 2 === 1 ? { type: 'gem', id: r.gem } : { type: 'lantern', id: r.lantern };
      this.rewards.push(reward);
      // Normally a star for every 10 in a row. First Quick Play (Director, Dec 3): opts.starEvery caught, no streak needed.
      const starNow = this.o.starEvery ? this.lit % this.o.starEvery === 0 : this.streak % BONUS_EVERY === 0;
      const bonus = starNow ? { type: 'gem', id: 'star', bonus: true } : null;
      if (bonus) this.rewards.push(bonus);
      this.events.push({ type: best.result, lane, reward, bonus });
      return best.result;
    }
  }

  ST.Rhythm = { LANES, buildChart, buildTutorialChart, tutorialPlan, CORNER_NAMES, RhythmSession, COLOURS: ['amber', 'teal', 'pink', 'violet'], REWARDS, BONUS_EVERY };
})(window.SpiritTown = window.SpiritTown || {});
