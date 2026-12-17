/*
 * PICO controller adapter (PICO Space Program port, Dec 2026).
 *
 * Fills the same {speed, lane, grab} contract as the keyboard and touch adapters, so the cart ride needs
 * no changes. The three original input files (input-interface.js, keyboard.js, touch.js) are untouched.
 *
 * Where the buttons come from (whichever is present; both feed the same state):
 *   1. The browser Gamepad API (navigator.getGamepads): PICO browser, desktop Chrome with a game pad.
 *   2. The Android app wrapper (android/): it forwards the controllers' Android key and stick events
 *      straight into this file through window.SpiritTownPico.nativeKey(name, down) and nativeStick(x, y),
 *      because an Android WebView does not always show headset controllers to the Gamepad API.
 *   In the Android app the controller's laser pointer and trigger also work as a finger on the screen,
 *   so every menu button, the touch buttons and the Rhythm Ride floorboards can be pointed at and clicked.
 *
 * Button names used here: A B X Y (face buttons), LT RT (triggers), LG RG (grips), MENU, BACK,
 * DU DD DL DR (d-pad), plus one thumbstick (x: + right, y: + down, -1..1).
 *
 *   Cart ride   stick left / right = change lane (one lane per push), stick up / down = faster / slower,
 *               trigger, A or X = grab, MENU or BACK = back to the menu.
 *   Rhythm Ride X Y A B = floorboards 1 2 3 4 (left to right); d-pad left down up right does the same,
 *               like the arrow keys. Pointing and pulling the trigger at a floorboard also works.
 *               MENU or BACK = stop the song.
 *   Menus       stick or d-pad moves the highlight, A presses it, B / MENU / BACK = back (Esc).
 *               (The trigger stays the laser pointer's click, so one pull never presses two things.)
 *               On a song or style list, left / right changes the choice.
 */
