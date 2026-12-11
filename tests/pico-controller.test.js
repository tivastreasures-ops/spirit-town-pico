/*
 * PICO controller adapter tests (no browser, no packages):  node tests/pico-controller.test.js
 * Feeds made-up game pad and Android-wrapper events into src/input/pico-controller.js and checks
 * the {speed, lane, grab} the cart ride receives and the floorboards the Rhythm Ride receives.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
let fails = 0, passes = 0;
function ok(c, m) { if (c) { passes++; console.log('PASS ' + m); } else { fails++; console.log('FAIL ' + m); } }

let clock = 1000;
const pads = [];
const events = [];
const win = { addEventListener() {}, dispatchEvent(e) { events.push(e.code); } };
const ctx = {
  window: win, Math, Map, Set, Object, Array, console, Number,
  performance: { now: () => clock },
  navigator: { getGamepads: () => pads },
  KeyboardEvent: function (t, o) { this.type = t; this.code = o.code; },
  document: { querySelectorAll() { return []; }, getElementById() { return null; } },
};
vm.createContext(ctx);
for (const f of ['src/input/input-interface.js', 'src/input/pico-controller.js']) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
}
const ST = win.SpiritTown;
const bridge = win.SpiritTownPico;

let mode = 'ride';
const im = new ST.InputManager();
const pico = new ST.PicoController({ mode: () => mode });
im.register(pico);
const step = () => { clock += 16; return im.poll(); };

// Standard game pad: 16 buttons, 4 axes.
const gp = { connected: true, mapping: 'standard', buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] };
pads.push(gp);

let s = step();
ok(s.speed === 0 && s.lane === 1 && s.grab === false, 'neutral at rest');
gp.axes[0] = 0.9; s = step();
ok(s.lane === 2, 'stick right moves one lane right');
s = step(); s = step();
ok(s.lane === 2, 'holding the stick does not keep moving lanes');
gp.axes[0] = 0; step(); gp.axes[0] = -0.9; s = step();
ok(s.lane === 1, 'release and push left moves one lane left');
gp.axes[0] = 0; gp.axes[1] = -0.8; s = step();
ok(s.speed > 0.7, 'stick forward = faster');
gp.axes[1] = 0.8; s = step();
ok(s.speed < -0.7, 'stick back = slower');
gp.axes[1] = 0.1; s = step();
ok(s.speed === 0, 'small stick wobble is ignored');
gp.buttons[7].pressed = true; s = step();
ok(s.grab === true, 'right trigger grabs');
gp.buttons[7].pressed = false; s = step();
ok(s.grab === false, 'releasing the trigger stops the grab');
gp.axes[1] = 0;

// Android wrapper events (no Gamepad API).
pads.length = 0;
bridge.nativeStick(1, 0); s = step();
ok(s.lane === 2, 'Android stick event moves a lane');
bridge.nativeStick(0, 0); step();
bridge.nativeKey('A', true); s = step();
ok(s.grab === true, 'Android A button grabs');
bridge.nativeKey('A', false); s = step();
bridge.nativeKey('DL', true); s = step();
ok(s.lane === 1, 'Android d-pad left moves a lane');
bridge.nativeKey('DL', false); step();
bridge.nativeKey('MENU', true); step(); bridge.nativeKey('MENU', false); step();
ok(events[events.length - 1] === 'Escape', 'MENU in the ride goes back (Esc)');

// Rhythm Ride: X Y A B = floorboards 0..3.
mode = 'rhythmPlay';
const taps = [];
const fakePads = { active: true, held: [false, false, false, false], _tap(l) { taps.push(l); } };
pico.attachPads(fakePads);
for (const b of ['X', 'Y', 'A', 'B']) { bridge.nativeKey(b, true); step(); bridge.nativeKey(b, false); step(); }
ok(taps.join(',') === '0,1,2,3', 'X Y A B tap floorboards 1 to 4 (got ' + taps.join(',') + ')');
bridge.nativeKey('Y', true); step();
ok(fakePads.held[1] === true, 'holding Y holds floorboard 2');
s = im.poll();
ok(s.speed === 0 && s.grab === false, 'no cart input while a song plays');
bridge.nativeKey('Y', false); step();
ok(fakePads.held[1] === false, 'releasing Y lets go of floorboard 2');

console.log(`\n${passes} passed, ${fails} failed`);
console.log(fails ? 'SOME FAILED' : 'ALL PASSED');
process.exitCode = fails ? 1 : 0;
