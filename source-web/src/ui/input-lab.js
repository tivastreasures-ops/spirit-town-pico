/*
 * Input Lab: shows every gamepad the browser can see (standard Gamepad API only).
 * Build 03, step B1: checks whether the Wii Balance Board reaches the browser as a gamepad,
 * through jfedor2's transmitter. It is a separate page and does not touch the game.
 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const padsEl = $('pads'), noneEl = $('none'), statusEl = $('status'), sampleBtn = $('sample');
  const cards = new Map();   // gamepad index -> { root, axes[], buttons[], meta, lastTs, updates, rate, rateAt }
  let sampling = null;       // { until, rows[] } while a sample is being recorded

  function makeCard(gp) {
    const root = document.createElement('div');
    root.className = 'pad';
    root.innerHTML = `<h2></h2><div class="meta"></div><div class="axes"></div><div class="buttons"></div>`;
    root.querySelector('h2').textContent = `#${gp.index}: ${gp.id}`;
    const axesEl = root.querySelector('.axes'), btnEl = root.querySelector('.buttons');
    const axes = gp.axes.map((_, i) => {
      const row = document.createElement('div');
      row.className = 'axis';
      row.innerHTML = `<span>axis ${i}</span><div class="bar"><i></i></div><b>0.000</b>`;
      axesEl.appendChild(row);
      return { bar: row.querySelector('i'), num: row.querySelector('b') };
    });
    const buttons = gp.buttons.map((_, i) => {
      const b = document.createElement('span');
      b.className = 'btn'; b.textContent = `b${i}`;
      btnEl.appendChild(b);
      return b;
    });
    padsEl.appendChild(root);
    return { root, axes, buttons, meta: root.querySelector('.meta'), lastTs: -1, updates: 0, rate: 0, rateAt: performance.now() };
  }

  function frame(now) {
    const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
    noneEl.style.display = pads.length ? 'none' : '';
    const seen = new Set();
    for (const gp of pads) {
      seen.add(gp.index);
      let c = cards.get(gp.index);
      if (!c) { c = makeCard(gp); cards.set(gp.index, c); }
      // Count real updates from the device's own timestamp.
      if (gp.timestamp !== c.lastTs) { c.updates++; c.lastTs = gp.timestamp; }
      if (now - c.rateAt >= 1000) { c.rate = Math.round(c.updates * 1000 / (now - c.rateAt)); c.updates = 0; c.rateAt = now; }
      c.meta.textContent = `mapping: ${gp.mapping || '(none)'} · ${gp.axes.length} axes · ${gp.buttons.length} buttons · ${c.rate} updates/s · connected: ${gp.connected}`;
      gp.axes.forEach((v, i) => {
        const a = c.axes[i]; if (!a) return;
        const pct = Math.min(1, Math.abs(v)) * 50;
        a.bar.style.left = (v >= 0 ? 50 : 50 - pct) + '%';
        a.bar.style.width = pct + '%';
        a.num.textContent = v.toFixed(3);
      });
      gp.buttons.forEach((b, i) => {
        const el = c.buttons[i]; if (!el) return;
        el.classList.toggle('on', b.pressed);
        el.textContent = `b${i}${b.value && b.value !== 1 ? ' ' + b.value.toFixed(2) : ''}`;
      });
      if (sampling) {
        sampling.rows.push({ t: Math.round(now - sampling.start), pad: gp.index, ts: gp.timestamp,
          axes: gp.axes.map((v) => +v.toFixed(4)), buttons: gp.buttons.map((b) => +b.value.toFixed(3)) });
      }
    }
    for (const [i, c] of cards) if (!seen.has(i)) { c.root.remove(); cards.delete(i); }

    if (sampling) {
      const left = Math.ceil((sampling.until - now) / 1000);
      statusEl.textContent = left > 7 ? `Recording... sit still (${left} s)` : `Recording... lean forward, back, left, right (${left} s)`;
      if (now >= sampling.until) finishSample();
    }
    requestAnimationFrame(frame);
  }

  sampleBtn.addEventListener('click', () => {
    sampling = { start: performance.now(), until: performance.now() + 10000, rows: [] };
    sampleBtn.disabled = true;
  });

  function finishSample() {
    const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
    const data = {
      note: 'Spirit Town Input Lab sample. First ~3 s: sitting still. Then leaning each way.',
      recordedAt: new Date().toISOString(),
      userAgent: navigator.userAgent,
      pads: pads.map((gp) => ({ index: gp.index, id: gp.id, mapping: gp.mapping, axes: gp.axes.length, buttons: gp.buttons.length })),
      rows: sampling.rows,
    };
    const count = sampling.rows.length;
    sampling = null;
    sampleBtn.disabled = false;
    if (!count) { statusEl.textContent = 'No controller readings were recorded. Is the transmitter running and the board in use?'; return; }
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'spirit-town-input-sample.json';
    document.body.appendChild(a); a.click(); a.remove();
    statusEl.textContent = `Saved ${count} readings to spirit-town-input-sample.json (in your Downloads folder).`;
  }

  window.addEventListener('gamepadconnected', (e) => { statusEl.textContent = `Connected: ${e.gamepad.id}`; });
  window.addEventListener('gamepaddisconnected', (e) => { statusEl.textContent = `Disconnected: ${e.gamepad.id}`; });
  if (!navigator.getGamepads) statusEl.textContent = 'This browser has no Gamepad API. Try Chrome or Edge.';
  requestAnimationFrame(frame);
})();