(function (ST) {
  'use strict';

  // ---- Shared state the Android wrapper writes into (exists before the game starts) ----
  const native = { held: new Set(), x: 0, y: 0, last: -Infinity };
  const bridge = window.SpiritTownPico = window.SpiritTownPico || {};
  bridge.nativeKey = function (name, down) {
    if (down) native.held.add(name); else native.held.delete(name);
    native.last = performance.now();
  };
  bridge.nativeStick = function (x, y) {
    native.x = +x || 0; native.y = +y || 0;
    if (Math.abs(native.x) > 0.2 || Math.abs(native.y) > 0.2) native.last = performance.now();
  };
  bridge.isAndroidApp = !!bridge.isAndroidApp;

  // Gamepad API "standard" layout -> names.
  const STANDARD = ['A', 'B', 'X', 'Y', 'LG', 'RG', 'LT', 'RT', 'MENU', 'MENU', 'LS', 'RS', 'DU', 'DD', 'DL', 'DR'];
  const DEAD = 0.25;         // stick dead zone
  const LANE_ON = 0.6;       // stick push that changes lane
  const LANE_OFF = 0.3;      // stick must come back under this before the next lane change
  const RHYTHM = { X: 0, Y: 1, A: 2, B: 3, DL: 0, DD: 1, DU: 2, DR: 3 };
  const GRAB = ['RT', 'LT', 'A', 'X'];
  const BACK = ['MENU', 'BACK'];

  function readGamepads(held) {
    let x = 0, y = 0;
    const list = (navigator.getGamepads && navigator.getGamepads()) || [];
    for (const gp of list) {
      if (!gp || !gp.connected) continue;
      const names = gp.mapping === 'standard' ? STANDARD : ['A', 'B', 'X', 'Y'];
      gp.buttons.forEach((b, i) => { if (names[i] && (b.pressed || b.value > 0.5)) held.add(names[i]); });
      // Left stick (axes 0,1) and right stick (axes 2,3): the stronger push wins.
      for (let i = 0; i + 1 < gp.axes.length && i < 4; i += 2) {
        const ax = gp.axes[i] || 0, ay = gp.axes[i + 1] || 0;
        if (Math.hypot(ax, ay) > Math.hypot(x, y)) { x = ax; y = ay; }
      }
    }
    return { x, y };
  }

  class PicoController {
    // opts.mode: () => the game's current screen ('ride', 'rhythmPlay', 'menu', ...)
    constructor(opts) {
      opts = opts || {};
      this.name = 'controller';
      this.mode = opts.mode || (() => 'ride');
      this.lane = 1;
      this.prev = new Set();
      this.held = new Set();
      this.x = 0; this.y = 0;
      this.laneArmed = true;
      this.navArmed = true;
      this.grabLatch = false;
      this.lastActivity = -Infinity;
      this.pads = null;
      this.focus = null;
      this.lastTick = -1;
    }

    attachPads(pads) { this.pads = pads; }
    recentlyUsed() { return performance.now() - this.lastActivity < 15000; }
    setLane(n) { this.lane = n; }

    // Read every source once per frame.
    _tick() {
      const now = performance.now();
      if (now === this.lastTick) return;
      this.lastTick = now;
      this.prev = this.held;
      const held = new Set(native.held);
      const g = readGamepads(held);
      let x = g.x, y = g.y;
      if (Math.hypot(native.x, native.y) > Math.hypot(x, y)) { x = native.x; y = native.y; }
      this.held = held;
      this.x = x; this.y = y;
      if (held.size || Math.hypot(x, y) > DEAD) this.lastActivity = now;
      if (native.last > this.lastActivity) this.lastActivity = native.last;
    }

    _pressed(name) { return this.held.has(name) && !this.prev.has(name); }
    _released(name) { return !this.held.has(name) && this.prev.has(name); }
    _any(names, fn) { return names.some((n) => fn.call(this, n)); }

    poll() {
      this._tick();
      const mode = this.mode();
      if (mode === 'ride') return this._ride();
      if (mode === 'rhythmPlay') this._rhythm();
      else this._menus(mode);
      // Outside the cart ride: report a neutral state so nothing moves behind the menus.
      return { speed: 0, lane: this.lane, grab: false, active: this.recentlyUsed() };
    }

    _ride() {
      if (this._any(BACK, this._pressed)) { this._escape(); }
      // Lane: one change per push of the stick, or per d-pad press.
      const ax = Math.abs(this.x);
      if (this.laneArmed && ax >= LANE_ON && ax > Math.abs(this.y)) {
        this.lane = Math.max(0, Math.min(ST.LANE_COUNT - 1, this.lane + (this.x > 0 ? 1 : -1)));
        this.laneArmed = false;
      } else if (ax < LANE_OFF) this.laneArmed = true;
      if (this._pressed('DL')) this.lane = Math.max(0, this.lane - 1);
      if (this._pressed('DR')) this.lane = Math.min(ST.LANE_COUNT - 1, this.lane + 1);
      // Speed: stick forward = faster, back = slower (analogue), d-pad up / down = full.
      let speed = Math.abs(this.y) > DEAD ? -this.y : 0;
      if (this.held.has('DU')) speed = 1;
      if (this.held.has('DD')) speed = -1;
      if (this._any(GRAB, this._pressed)) this.grabLatch = true;
      const grab = this._any(GRAB, (n) => this.held.has(n)) || this.grabLatch;
      this.grabLatch = false;
      return { speed: Math.max(-1, Math.min(1, speed)), lane: this.lane, grab, active: this.recentlyUsed() };
    }

    _rhythm() {
      if (this._any(BACK, this._pressed)) { this._escape(); return; }
      const pads = this.pads;
      if (!pads || !pads.active) return;
      for (const [name, lane] of Object.entries(RHYTHM)) {
        if (this._pressed(name)) { pads._tap(lane, 'controller'); pads.held[lane] = true; }
        else if (this._released(name)) pads.held[lane] = false;
      }
    }

    // ---- Menus: move a highlight between the visible buttons, A presses it ----
    _menus(mode) {
      if (this._any(['B', 'MENU', 'BACK'], this._pressed)) { this._escape(); return; }
      let dx = 0, dy = 0;
      if (this.navArmed && Math.hypot(this.x, this.y) >= LANE_ON) {
        if (Math.abs(this.x) > Math.abs(this.y)) dx = Math.sign(this.x); else dy = Math.sign(this.y);
        this.navArmed = false;
      } else if (Math.hypot(this.x, this.y) < LANE_OFF) this.navArmed = true;
      if (this._pressed('DL')) dx = -1;
      if (this._pressed('DR')) dx = 1;
      if (this._pressed('DU')) dy = -1;
      if (this._pressed('DD')) dy = 1;
      const items = this._visibleItems();
      if (this.focus && !items.includes(this.focus)) this._setFocus(null);
      if (dx || dy) {
        if (!this.focus) this._setFocus(items[0] || null);
        else if (this.focus.tagName === 'SELECT' && dx) this._stepSelect(this.focus, dx);
        else this._setFocus(this._nearest(this.focus, items, dx, dy) || this.focus);
      }
      if (this._pressed('A')) { // triggers are left to the laser pointer here, so one pull never clicks twice
        if (this.focus) {
          if (this.focus.tagName === 'SELECT') this._stepSelect(this.focus, 1);
          else this.focus.click();
        } else if (mode === 'title') {
          const start = document.getElementById('btn-start');
          if (start) start.click();
        } else if (items[0]) this._setFocus(items[0]);
      }
    }

    _visibleItems() {
      const out = [];
      document.querySelectorAll('button, select').forEach((el) => {
        if (el.disabled || el.closest('.hidden') || el.closest('#touch')) return;
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight) return;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.display === 'none' || (cs.opacity !== '' && +cs.opacity === 0)) return;
        out.push(el);
      });
      return out;
    }

    // The closest item in the pushed direction.
    _nearest(from, items, dx, dy) {
      const a = from.getBoundingClientRect();
      const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
      let best = null, bestScore = Infinity;
      for (const el of items) {
        if (el === from) continue;
        const b = el.getBoundingClientRect();
        const vx = b.left + b.width / 2 - ax, vy = b.top + b.height / 2 - ay;
        const along = vx * dx + vy * dy;
        if (along <= 4) continue;
        const across = Math.abs(dx ? vy : vx);
        const score = along + across * 2;
        if (score < bestScore) { bestScore = score; best = el; }
      }
      return best;
    }

    _stepSelect(sel, step) {
      const opts = [...sel.options].filter((o) => !o.hidden && !o.disabled);
      if (!opts.length) return;
      let i = opts.indexOf(sel.selectedOptions[0]);
      i = (i + step + opts.length) % opts.length;
      sel.value = opts[i].value;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }

    _setFocus(el) {
      if (this.focus) this.focus.classList.remove('pico-focus');
      this.focus = el;
      if (el) {
        el.classList.add('pico-focus');
        try { el.focus({ preventScroll: true }); } catch (_) { /* not critical */ }
      }
    }

    _escape() {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
    }
  }

  ST.PicoController = PicoController;
})(window.SpiritTown = window.SpiritTown || {});
