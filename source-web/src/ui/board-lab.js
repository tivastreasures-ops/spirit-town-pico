/*
 * Board Lab page: connects to the Wii Balance Board with WebHID, shows the four corner weights and
 * the centre of balance, and records a guided 15-second test file. Build 03 investigation only;
 * it is a separate page and does not touch the game or its input files.
 */
(function (ST) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const logEl = $('log'), statusEl = $('status'), connectBtn = $('connect'), recordBtn = $('record');
  const started = performance.now();
  const lines = [];
  let board = null, info = null, recording = null;
  let count = 0, rateAt = performance.now();

  // Each step of the test, shown as the recording runs (seconds from the start).
  const PROMPTS = [[0, 'Sit still, feet resting on the board'], [3, 'Lean LEFT'], [6, 'Lean RIGHT'],
                   [9, 'Push with your TOES'], [12, 'Push with your HEELS']];

  function log(text) {
    const line = ((performance.now() - started) / 1000).toFixed(1) + ' s  ' + text;
    lines.push(line);
    logEl.textContent = lines.join('\n');
    logEl.scrollTop = logEl.scrollHeight;
  }

  function show(r) {
    r.kg.forEach((k, s) => { $('kg' + s).textContent = k.toFixed(1); $('raw' + s).textContent = 'raw ' + r.raw[s]; });
    $('total').textContent = r.balance.total.toFixed(1);
    $('xy').textContent = `x ${r.balance.x.toFixed(2)} \u00b7 y ${r.balance.y.toFixed(2)}` + (r.balance.inUse ? '' : ' (nobody on the board)');
    const dot = $('dot');
    dot.style.left = (50 + 50 * Math.max(-1, Math.min(1, r.balance.x))) + '%';
    dot.style.top = (50 - 50 * Math.max(-1, Math.min(1, r.balance.y))) + '%';
    $('extra').textContent = r.button ? 'Front button: pressed' : '';
  }

  // ---- Dec 4: Rhythm Ride corner meter, with the game's own centring (board.js) and press rule (rhythm-pads.js).
  // Each bar is that corner's gain over its resting weight, as a share of the resting weight; the gold line is the
  // press threshold. A bar turns gold when the game would count a press on that floorboard.
  const R = (ST.CONFIG && ST.CONFIG.rhythm) || {};
  const mapper = ST.makeBoardMapper ? ST.makeBoardMapper(ST.CONFIG && ST.CONFIG.board) : null;
  const detector = ST.makeCornerDetector ? ST.makeCornerDetector({ pressOn: R.cornerPressOn, pressOff: R.cornerPressOff }) : null;
  const LANE_NAMES = ['left toes', 'left heel', 'right heel', 'right toes'];
  const SCALE = 0.4; // a full bar = 40% of the resting weight
  const pressLog = [];
  if (detector) document.querySelectorAll('.meter em').forEach((em) => { em.style.bottom = (100 * detector.settings.pressOn / SCALE) + '%'; });
  function meter(r) {
    if (!mapper || !detector) return;
    const out = mapper.feed({ x: r.balance.x, y: r.balance.y, total: r.balance.total, kg: r.kg }, performance.now() / 1000);
    const note = $('meter-note');
    if (out.centred) note.textContent = `Centred \u2713 Resting weight ${mapper.centre.kg.toFixed(1)} kg; a press needs about +${(detector.settings.pressOn * mapper.centre.kg).toFixed(1)} kg on one corner.`;
    if (!out.gain) return;
    const res = detector.feed(out.gain);
    document.querySelectorAll('.meter').forEach((m) => {
      const g = out.gain[Number(m.dataset.g)];
      m.querySelector('b').style.height = (100 * Math.max(0, Math.min(1, g / SCALE))) + '%';
      m.querySelector('small').textContent = (g >= 0 ? '+' : '') + Math.round(g * 100) + '%';
      m.classList.toggle('on', ST.CORNER_GAIN_LANE[Number(m.dataset.g)] === res.held);
    });
    if (res.press >= 0) {
      pressLog.push(LANE_NAMES[res.press]);
      if (pressLog.length > 8) pressLog.shift();
      $('presses').textContent = 'Presses: ' + pressLog.join(', ');
    }
  }
  function recentre() { if (mapper) { mapper.beginCentring(); $('meter-note').textContent = 'Sit back, hands off: centring (3 s)...'; } }
  $('recentre').addEventListener('click', recentre);

  function onReading(r) {
    meter(r);
    count++;
    const now = performance.now();
    if (now - rateAt >= 1000) { $('rate').textContent = Math.round(count * 1000 / (now - rateAt)); count = 0; rateAt = now; }
    show(r);
    if (recording) {
      const t = (now - recording.start) / 1000;
      recording.rows.push({ t: +t.toFixed(3), raw: r.raw, kg: r.kg.map((k) => +k.toFixed(2)),
        x: +r.balance.x.toFixed(3), y: +r.balance.y.toFixed(3), total: +r.balance.total.toFixed(2), button: r.button });
      const step = PROMPTS.filter(([s]) => t >= s).pop();
      statusEl.textContent = `Recording: ${step[1]} (${Math.ceil(15 - t)} s left)`;
      if (t >= 15) finishRecording();
    }
  }

  async function connectBoard() {
    if (!('hid' in navigator)) { statusEl.textContent = 'This browser has no WebHID. Use Chrome or Edge.'; log('navigator.hid is missing'); return; }
    if (!window.isSecureContext) log('Warning: this page is not a secure context; WebHID may be blocked. Try the GitHub Pages link.');
    let device;
    try {
      const picked = await navigator.hid.requestDevice({ filters: [{ vendorId: ST.WiiBoard.NINTENDO }] });
      device = picked[0];
    } catch (e) { log('Device picker failed: ' + e.message); statusEl.textContent = 'Could not open the device list.'; return; }
    if (!device) { log('No device chosen (the list may have been empty).'); statusEl.textContent = 'No board chosen. If the list was empty, Windows is not offering the board to the browser.'; return; }
    log(`Chosen: "${device.productName}" vendor ${hex(device.vendorId)} product ${hex(device.productId)}`);
    connectBtn.disabled = true;
    statusEl.textContent = 'Connecting...';
    board = ST.WiiBoard.connect(device, {
      log,
      reading: onReading,
      status: (s) => log(`Status: battery ${s.battery}, sensors ${s.extension ? 'attached' : 'not attached'}`),
    });
    try {
      info = await board.start();
      info.device = { productName: device.productName, vendorId: device.vendorId, productId: device.productId };
      statusEl.textContent = 'Connected. Lean and watch the numbers.';
      recordBtn.disabled = false;
      $('recentre').disabled = false;
      recentre(); // the corner meter starts with a 3 s centring step
    } catch (e) {
      log('FAILED: ' + e.message);
      statusEl.textContent = 'Connection failed. See "What happened" below.';
      connectBtn.disabled = false;
      await board.stop();
    }
  }

  function startRecording() {
    recording = { start: performance.now(), rows: [] };
    recordBtn.disabled = true;
    statusEl.textContent = 'Recording: ' + PROMPTS[0][1];
    log('Recording started');
    // If the readings stop, still finish and save what there is.
    const mine = recording;
    setTimeout(() => { if (recording === mine) finishRecording(); }, 15500);
  }

  function finishRecording() {
    const data = {
      note: 'Spirit Town Board Lab test. 0-3 s still, 3-6 left, 6-9 right, 9-12 toes, 12-15 heels.',
      recordedAt: new Date().toISOString(),
      userAgent: navigator.userAgent,
      device: info && info.device,
      sensorId: info && info.sensorId,
      calibration: info && info.calibration,
      corners: ST.WiiBoard.CORNERS,
      log: lines,
      rows: recording.rows,
    };
    const n = recording.rows.length;
    recording = null;
    recordBtn.disabled = false;
    log(`Recording finished: ${n} readings`);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
    a.download = 'spirit-town-board-test.json';
    document.body.appendChild(a); a.click(); a.remove();
    statusEl.textContent = `Saved ${n} readings to spirit-town-board-test.json (in your Downloads folder).`;
  }

  function hex(n) { return '0x' + (n || 0).toString(16).padStart(4, '0'); }

  connectBtn.addEventListener('click', connectBoard);
  recordBtn.addEventListener('click', startRecording);
  if ('hid' in navigator) navigator.hid.addEventListener('disconnect', () => { log('Board disconnected'); statusEl.textContent = 'Board disconnected.'; connectBtn.disabled = false; recordBtn.disabled = true; });
  log('Page ready. ' + ('hid' in navigator ? 'WebHID is available.' : 'WebHID is NOT available in this browser.') + ' Secure context: ' + window.isSecureContext);
})(window.SpiritTown = window.SpiritTown || {});
