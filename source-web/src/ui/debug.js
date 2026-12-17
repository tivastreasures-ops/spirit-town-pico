/*
 * Input debug readout. Shows exactly what InputManager.poll() returns,
 * so any future adapter (tilt, Balance Board) can be checked without changing the game.
 * Build 02 adds: art loaded, current route, and the worst frame time in the last 5 seconds.
 */
(function (ST) {
  'use strict';

  class DebugPanel {
    constructor() {
      this.root = document.getElementById('debug');
      this.speed = document.getElementById('dbg-speed');
      this.speedBar = document.getElementById('dbg-speed-bar');
      this.lane = document.getElementById('dbg-lane');
      this.laneCells = this.root.querySelectorAll('.dbg-lanes i');
      this.grab = document.getElementById('dbg-grab');
      this.src = document.getElementById('dbg-src');
      this.fps = document.getElementById('dbg-fps');
      this.art = document.getElementById('dbg-art');
      this.route = document.getElementById('dbg-route');
      this.worst = document.getElementById('dbg-worst');
      this.board = document.getElementById('dbg-board');       // Build 03: status, readings/s, kg, auto-grab
      this.boardXY = document.getElementById('dbg-board-xy');  // raw balance and distance from rest
      this._frames = 0;
      this._last = performance.now();
    }

    setVisible(on) { this.root.classList.toggle('off', !on); }
    get visible() { return !this.root.classList.contains('off'); }

    // extra (optional): { art: string, route: string, worstMs: number, board: string, boardXY: string }
    update(input, sources, extra) {
      if (!this.visible) return;
      this.speed.textContent = input.speed.toFixed(2);
      // Bar grows from the centre: right = faster, left = slower.
      const pct = Math.abs(input.speed) * 50;
      this.speedBar.style.left = (input.speed >= 0 ? 50 : 50 - pct) + '%';
      this.speedBar.style.width = pct + '%';
      this.lane.textContent = String(input.lane);
      this.laneCells.forEach((c, i) => c.classList.toggle('on', i === input.lane));
      this.grab.textContent = String(input.grab);
      this.grab.classList.toggle('on', input.grab);
      this.src.textContent = sources.length ? sources.join('+') : '-';

      this._frames++;
      const now = performance.now();
      if (now - this._last >= 500) {
        this.fps.textContent = Math.round(this._frames * 1000 / (now - this._last)) + ' fps';
        this._frames = 0;
        this._last = now;
        if (extra) {
          if (this.art) this.art.textContent = extra.art;
          if (this.route) this.route.textContent = extra.route;
          if (this.worst) this.worst.textContent = Math.round(extra.worstMs) + ' ms';
          if (this.board) this.board.textContent = extra.board || '-';
          if (this.boardXY) this.boardXY.textContent = extra.boardXY || '-';
        }
      }
    }
  }

  ST.DebugPanel = DebugPanel;
})(window.SpiritTown = window.SpiritTown || {});
