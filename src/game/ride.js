/*
 * Ride logic. No drawing, no storage and no device access here:
 * it only receives the {speed, lane, grab} object from the InputManager.
 *
 * World units: z = distance ahead of the cart (0 = at the cart, larger = farther away).
 * No fail states: missing a pickup, grabbing at nothing, or missing a tunnel never punishes.
 *
 * Build 02 part 1: an optional tunnel arch arrives in one lane. In that lane -> 'cave' route,
 * any other lane -> 'alt' (moonlit waterfall/cliff) route. Both are equal; nothing is lost.
 * Build 02 part 2: three pickup types (lantern, key, gem). Same grab rule for all.
 * Every cave and every waterfall route offers one guaranteed key, so neither choice misses out.
 */
(function (ST) {
  'use strict';

  const BASE_SPEED = 8;      // world units per second at cruise
  const SPEED_RANGE = 0.75;  // input.speed of +/-1 changes speed by +/-75%
  const SPAWN_Z = 70;        // where new pickups and tunnel arches appear
  const GONE_Z = -4;         // a pickup is removed once it passes behind the cart
  const ARCH_PASS_SEC = 0.6; // how long the arch stays on screen as the cart passes it
  const TEXT = { lantern: '+1 Lantern!', key: '+1 Key!', gem: '+1 Gem!' };
  const BURST = { lantern: '#ffe9a0', key: '#fff2b0', blue: '#9fd0ff', gold: '#ffe08a', pink: '#ffb3e1', purple: '#d9b8ff', star: '#e6f0ff' };

  const DEFAULT_CONFIG = {
    tunnelEnabled: true, tunnelCount: null, firstTunnelSec: 10, tunnelGapSec: [15, 25],
    tunnelLane: 'random', routeSec: 12, fadeSec: 0.6, grabWindow: { near: -1, far: 7 }, seed: 1,
    pickups: {
      weights: { lantern: 0.7, gem: 0.25, key: 0.05 }, gemColors: ['blue', 'gold', 'pink', 'purple', 'star'],
      lanternKinds: ['lit'],
      routeKey: true, routeKeyAt: 0.1, minLaneGap: 10, spawnEverySec: [1.4, 2.2],
    },
  };

  function emptyCounts() {
    return { lantern: 0, key: 0, gem: { blue: 0, gold: 0, pink: 0, purple: 0, star: 0 } };
  }

  class Ride {
    constructor(config) {
      this.cfg = config || ST.CONFIG || DEFAULT_CONFIG;
      this.pcfg = this.cfg.pickups || DEFAULT_CONFIG.pickups;
      this.reset();
    }

    reset() {
      const cfg = this.cfg;
      const make = ST.makeRng || (() => Math.random);
      this.rng = make(cfg.seed);                       // tunnels
      this.pickRng = make((cfg.seed * 7919 + 13) >>> 0); // pickups (separate, so pickups never shift tunnel timing)
      this.distance = 0;       // total distance travelled (scrolls the track)
      this.speedNorm = 0;      // smoothed speed input, -1..1
      this.laneVis = 1;        // smoothed lane position used for drawing
      this.lane = 1;
      this.collected = 0;      // total collected this ride (all types)
      this.counts = emptyCounts(); // this ride, by type (gems by colour)
      this.pickups = [];       // [{ type, color, lane, z, routeKey }]
      this.respawnIn = 1.0;
      this.lastSpawnLane = -1;
      this.prevGrab = false;
      this.autoGrab = false;   // Build 03: on only while a Balance Board player is on the board (set by main.js)
      this.effects = [];       // particles and floating text for the renderer
      // One-frame events: 'collect', 'collect:lantern' | 'collect:key' | 'collect:gem', 'collect:gem:<color>',
      // 'whiff', 'route:cave', 'route:alt', 'route:open', 'spawn:routeKey'
      this.events = [];

      // Tunnel and route state
      this.arch = null;                                   // { lane, z } while an arch approaches
      this.untilArch = cfg.firstTunnelSec * BASE_SPEED;   // distance until the next arch reaches the cart
      this.route = 'open';                                // 'open' | 'cave' | 'alt'
      this.routeLeft = 0;
      this.routeLen = 1;
      this.routeKeyPending = false;
      this.archPass = null;                               // { lane, route, age } for ARCH_PASS_SEC after an arch arrives
      this.caveBlend = 0;                                 // 0..1, eased in real time
      this.altBlend = 0;
      this.tunnelsDone = 0;
      this.reviewFrozen = false;
      this.time = 0;           // seconds of riding (active only)
      this.boost = null;       // first-ride extras, see setBoost()
      this.choice = { route: null, lantern: null }; // station picker, see setChoice()
      // Side view (Director, Dec 3 11:29 pm: shown when the cart takes the waterfall route instead of a tunnel).
      // main.js sets sideAllowed once the side-view pictures have loaded; without them the ride stays forward.
      // While the side view shows there are no lanes to see, so any pickup reaching the cart is collected.
      this.sideAllowed = false;
      this.sideView = false;
      this.sideBlend = 0;
    }

    // True while the waterfall route's side view should show (config.js sideView: from / to = part of the route).
    _wantSide() {
      const sv = this.cfg.sideView;
      if (!this.sideAllowed || !sv || !sv.enabled || this.route !== 'alt') return false;
      const p = this.routeProgress;
      return p >= sv.from && p < sv.to;
    }

    // Side view: the nearest pickup within reach in front of the cart, whatever its lane, is collected.
    _sideCollect() {
      let target = null;
      for (const p of this.pickups) if (p.z >= this.cfg.grabWindow.near && p.z <= 1.5 && (!target || p.z < target.z)) target = p;
      if (target) this._collect(target);
    }

    // Station picker (Director, Dec 3 evening). Call after reset(); reset() clears it.
    // route: 'cave' | 'alt' | null. With a route chosen, every arch appears in the cart's lane (cave) or another
    // lane (waterfall), and the cart takes that route whichever lane it is in when the arch arrives.
    // lantern: 'amber' | 'teal' | 'pink' | 'violet' | null. A colour makes its lantern pictures the common ones
    // (CONFIG.lanternColors, CONFIG.chosenLanternShare); null keeps every kind evenly.
    setChoice(choice) {
      const c = choice || {};
      this.choice = { route: c.route === 'cave' || c.route === 'alt' ? c.route : null, lantern: c.lantern || null };
    }

    // Which lantern picture a new lantern uses.
    _pickLanternKind() {
      const kinds = this.pcfg.lanternKinds || ['lit'];
      const own = this.choice.lantern && this.cfg.lanternColors && this.cfg.lanternColors[this.choice.lantern];
      if (own && own.length) {
        const share = this.cfg.chosenLanternShare != null ? this.cfg.chosenLanternShare : 0.7;
        const others = kinds.filter((k) => own.indexOf(k) < 0);
        const list = !others.length || this.pickRng() < share ? own : others;
        return list[Math.floor(this.pickRng() * list.length)];
      }
      return kinds[Math.floor(this.pickRng() * kinds.length)];
    }

    // First cart ride only (Director, Dec 3): extra keys at set times and a different spawn mix.
    // boost: { keysAt: [seconds...], weights: { lantern, gem, key } }. Call after reset(); reset() clears it.
    setBoost(boost) {
      if (!boost) { this.boost = null; return; }
      const w = boost.weights || this.pcfg.weights;
      const sum = (w.lantern || 0) + (w.gem || 0) + (w.key || 0) || 1;
      this.boost = {
        keysAt: (boost.keysAt || []).slice().sort((a, b) => a - b),
        weights: { lantern: (w.lantern || 0) / sum, gem: (w.gem || 0) / sum, key: (w.key || 0) / sum },
      };
    }

    // Build 01 compatibility: the nearest pickup still ahead of the cart.
    // Setting it replaces all pickups with one lantern at that spot (or none for null).
    get collectible() {
      let best = null;
      for (const p of this.pickups) if (p.z >= GONE_Z && (!best || p.z < best.z)) best = p;
      return best;
    }
    set collectible(v) {
      this.pickups = v ? [{ type: 'lantern', color: null, kind: 'lit', lane: v.lane, z: v.z, routeKey: false }] : [];
    }

    get currentSpeed() { return BASE_SPEED * (1 + SPEED_RANGE * this.speedNorm); }

    // 0 at the start of a cave/alternate route, 1 at its end.
    get routeProgress() {
      return this.route === 'open' ? 0 : ST.clamp(1 - this.routeLeft / this.routeLen, 0, 1);
    }

    // True when this pickup is close enough to the cart to be grabbed.
    inWindow(p) {
      const w = this.cfg.grabWindow;
      return !!p && p.z >= w.near && p.z <= w.far;
    }

    // Build 01 compatibility: is the nearest pickup in the grab window?
    inGrabWindow() { return this.inWindow(this.collectible); }

    // `active` is false behind menus, so no tunnels appear on the title screen.
    update(dt, input, active = true) {
      this.events.length = 0;
      this.lane = input.lane;

      // Ease toward the requested speed and lane so motion stays soft.
      this.speedNorm += (input.speed - this.speedNorm) * Math.min(1, dt * 4);
      this.laneVis += (this.lane - this.laneVis) * Math.min(1, dt * 10);

      const step = this.currentSpeed * dt;
      this.distance += step;

      if (this.archPass) {
        this.archPass.age += dt;
        if (this.archPass.age >= ARCH_PASS_SEC) this.archPass = null;
      }
      if (active) this.time += dt;
      this._updateTunnel(step, active);
      const wasSide = this.sideView;
      this.sideView = this._wantSide();
      if (this.sideView !== wasSide) this.events.push(this.sideView ? 'side:on' : 'side:off');
      this._updateBlends(dt);
      this._updatePickups(dt, step);
      this._handleGrab(input);
      this._updateEffects(dt);
      this.prevGrab = input.grab;
    }

    _tunnelsAllowed(active) {
      const cfg = this.cfg;
      if (!active || !cfg.tunnelEnabled) return false;
      return cfg.tunnelCount == null || this.tunnelsDone < cfg.tunnelCount;
    }

    _pickArchLane() {
      if (this.choice.route === 'cave') return this.lane;                                  // straight ahead
      if (this.choice.route === 'alt') return (this.lane + 1 + Math.floor(this.rng() * 2)) % ST.LANE_COUNT; // beside
      const fixed = this.cfg.tunnelLane;
      return (fixed === 0 || fixed === 1 || fixed === 2) ? fixed : Math.floor(this.rng() * ST.LANE_COUNT);
    }

    _updateTunnel(step, active) {
      if (this.reviewFrozen) return; // review screenshots hold the scene still
      // 1. An arch on its way: move it, and choose the route when it reaches the cart.
      if (this.arch) {
        this.arch.z -= step;
        if (this.arch.z <= 0) {
          this.route = this.choice.route || (this.arch.lane === this.lane ? 'cave' : 'alt');
          this.routeLen = this.cfg.routeSec * BASE_SPEED;
          this.routeLeft = this.routeLen;
          this.routeKeyPending = !!this.pcfg.routeKey;
          // Keep the arch on screen briefly as the cart passes it (drawing only; gameplay already moved on).
          this.archPass = { lane: this.arch.lane, route: this.route, age: 0 };
          this.arch = null;
          this.events.push('route:' + this.route);
        }
        return;
      }
      // 2. On a cave/alternate route: count down, then return to the open track.
      if (this.route !== 'open') {
        this.routeLeft -= step;
        if (this.routeLeft <= 0) {
          this.route = 'open';
          this.routeKeyPending = false;
          this.tunnelsDone += 1;
          const gap = this.cfg.tunnelGapSec;
          this.untilArch = (gap[0] + this.rng() * (gap[1] - gap[0])) * BASE_SPEED;
          this.events.push('route:open');
        }
        return;
      }
      // 3. Open track: count down to the next arch and spawn it so it arrives on schedule.
      if (!this._tunnelsAllowed(active)) return;
      this.untilArch -= step;
      if (this.untilArch <= SPAWN_Z) {
        this.arch = { lane: this._pickArchLane(), z: Math.max(0.01, this.untilArch) };
      }
    }

    // Fades run in real time so they always take at least fadeSec, even at top speed.
    _updateBlends(dt) {
      const rate = dt / this.cfg.fadeSec;
      const toward = (v, target) => (v < target ? Math.min(target, v + rate) : Math.max(target, v - rate));
      this.caveBlend = toward(this.caveBlend, this.route === 'cave' ? 1 : 0);
      this.altBlend = toward(this.altBlend, this.route === 'alt' ? 1 : 0);
      this.sideBlend = toward(this.sideBlend, this.sideView ? 1 : 0);
    }

    _updatePickups(dt, step) {
      if (this.reviewFrozen) return;
      // Move, and quietly drop pickups that passed the cart (no penalty).
      for (const p of this.pickups) p.z -= step;
      this.pickups = this.pickups.filter((p) => p.z >= GONE_Z);

      // Guaranteed key on each cave and waterfall route.
      if (this.routeKeyPending && this.route !== 'open' && this.routeProgress >= this.pcfg.routeKeyAt) {
        if (this._spawn('key', true)) { this.routeKeyPending = false; this.events.push('spawn:routeKey'); }
      }
      // First ride: the extra guaranteed keys, each at its time (retried next frame if every lane is busy).
      const b = this.boost;
      if (b && b.keysAt.length && this.time >= b.keysAt[0]) {
        if (this._spawn('key', false)) { b.keysAt.shift(); this.events.push('spawn:boostKey'); }
      }

      // Regular spawns.
      this.respawnIn -= dt;
      if (this.respawnIn <= 0) {
        if (this._spawn(this._pickType(), false)) {
          const s = this.pcfg.spawnEverySec;
          this.respawnIn = s[0] + this.pickRng() * (s[1] - s[0]);
        }
        // If every lane is blocked, try again next frame.
      }
    }

    _pickType() {
      const w = (this.boost && this.boost.weights) || this.pcfg.weights, r = this.pickRng();
      if (r < w.lantern) return 'lantern';
      if (r < w.lantern + w.gem) return 'gem';
      return 'key';
    }

    // Lanes where a new pickup at SPAWN_Z keeps the minimum gap to every pickup already in that lane.
    _freeLanes() {
      const gap = this.pcfg.minLaneGap, out = [];
      for (let lane = 0; lane < ST.LANE_COUNT; lane++) {
        if (!this.pickups.some((p) => p.lane === lane && SPAWN_Z - p.z < gap)) out.push(lane);
      }
      return out;
    }

    _spawn(type, routeKey) {
      let lanes = this._freeLanes();
      if (!lanes.length) return false;
      const notLast = lanes.filter((l) => l !== this.lastSpawnLane); // avoid the same lane twice in a row
      if (notLast.length) lanes = notLast;
      const lane = lanes[Math.floor(this.pickRng() * lanes.length)];
      const colors = this.pcfg.gemColors;
      const color = type === 'gem' ? colors[Math.floor(this.pickRng() * colors.length)] : null;
      // Lanterns get a kind (which picture to draw). Every kind counts as one lantern.
      const kind = type === 'lantern' ? this._pickLanternKind() : null;
      this.lastSpawnLane = lane;
      this.pickups.push({ type, color, kind, lane, z: SPAWN_Z, routeKey: !!routeKey });
      return true;
    }

    // A grab counts once, on the frame the grab flag turns on.
    // Build 03: while `autoGrab` is on (set by main.js only while a Balance Board player is on the board),
    // a pickup in the cart's lane is also collected by itself once it comes within board.autoGrabZ.
    // No "whiff" hint for automatic grabs. Keyboard and touch rides never set autoGrab.
    _handleGrab(input) {
      if (this.sideView) { this._sideCollect(); return; } // side view: no lanes to aim at
      const pressed = input.grab && !this.prevGrab;
      if (!pressed) { if (this.autoGrab) this._autoCollect(); return; }
      const target = this._nearestInLane(Infinity);
      if (target) this._collect(target);
      else {
        // Gentle hint, never a penalty.
        this.events.push('whiff');
        const nearOther = this.pickups.some((p) => this.inWindow(p));
        const text = nearOther ? 'Try the other lane' : 'Nothing here yet';
        this.effects.push({ type: 'text', text, lane: this.lane, age: 0, life: 0.8, soft: true });
      }
    }

    _autoCollect() {
      const b = this.cfg.board;
      const at = b && b.autoGrabZ != null ? b.autoGrabZ : 1.5;
      const target = this._nearestInLane(at);
      if (target) this._collect(target);
    }

    // The nearest grabbable pickup in the cart's lane, no farther than maxZ.
    _nearestInLane(maxZ) {
      let target = null;
      for (const p of this.pickups) {
        if (p.lane === this.lane && this.inWindow(p) && p.z <= maxZ && (!target || p.z < target.z)) target = p;
      }
      return target;
    }

    // Count one pickup, remove it, and show the sparkle and "+1" text.
    _collect(target) {
      this.collected += 1;
      if (target.type === 'gem') this.counts.gem[target.color] = (this.counts.gem[target.color] || 0) + 1;
      else this.counts[target.type] += 1;
      this.pickups = this.pickups.filter((p) => p !== target);
      this.events.push('collect', 'collect:' + target.type);
      if (target.type === 'gem') this.events.push('collect:gem:' + target.color);
      this._burst(target.lane, BURST[target.color || target.type]);
      this.effects.push({ type: 'text', text: TEXT[target.type], lane: target.lane, age: 0, life: 1.2 });
    }

    _burst(lane, color) {
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2; // visual only, so it does not use the seeded rng
        const sp = 0.4 + Math.random() * 1.1;
        this.effects.push({ type: 'spark', lane, color, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.5, age: 0, life: 0.7 + Math.random() * 0.5 });
      }
    }

    _updateEffects(dt) {
      for (const e of this.effects) e.age += dt;
      this.effects = this.effects.filter((e) => e.age < e.life);
    }

    // Review screenshots only (?review=...). Puts the ride straight into one moment.
    forceReviewState(name) {
      this.collectible = { lane: 1, z: 6 }; // a lantern near the cart in the middle lane
      if (name === 'pickups') {
        // Near the cart: one of each type. Farther back: every gem colour and a few lantern kinds.
        const P = (type, color, kind, lane, z) => ({ type, color, kind, lane, z, routeKey: false });
        this.pickups = [
          P('lantern', null, 'spirit', 0, 5), P('key', null, null, 1, 5), P('gem', 'star', null, 2, 5),
          P('gem', 'pink', null, 0, 16), P('lantern', null, 'moonBlue', 1, 16), P('gem', 'blue', null, 2, 16),
          P('lantern', null, 'butterflyTeal', 0, 28), P('gem', 'gold', null, 1, 28), P('lantern', null, 'starPink', 2, 28),
          P('gem', 'purple', null, 0, 40), P('lantern', null, 'purpleCrystal', 1, 40), P('lantern', null, 'starGold', 2, 40),
        ];
      } else if (name === 'arch') {
        this.arch = { lane: 0, z: 22 };
        this.route = 'open';
      } else if (name === 'cave' || name === 'exit') {
        this.arch = null;
        this.route = 'cave';
        this.routeLen = this.cfg.routeSec * BASE_SPEED;
        this.routeLeft = this.routeLen * (name === 'exit' ? 0.12 : 0.6);
        this.caveBlend = 1;
      } else if (name === 'alt' || name === 'side') {
        this.arch = null;
        this.route = 'alt';
        this.routeLen = this.cfg.routeSec * BASE_SPEED;
        this.routeLeft = this.routeLen * (name === 'side' ? 0.5 : 0.6);
        this.altBlend = 1;
        if (name === 'side') {
          // A key and a gem floating ahead of the cart on the side-view rail.
          this.sideBlend = 1;
          this.pickups = [{ type: 'key', color: null, kind: null, lane: 1, z: 6, routeKey: true },
            { type: 'gem', color: 'pink', kind: null, lane: 0, z: 12, routeKey: false }];
        }
      }
      this.untilArch = 1e9;        // no new arch while the screenshot is taken
      this.reviewFrozen = true;    // hold arch, route and pickups still (scenery keeps scrolling)
    }
  }

  ST.Ride = Ride;
  ST.emptyCounts = emptyCounts;
  ST.RIDE_TUNING = { BASE_SPEED, SPEED_RANGE, SPAWN_Z, GONE_Z, ARCH_PASS_SEC };
})(window.SpiritTown = window.SpiritTown || {});
