/*
 * Wii Balance Board over WebHID (Chrome / Edge). Board Lab test page only (Build 03 investigation).
 * Talks to the board directly, with no transmitter, receiver or driver. It does not touch the game.
 *
 * The board speaks the Wii Remote protocol, with the balance board as a built-in "extension".
 * Message layouts are from the public WiiBrew documentation (wiibrew.org/wiki/Wii_Balance_Board,
 * wiibrew.org/wiki/Wiimote). Report numbers below are hex.
 *
 * Pure helpers (no browser needed, tested in tests/ride-logic.test.js) are on SpiritTown.WiiBoard.
 * The live connection is SpiritTown.WiiBoard.connect(device, handlers).
 */
(function (ST) {
  'use strict';

  const NINTENDO = 0x057e;
  const REG = 0x04;                       // "control registers" flag for memory reads and writes
  const EXT_INIT1 = 0xa400f0, EXT_INIT2 = 0xa400fb; // extension start-up (no encryption)
  const EXT_ID = 0xa400fa;                // 6 bytes: what the extension is
  const CALIBRATION = 0xa40024;           // 24 bytes: sensor readings at 0, 17 and 34 kg
  const BOARD_ID = [0x00, 0x00, 0xa4, 0x20, 0x04, 0x02]; // a balance board's extension id
  const CORNERS = ['topRight', 'bottomRight', 'topLeft', 'bottomLeft']; // order the board sends them in

  // ---------- Pure helpers ----------

  // Output report 0x16: write up to 16 bytes into the board's registers.
  function writeReport(address, bytes) {
    const data = new Uint8Array(21);
    data[0] = REG;
    data[1] = (address >> 16) & 0xff; data[2] = (address >> 8) & 0xff; data[3] = address & 0xff;
    data[4] = bytes.length;
    data.set(bytes, 5);
    return data;
  }

  // Output report 0x17: ask the board to send `size` bytes from its registers.
  function readReport(address, size) {
    return new Uint8Array([REG, (address >> 16) & 0xff, (address >> 8) & 0xff, address & 0xff, (size >> 8) & 0xff, size & 0xff]);
  }

  // Input report 0x21 (memory read reply): { offset, size, error, bytes }.
  function parseRead(d) {
    const se = d[2];
    const size = (se >> 4) + 1;
    return { error: se & 0x0f, size, offset: (d[3] << 8) | d[4], bytes: Array.from(d.slice(5, 5 + size)) };
  }

  // The 24 calibration bytes -> [[TR,BR,TL,BL] at 0 kg, at 17 kg, at 34 kg].
  function parseCalibration(bytes) {
    const out = [];
    for (let level = 0; level < 3; level++) {
      const row = [];
      for (let s = 0; s < 4; s++) { const i = level * 8 + s * 2; row.push((bytes[i] << 8) | bytes[i + 1]); }
      out.push(row);
    }
    return out;
  }

  // The 4 sensor readings in the first 8 extension bytes (big-endian), in CORNERS order.
  function parseSensors(ext) {
    return [0, 1, 2, 3].map((s) => (ext[s * 2] << 8) | ext[s * 2 + 1]);
  }

  // One sensor's reading -> kilograms, using its own 0 / 17 / 34 kg calibration points.
  function sensorKg(raw, cal, s) {
    const c0 = cal[0][s], c17 = cal[1][s], c34 = cal[2][s];
    if (raw < c17) return c17 === c0 ? 0 : 17 * (raw - c0) / (c17 - c0);
    return c34 === c17 ? 17 : 17 + 17 * (raw - c17) / (c34 - c17);
  }

  // Four corner weights -> total and centre of balance. x: -1 left .. +1 right; y: -1 bottom .. +1 top.
  // Below minKg (nobody on the board) the centre is reported as 0, 0.
  function balance(kg, minKg) {
    const [tr, br, tl, bl] = kg;
    const total = tr + br + tl + bl;
    if (total < (minKg || 0) || total <= 0) return { total, x: 0, y: 0, inUse: false };
    return { total, x: ((tr + br) - (tl + bl)) / total, y: ((tr + tl) - (br + bl)) / total, inUse: true };
  }

  function sameId(bytes) { return bytes.length === 6 && bytes.every((b, i) => b === BOARD_ID[i]); }

  // ---------- Live connection ----------

  // handlers: { log(text), reading({raw, kg, balance, button}), status({battery, extension}) }
  function connect(device, handlers) {
    const log = handlers.log || (() => {});
    let waiting = [];          // { test(reportId, data), resolve, timer }
    let cal = null;
    let mode32 = false;

    function wait(test, ms, what) {
      return new Promise((resolve, reject) => {
        const w = { test, resolve };
        w.timer = setTimeout(() => { waiting = waiting.filter((x) => x !== w); reject(new Error('No reply to ' + what + ' within ' + ms + ' ms')); }, ms);
        waiting.push(w);
      });
    }

    async function send(id, bytes, what) {
      try { await device.sendReport(id, bytes); }
      catch (e) { throw new Error('Could not send ' + what + ': ' + (e && e.message ? e.message : e)); }
    }

    async function write(address, bytes, what) {
      const ack = wait((id, d) => id === 0x22 && d[2] === 0x16, 1500, what);
      await send(0x16, writeReport(address, bytes), what);
      const d = await ack;
      if (d[3] !== 0) throw new Error(what + ' was refused (error ' + d[3] + ')');
    }

    async function read(address, size, what) {
      const got = [];
      while (got.length < size) {
        const part = wait((id) => id === 0x21, 1500, what);
        if (!got.length) await send(0x17, readReport(address, size), what);
        const r = parseRead(await part);
        if (r.error) throw new Error(what + ' failed (error ' + r.error + ')');
        got.push(...r.bytes);
      }
      return got.slice(0, size);
    }

    async function setMode() {
      await send(0x12, new Uint8Array([0x04, 0x32]), 'reporting mode'); // continuous, buttons + 8 extension bytes
      mode32 = true;
    }

    function onReport(e) {
      const id = e.reportId;
      const d = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength);
      for (const w of waiting) {
        if (w.test(id, d)) { clearTimeout(w.timer); waiting = waiting.filter((x) => x !== w); w.resolve(d); return; }
      }
      if (id === 0x20) {
        // Status report. The board stops streaming after one, so streaming is turned back on.
        handlers.status && handlers.status({ battery: d[5], extension: !!(d[2] & 0x02) });
        if (mode32) setMode().catch((err) => log(err.message));
      } else if (id === 0x32 && cal) {
        const raw = parseSensors(d.slice(2, 10));
        const kg = raw.map((r, s) => sensorKg(r, cal, s));
        handlers.reading && handlers.reading({ raw, kg, balance: balance(kg, 3), button: !!(d[1] & 0x08) });
      }
    }

    async function start() {
      if (!device.opened) { log('Opening the board...'); await device.open(); }
      device.addEventListener('inputreport', onReport);
      log('Opened. Turning on the board\'s light...');
      await send(0x11, new Uint8Array([0x10]), 'light');
      log('Starting the balance sensors...');
      await write(EXT_INIT1, [0x55], 'sensor start (step 1)');
      await write(EXT_INIT2, [0x00], 'sensor start (step 2)');
      const id = await read(EXT_ID, 6, 'sensor id');
      log('Sensor id: ' + id.map((b) => b.toString(16).padStart(2, '0')).join(' ') + (sameId(id) ? ' (balance board)' : ' (not the expected balance board id)'));
      log('Reading the factory calibration...');
      cal = parseCalibration(await read(CALIBRATION, 24, 'calibration'));
      log('Calibration 0/17/34 kg: ' + cal.map((r) => r.join(',')).join(' | '));
      await setMode();
      log('Streaming. Put your feet on the board.');
      return { calibration: cal, sensorId: id };
    }

    async function stop() {
      device.removeEventListener('inputreport', onReport);
      try { await device.close(); } catch (_) { /* already closed */ }
    }

    return { start, stop, get calibration() { return cal; } };
  }

  ST.WiiBoard = {
    NINTENDO, CORNERS, BOARD_ID,
    writeReport, readReport, parseRead, parseCalibration, parseSensors, sensorKg, balance, sameId, connect,
  };
})(window.SpiritTown = window.SpiritTown || {});
