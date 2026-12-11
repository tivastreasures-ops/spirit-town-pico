/*
 * Wii Balance Board adapter (Build 03), seated play. Same contract as keyboard.js and touch.js:
 *   name, poll() -> { speed, lane, grab, active }, setLane(n)
 * Reads the board directly in Chrome / Edge with WebHID (src/input/wii-board.js). No transmitter,
 * receiver or driver. If WebHID is missing or the board is not there, the adapter stays inactive and the
 * game plays with keys and touch as always.
 *
 * Mapping (all from the player's own resting position, found by a 3 s "sit comfortably" step):
 *   toes / heels  -> faster / slower, with a small "not leaning" zone
 *   lean left / right -> one lane per lean; come back near the middle before the next step
 *   front button  -> grab (board players also collect automatically; see ride.js autoGrab)
 */
(function (ST) {
  'use strict';

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const DEFAULTS = { onKg: 3, laneOn: 0.22, laneOff: 0.10, speedDead: 0.10, speedFull: 0.45,
                     smoothSec: 0.1, flipX: false, centreSec: 3, stallSec: 0.5, settleShare: 0.4 };

  // ---------- Pure mapper: one balance reading at a time -> what the player is asking for ----------
  // feed({ x, y, total }, tSeconds) -> { onBoard, centring, speed, step (-1 / 0 / +1), rx, ry }
  function makeBoardMapper(settings) {
    const s = Object.assign({}, DEFAULTS, settings || {});
    let centre = null;            // { x, y, kg?, corners? } resting position (kg = resting weight, corners = kg per corner)
    let centring = null;          // { sx, sy, n, startT, sk, sc } while the sit-comfortably step runs
    let sx = 0, sy = 0, lastT = null, armed = true;

    function neutral(extra) { return Object.assign({ onBoard: false, centring: !!centring, speed: 0, step: 0, rx: 0, ry: 0 }, extra); }

    return {
      settings: s,
      get centre() { return centre; },
      get isCentring() { return !!centring; },
      setCentre(c) {
        if (!c || !isFinite(c.x) || !isFinite(c.y)) { centre = null; return; }
        centre = { x: c.x, y: c.y };
        if (isFinite(c.kg) && c.kg > 0) centre.kg = c.kg;
        if (Array.isArray(c.corners) && c.corners.length === 4 && c.corners.every(isFinite)) centre.corners = c.corners.slice();
      },
      beginCentring() { centring = { sx: 0, sy: 0, n: 0, startT: null, sk: 0, sc: [0, 0, 0, 0], nc: 0 }; },

      feed(r, t) {
        const onBoard = r.total >= s.onKg;
        if (!onBoard) { lastT = null; armed = true; return neutral(); }

        // Sit-comfortably step, centreSec of board time. Dec 4 (Director: "Re-centre doesn't seem to take"):
        // the first settleShare of it is ignored, because pressing C or the Re-centre button means leaning
        // toward the computer; only the readings after the player has sat back count. The resting weight and
        // each corner's resting weight are kept too (the Rhythm Ride measures foot presses against them).
        if (centring) {
          if (centring.startT === null) centring.startT = t;
          if (t - centring.startT >= s.centreSec * s.settleShare) {
            centring.sx += r.x; centring.sy += r.y; centring.sk += r.total; centring.n++;
            if (Array.isArray(r.kg) && r.kg.length === 4) { r.kg.forEach((k, i) => { centring.sc[i] += k; }); centring.nc++; }
          }
          if (t - centring.startT >= s.centreSec && centring.n > 0) {
            const c = centring;
            centre = { x: c.sx / c.n, y: c.sy / c.n, kg: c.sk / c.n };
            if (c.nc) centre.corners = c.sc.map((v) => v / c.nc);
            centring = null; lastT = null; armed = true;
            return neutral({ onBoard: true, centred: true });
          }
          return neutral({ onBoard: true });
        }
        if (!centre) return neutral({ onBoard: true });

        // Each corner's change from rest as a share of the resting weight (Rhythm Ride corner presses).
        // Light seated feet (about 8-9 kg) and heavier players then need the same effort.
        const gain = centre.corners && centre.kg && Array.isArray(r.kg) && r.kg.length === 4
          ? r.kg.map((k, i) => (k - centre.corners[i]) / centre.kg) : null;
        if (gain && s.flipX) gain.splice(0, 4, gain[2], gain[3], gain[0], gain[1]); // swap left and right corners

        // Distance from rest, smoothed over about smoothSec.
        const rx0 = (r.x - centre.x) * (s.flipX ? -1 : 1), ry0 = r.y - centre.y;
        if (lastT === null) { sx = rx0; sy = ry0; }
        else {
          const k = s.smoothSec > 0 ? clamp((t - lastT) / s.smoothSec, 0, 1) : 1;
          sx += (rx0 - sx) * k; sy += (ry0 - sy) * k;
        }
        lastT = t;

        // Speed: toes = faster (+), heels = slower (-), eased in past the dead zone.
        const mag = clamp((Math.abs(sy) - s.speedDead) / (s.speedFull - s.speedDead), 0, 1);
        const speed = Math.sign(sy) * mag;

        // Lanes: one step per lean, re-armed near the middle.
        let step = 0;
        if (armed && sx >= s.laneOn) { step = 1; armed = false; }
        else if (armed && sx <= -s.laneOn) { step = -1; armed = false; }
        else if (Math.abs(sx) <= s.laneOff) armed = true;

        return { onBoard: true, centring: false, speed, step, rx: sx, ry: sy, gain };
      },
    };
  }

  // ---------- Live adapter ----------
  const CENTRE_KEY = 'spiritTown.boardCentre';

  class BoardAdapter {
    // opts: { hid, storage, settings, now() -> ms, onChange(adapter) }
    constructor(opts) {
      opts = opts || {};
      this.name = 'board';
      this.hid = opts.hid !== undefined ? opts.hid : (typeof navigator !== 'undefined' ? navigator.hid : null);
      this.storage = opts.storage !== undefined ? opts.storage : safeLocalStorage();
      this.now = opts.now || (() => performance.now());
      this.onChange = opts.onChange || (() => {});
      this.mapper = makeBoardMapper(opts.settings || (ST.CONFIG && ST.CONFIG.board));
      this.supported = !!this.hid;
      this.status = this.supported ? 'none' : 'unsupported'; // none | connecting | centring | ready | disconnected | failed | unsupported
      this.message = '';
      this.lane = 1;
      this.speed = 0;
      this.button = false;
      this.onBoard = false;
      this.last = null;          // last mapper result, for the debug readout
      this.lastAt = -Infinity;   // ms of the last reading
      this.rate = 0; this._n = 0; this._rateAt = this.now();
      this.device = null;
      this.conn = null;
      this.mapper.setCentre(this._loadCentre());
      if (this.hid && this.hid.addEventListener) {
        this.hid.addEventListener('disconnect', (e) => { if (e.device === this.device) this._lost('Board disconnected'); });
        this.hid.addEventListener('connect', (e) => { if (this.status === 'disconnected' && isNintendo(e.device)) this._open(e.device); });
      }
    }

    // ----- InputManager interface -----
    setLane(n) { this.lane = n; }

    poll() {
      const live = this.isLive();
      if (!live) { this.speed = 0; }
      return { speed: live ? this.speed : 0, lane: this.lane, grab: live && this.button, active: live && this.onBoard };
    }

    // ----- State the game uses -----
    // Connected, centred, and readings arriving.
    isLive() {
      if (this.status !== 'ready') return false;
      if (this.now() - this.lastAt > this.mapper.settings.stallSec * 1000) { this._lost('Board stopped sending readings'); return false; }
      return true;
    }
    // Board players collect automatically while the board is live and someone is on it.
    wantsAutoGrab() { return this.isLive() && this.onBoard; }

    // ----- Connecting -----
    // pick = true: show the browser's device list (needs a click). false: reconnect a board allowed before.
    async connect(pick) {
      if (!this.supported) { this._set('unsupported', 'This browser cannot talk to the board. Use Chrome or Edge on a computer.'); return false; }
      let device = null;
      try {
        if (pick) {
          const list = await this.hid.requestDevice({ filters: [{ vendorId: ST.WiiBoard.NINTENDO }] });
          device = list && list[0];
          if (!device) { this._set('none', 'No board chosen. If the list was empty: close the old transmitter, then remove the board in Windows Bluetooth settings and pair it again (Win + R, devicepairingwizard, red sync button).'); return false; }
        } else {
          const list = await this.hid.getDevices();
          device = (list || []).find(isNintendo);
          if (!device) return false;
        }
      } catch (e) { this._set('failed', 'Could not open the device list: ' + msg(e)); return false; }
      return this._open(device);
    }

    async _open(device) {
      if (this.conn) { try { await this.conn.stop(); } catch (_) { /* already closed */ } this.conn = null; }
      this.device = device;
      this._set('connecting', 'Connecting to the board...');
      try {
        this.conn = ST.WiiBoard.connect(device, { reading: (r) => this._reading(r), log: () => {} });
        await this.conn.start();
      } catch (e) {
        this._set('failed', 'The board did not answer (' + msg(e) + '). Close the old transmitter and try again.');
        try { if (this.conn) await this.conn.stop(); } catch (_) { /* ignore */ }
        return false;
      }
      this.lastAt = this.now();
      this.recentre();
      return true;
    }

    // Start the 3 s "sit comfortably" step. The board is inactive until it finishes.
    // It works any time a board is connected, including mid-ride (keys and touch carry on meanwhile).
    recentre() {
      if (!this.conn || this.status === 'disconnected' || this.status === 'failed') return;
      this.mapper.beginCentring();
      this._set('centring', 'Sit back, hands off the keys, feet resting on the board...');
    }

    // ----- Readings -----
    _reading(r) {
      const t = this.now();
      this.lastAt = t;
      this._n++;
      if (t - this._rateAt >= 1000) { this.rate = Math.round(this._n * 1000 / (t - this._rateAt)); this._n = 0; this._rateAt = t; }
      const out = this.mapper.feed(Object.assign({ kg: r.kg }, r.balance), t / 1000);
      this.last = { raw: r.balance, out };
      this.onBoard = out.onBoard;
      this.button = !!r.button;
      if (this.status === 'centring') {
        if (out.centred) {
          // The new resting position replaces the old one, in memory and in storage, straight away.
          this._saveCentre(this.mapper.centre);
          this.centredAt = t;
          this._set('ready', 'Centred \u2713 Board ready: lean to change lanes, toes and heels for speed.');
        }
        return;
      }
      if (this.status !== 'ready') return;
      this.speed = out.speed;
      if (out.step) this.lane = clamp(this.lane + out.step, 0, (ST.LANE_COUNT || 3) - 1);
    }

    _lost(text) {
      if (this.status !== 'ready' && this.status !== 'centring' && this.status !== 'connecting') return;
      this.speed = 0; this.button = false; this.onBoard = false;
      this._set('disconnected', text + '. Keys and touch still work.');
    }

    _set(status, message) { this.status = status; this.message = message; this.onChange(this); }

    // ----- Saved resting position (same safe pattern as the inventory: blocked storage just means "this visit") -----
    _loadCentre() {
      try { const v = this.storage && this.storage.getItem(CENTRE_KEY); return v ? JSON.parse(v) : null; } catch (_) { return null; }
    }
    _saveCentre(c) {
      if (!c) return;
      const v = { x: +c.x.toFixed(4), y: +c.y.toFixed(4) };
      if (c.kg) v.kg = +c.kg.toFixed(2);
      if (c.corners) v.corners = c.corners.map((k) => +k.toFixed(3));
      try { if (this.storage) this.storage.setItem(CENTRE_KEY, JSON.stringify(v)); } catch (_) { /* storage blocked */ }
    }
  }

  function isNintendo(d) { return !!d && d.vendorId === ST.WiiBoard.NINTENDO; }
  function msg(e) { return e && e.message ? e.message : String(e); }
  function safeLocalStorage() { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (_) { return null; } }

  ST.makeBoardMapper = makeBoardMapper;
  ST.BoardAdapter = BoardAdapter;
  ST.BOARD_CENTRE_KEY = CENTRE_KEY;
})(window.SpiritTown = window.SpiritTown || {});
