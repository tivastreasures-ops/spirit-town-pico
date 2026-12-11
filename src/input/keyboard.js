/*
 * Keyboard adapter.
 * W/Up faster, S/Down slower, A/Left and D/Right move one lane per press, Space grab.
 * Knows nothing about the game; only fills the {speed, lane, grab} contract.
 */
(function (ST) {
  'use strict';

  const CLAIMED = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

  class KeyboardAdapter {
    constructor(target) {
      this.name = 'keyboard';
      this.lane = 1;
      this.held = new Set();
      this.grabLatch = false; // keeps a quick tap that starts and ends between frames
      this.lastActivity = -Infinity;

      const t = target || window;
      t.addEventListener('keydown', (e) => this._down(e));
      t.addEventListener('keyup', (e) => { this.held.delete(e.code); });
      t.addEventListener('blur', () => this.held.clear());
    }

    _down(e) {
      if (!CLAIMED.has(e.code)) return;
      e.preventDefault(); // stop page scroll on Space/arrows, and stop Space clicking a focused button
      this.lastActivity = performance.now();
      if (e.repeat) return;
      this.held.add(e.code);
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.lane = Math.max(0, this.lane - 1);
      if (e.code === 'KeyD' || e.code === 'ArrowRight') this.lane = Math.min(ST.LANE_COUNT - 1, this.lane + 1);
      if (e.code === 'Space') this.grabLatch = true;
    }

    setLane(n) { this.lane = n; }

    poll() {
      const up = this.held.has('KeyW') || this.held.has('ArrowUp');
      const down = this.held.has('KeyS') || this.held.has('ArrowDown');
      const grab = this.held.has('Space') || this.grabLatch;
      this.grabLatch = false;
      return {
        speed: (up ? 1 : 0) - (down ? 1 : 0),
        lane: this.lane,
        grab,
        active: performance.now() - this.lastActivity < 1500,
      };
    }
  }

  ST.KeyboardAdapter = KeyboardAdapter;
})(window.SpiritTown = window.SpiritTown || {});
