/*
 * Input interface (controller-independent).
 *
 * THE CONTRACT. Game logic only ever sees this object:
 *   { speed: number -1..1,   // -1 slower, 0 cruise, +1 faster
 *     lane:  integer 0..2,   // 0 = left, 1 = middle, 2 = right (absolute lane)
 *     grab:  boolean }       // true while grab is held, or once after a quick tap
 *
 * Each device lives in its own adapter file (keyboard.js, touch.js; later tilt / board).
 * An adapter is any object with:
 *   name                       string shown in the debug readout
 *   poll()  -> { speed, lane, grab, active }
 *   setLane(n)                 receives the shared lane so adapters never disagree
 * Game code never reads an adapter directly. It only calls InputManager.poll().
 */
(function (ST) {
  'use strict';

  const LANE_COUNT = 3;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function neutralInput() {
    return { speed: 0, lane: 1, grab: false };
  }

  class InputManager {
    constructor() {
      this.adapters = [];
      this.state = neutralInput();
      this.sources = [];          // names of adapters used recently (for the debug readout)
      this._seenLane = new Map(); // last lane each adapter reported
    }

    // Add a device adapter.
    register(adapter) {
      adapter.setLane(this.state.lane);
      this._seenLane.set(adapter, this.state.lane);
      this.adapters.push(adapter);
    }

    // Put every adapter back on a given lane (used when a ride starts).
    resetLane(lane) {
      this.state = { speed: 0, lane, grab: false };
      for (const a of this.adapters) {
        a.setLane(lane);
        this._seenLane.set(a, lane);
      }
    }

    // Read every adapter once and merge the results into one {speed, lane, grab}.
    poll() {
      let speed = 0;
      let grab = false;
      let newLane = null;
      const sources = [];

      for (const a of this.adapters) {
        const s = a.poll();
        if (!s) continue;
        if (s.active) sources.push(a.name);
        // The strongest speed request wins.
        if (Math.abs(s.speed) > Math.abs(speed)) speed = s.speed;
        grab = grab || !!s.grab;
        // An adapter that changed its lane since last poll takes over the lane.
        if (s.lane !== this._seenLane.get(a)) {
          newLane = s.lane;
          this._seenLane.set(a, s.lane);
        }
      }

      let lane = this.state.lane;
      if (newLane !== null) {
        lane = clamp(Math.round(newLane), 0, LANE_COUNT - 1);
        for (const a of this.adapters) {
          a.setLane(lane);
          this._seenLane.set(a, lane);
        }
      }

      this.sources = sources;
      this.state = { speed: clamp(speed, -1, 1), lane, grab };
      return this.state;
    }
  }

  ST.LANE_COUNT = LANE_COUNT;
  ST.clamp = clamp;
  ST.neutralInput = neutralInput;
  ST.InputManager = InputManager;
})(window.SpiritTown = window.SpiritTown || {});
