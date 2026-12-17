/*
 * Touch adapter. Reads the on-screen buttons inside #touch (data-action attributes).
 * Uses Pointer Events, so it also works with a mouse for desktop testing.
 * Multi-touch works because each button tracks its own pointer ids.
 */
(function (ST) {
  'use strict';

  class TouchAdapter {
    constructor(root) {
      this.name = 'touch';
      this.lane = 1;
      this.held = new Map(); // action -> Set of pointer ids
      this.grabLatch = false;
      this.lastActivity = -Infinity;
      root.querySelectorAll('[data-action]').forEach((btn) => this._wire(btn));
    }

    _wire(btn) {
      const action = btn.dataset.action;
      const press = (e) => {
        e.preventDefault();
        try { btn.setPointerCapture(e.pointerId); } catch (_) { /* not critical */ }
        if (!this.held.has(action)) this.held.set(action, new Set());
        this.held.get(action).add(e.pointerId);
        btn.classList.add('down');
        this.lastActivity = performance.now();
        if (action === 'laneLeft') this.lane = Math.max(0, this.lane - 1);
        if (action === 'laneRight') this.lane = Math.min(ST.LANE_COUNT - 1, this.lane + 1);
        if (action === 'grab') this.grabLatch = true;
      };
      const release = (e) => {
        const set = this.held.get(action);
        if (!set) return;
        set.delete(e.pointerId);
        if (!set.size) btn.classList.remove('down');
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', release);
      btn.addEventListener('contextmenu', (e) => e.preventDefault()); // no long-press menu
    }

    _isHeld(action) {
      const s = this.held.get(action);
      return !!(s && s.size);
    }

    setLane(n) { this.lane = n; }

    poll() {
      const grab = this._isHeld('grab') || this.grabLatch;
      this.grabLatch = false;
      return {
        speed: (this._isHeld('faster') ? 1 : 0) - (this._isHeld('slower') ? 1 : 0),
        lane: this.lane,
        grab,
        active: performance.now() - this.lastActivity < 1500,
      };
    }
  }

  ST.TouchAdapter = TouchAdapter;
})(window.SpiritTown = window.SpiritTown || {});
