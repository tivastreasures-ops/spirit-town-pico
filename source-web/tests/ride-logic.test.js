/*
 * Spirit Town logic tests. No dependencies. Run from the project folder:
 *   node tests/ride-logic.test.js
 * Loads the game's plain scripts into a sandbox (no browser, no drawing) and checks behaviour.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
let fails = 0;
let passes = 0;
function ok(cond, msg) {
  if (cond) { passes++; console.log('PASS ' + msg); } else { fails++; console.log('FAIL ' + msg); }
}

// Build a fresh sandbox with the given scripts loaded. `config` becomes window.SPIRIT_CONFIG.
function sandbox(files, config) {
  const listeners = {};
  const win = {
    addEventListener: (t, f) => { (listeners[t] = listeners[t] || []).push(f); },
    SPIRIT_CONFIG: config,
  };
  const ctx = { window: win, performance: { now: () => Date.now() }, Math, Map, Set, console, Object, Array, JSON, Number };
  vm.createContext(ctx);
  for (const f of files) {
    const p = path.join(ROOT, f);
    if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: f });
  }
  const key = (type, code, repeat = false) =>
    (listeners[type] || []).forEach((fn) => fn({ code, repeat, preventDefault() {}, target: null }));
  return { ST: win.SpiritTown, key };
}

// Optional files are skipped if they do not exist yet, so this test works at every task.
const GAME_FILES = ['src/input/input-interface.js', 'src/input/keyboard.js', 'src/game/config.js', 'src/game/rng.js', 'src/game/ride.js'];

// ---------------------------------------------------------------------------
console.log('--- R1: input files unchanged ---');
const BASELINE = {
  'src/input/input-interface.js': '74C11CC20BF751C75DD40EEBB7F253555ED79C76DF11FD0DA71F7237CE1810EE',
  'src/input/keyboard.js': '54844A2B626BBC8BB2BA96AD826420F58DE7D8A9C93CA383332EA6DE5F0F2EC6',
  'src/input/touch.js': '0CDB5E451D75DF10D07197A0E8FC8C1E85638D95F663E2FCFCD18D738D8CD140',
};
for (const [f, want] of Object.entries(BASELINE)) {
  const got = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').toUpperCase();
  ok(got === want, 'unchanged: ' + f);
}

// ---------------------------------------------------------------------------
console.log('--- Build 01 checks (assertions unchanged) ---');
{
  const { ST, key } = sandbox(GAME_FILES);
  const im = new ST.InputManager();
  im.register(new ST.KeyboardAdapter());
  let s = im.poll();
  ok(s.speed === 0 && s.lane === 1 && s.grab === false, 'neutral state {speed:0, lane:1, grab:false}');
  ok(Object.keys(s).sort().join() === 'grab,lane,speed', 'contract has exactly speed, lane, grab');

  key('keydown', 'KeyD'); s = im.poll(); ok(s.lane === 2, 'D moves one lane right (1 -> 2)');
  key('keyup', 'KeyD'); key('keydown', 'KeyD'); s = im.poll(); ok(s.lane === 2, 'lane clamps at 2');
  key('keyup', 'KeyD');
  key('keydown', 'KeyA', false); key('keydown', 'KeyA', true); s = im.poll(); ok(s.lane === 1, 'A moves one lane; key repeat ignored');
  key('keyup', 'KeyA'); key('keydown', 'ArrowLeft'); key('keyup', 'ArrowLeft'); key('keydown', 'ArrowLeft'); s = im.poll(); ok(s.lane === 0, 'lane clamps at 0');
  key('keyup', 'ArrowLeft');
  key('keydown', 'KeyW'); s = im.poll(); ok(s.speed === 1, 'W held -> speed 1');
  key('keyup', 'KeyW'); key('keydown', 'ArrowDown'); s = im.poll(); ok(s.speed === -1, 'Down held -> speed -1');
  key('keyup', 'ArrowDown'); s = im.poll(); ok(s.speed === 0, 'released -> speed 0');
  key('keydown', 'Space'); key('keyup', 'Space'); s = im.poll(); ok(s.grab === true, 'quick Space tap is not lost between frames');
  s = im.poll(); ok(s.grab === false, 'grab clears on next poll');
  im.resetLane(1); s = im.poll(); ok(s.lane === 1, 'resetLane puts every adapter back to middle');

  const ride = new ST.Ride();
  ride.collectible = { lane: 1, z: 3 };
  ride.update(0.016, { speed: 0, lane: 1, grab: true });
  ok(ride.collected === 1 && ride.events.includes('collect'), 'grab in lane + window collects (+1, chime event)');
  ok(ride.effects.some((e) => e.text === '+1 Lantern!'), 'collect shows "+1 Lantern!" feedback');
  ride.update(0.016, { speed: 0, lane: 1, grab: true });
  ok(ride.collected === 1, 'holding grab does not collect twice');

  const r2 = new ST.Ride(); r2.collectible = { lane: 0, z: 3 };
  r2.update(0.016, { speed: 0, lane: 2, grab: true });
  ok(r2.collected === 0 && r2.events.includes('whiff'), 'wrong lane: no collect, soft hint only');

  const r3 = new ST.Ride(); r3.collectible = { lane: 1, z: -3.9 };
  r3.update(0.1, { speed: 0, lane: 1, grab: false });
  ok(r3.collectible === null && r3.collected === 0, 'missed lantern disappears quietly');
  for (let i = 0; i < 200; i++) r3.update(0.016, { speed: 0, lane: 1, grab: false });
  ok(r3.collectible !== null, 'a new lantern respawns');

  const r4 = new ST.Ride();
  for (let i = 0; i < 60; i++) r4.update(0.016, { speed: -1, lane: 1, grab: false });
  ok(r4.currentSpeed > 0, 'slowest speed still moves forward (never stops)');
}

// ---------------------------------------------------------------------------
// Build 02 checks
const B2 = sandbox(GAME_FILES).ST;
const CRUISE = { speed: 0, lane: 1, grab: false };
function cfg(over) { return Object.assign({}, B2.CONFIG, over || {}); }
// Run the ride for `seconds`. `inputAt(t, ride)` returns the input for each frame.
// `onEvent(name, t)` is called for each event. Returns elapsed time.
function run(ride, seconds, inputAt, onEvent, dt = 1 / 60, active = true) {
  let t = 0;
  while (t < seconds - 1e-9) {
    t += dt;
    ride.update(dt, typeof inputAt === 'function' ? inputAt(t, ride) : (inputAt || CRUISE), active);
    if (onEvent) for (const e of ride.events) onEvent(e, t);
  }
  return t;
}
const isRoute = (e) => e === 'route:cave' || e === 'route:alt';

console.log('--- R6 / R14: config and grab window ---');
{
  ok(!!B2.CONFIG && B2.CONFIG.rideLength === null && B2.CONFIG.tunnelCount === null &&
     B2.CONFIG.collectGoal === null && B2.CONFIG.endCondition === null, 'undecided values are null (not enforced)');
  ok(B2.CONFIG.grabWindow.near === -1 && B2.CONFIG.grabWindow.far === 7, 'grab window keeps Build 01 values (-1..7)');
  const wide = new B2.Ride(cfg()); wide.collectible = { lane: 1, z: 5 };
  wide.update(0.001, { speed: 0, lane: 1, grab: true });
  ok(wide.collected === 1, 'default window: lantern at z=5 is collected');
  const narrow = new B2.Ride(cfg({ grabWindow: { near: -1, far: 3 } })); narrow.collectible = { lane: 1, z: 5 };
  narrow.update(0.001, { speed: 0, lane: 1, grab: true });
  ok(narrow.collected === 0, 'grabWindow.far=3: lantern at z=5 is not collected (config is used)');
}

console.log('--- R5: tunnel timing ---');
{
  const r = new B2.Ride(cfg());
  let first = null;
  run(r, 20, CRUISE, (e, t) => { if (first === null && isRoute(e)) first = t; });
  ok(first !== null && Math.abs(first - 10) <= 0.1, `first arch reaches the cart at ~10 s at cruise (got ${first && first.toFixed(2)} s)`);

  const r2 = new B2.Ride(cfg());
  let openAt = null; const gaps = [];
  run(r2, 300, CRUISE, (e, t) => {
    if (e === 'route:open') openAt = t;
    else if (isRoute(e) && openAt !== null) { gaps.push(t - openAt); openAt = null; }
  });
  ok(gaps.length >= 5 && gaps.every((g) => g >= 15 - 0.1 && g <= 25 + 0.1),
     `next arch arrives 15-25 s after a route ends (${gaps.length} gaps, ${gaps.map((g) => g.toFixed(1)).join(', ')})`);

  const r3 = new B2.Ride(cfg());
  let routeStart = null, routeLen = null;
  run(r3, 40, CRUISE, (e, t) => { if (isRoute(e)) routeStart = t; if (e === 'route:open' && routeLen === null) routeLen = t - routeStart; });
  ok(routeLen !== null && Math.abs(routeLen - 12) <= 0.1, `route lasts ~12 s at cruise (got ${routeLen && routeLen.toFixed(2)} s)`);

  // The cue needs the arch visible for >= 3 s at cruise before it arrives.
  const r4 = new B2.Ride(cfg());
  let archSeen = null, arrive = null;
  run(r4, 20, (t, ride) => { if (archSeen === null && ride.arch) archSeen = t; return CRUISE; }, (e, t) => { if (arrive === null && isRoute(e)) arrive = t; });
  ok(archSeen !== null && arrive - archSeen >= 3, `arch is visible ${(arrive - archSeen).toFixed(1)} s before it arrives (>= 3 s)`);
}

console.log('--- R5: route choice, no penalty ---');
for (const [cartLane, want] of [[0, 'cave'], [2, 'alt'], [1, 'alt']]) {
  const r = new B2.Ride(cfg({ tunnelLane: 0 }));
  const input = { speed: 0, lane: cartLane, grab: false };
  let before = null, after = null;
  run(r, 11, (t, ride) => {
    if (ride.arch && ride.arch.z < 0.6 && before === null) before = { c: ride.collected, s: ride.speedNorm, l: ride.lane };
    return input;
  }, () => { if (after === null) after = { c: r.collected, s: r.speedNorm, l: r.lane, route: r.route }; });
  ok(after && after.route === want, `arch in LEFT lane, cart in lane ${cartLane} -> ${want}`);
  ok(before && after && before.c === after.c && Math.abs(before.s - after.s) < 1e-6 && before.l === after.l,
     `lane ${cartLane}: collected, speed and lane unchanged by the route (no penalty)`);
}

console.log('--- R5: arch stays on screen briefly as the cart passes (drawing only) ---');
{
  const r = new B2.Ride(cfg({ tunnelLane: 0 }));
  let passAtArrival = null, routeAt = null, passGoneAt = null;
  run(r, 12, (t, ride) => {
    if (routeAt !== null && passGoneAt === null && !ride.archPass) passGoneAt = t;
    return { speed: 0, lane: 0, grab: false };
  }, (e, t) => { if (isRoute(e) && routeAt === null) { routeAt = t; passAtArrival = r.archPass && { ...r.archPass }; } });
  ok(passAtArrival && passAtArrival.lane === 0 && passAtArrival.route === 'cave' && r.arch === null,
     'on arrival the arch is handed to archPass (lane and route kept); gameplay arch is cleared');
  const held = passGoneAt - routeAt;
  ok(held > 0.5 && held < 0.75, `archPass lasts about 0.6 s, then clears (${held.toFixed(2)} s)`);
}

console.log('--- Dec 4: side view on the waterfall route ---');
{
  const r = new B2.Ride(cfg({ tunnelLane: 0 }));
  r.sideAllowed = true;
  const ev = [];
  run(r, 25, { speed: 0, lane: 2, grab: false }, (e, t) => { if (e === 'route:alt' || e.indexOf('side:') === 0 || e === 'route:open') ev.push(e + '@' + t.toFixed(1)); });
  const names = ev.map((s) => s.split('@')[0]).join(',');
  ok(names.startsWith('route:alt,side:on,side:off,route:open'), 'taking the waterfall route turns to the side view for the middle of it, then back (' + ev.join(' ') + ')');
  const c = new B2.Ride(cfg({ tunnelLane: 0 }));
  run(c, 25, { speed: 0, lane: 0, grab: false }, (e) => { if (e.indexOf('side:') === 0) ev.push('cave-' + e); });
  ok(!ev.some((s) => s.indexOf('cave-') === 0), 'the tunnel (cave) route never turns to the side');
  const s = new B2.Ride(cfg({ tunnelLane: 0 }));
  s.sideAllowed = true;
  run(s, 14, { speed: 0, lane: 2, grab: false });
  const n = s.collected;
  s.pickups = [{ type: 'gem', color: 'blue', kind: null, lane: 0, z: 1, routeKey: false }];
  s.update(1 / 60, { speed: 0, lane: 2, grab: false });
  ok(s.sideView && s.collected === n + 1, 'in the side view a pickup reaching the cart is collected, whatever its lane (no lanes to see)');
  const off = new B2.Ride(cfg({ tunnelLane: 0 }));
  run(off, 25, { speed: 0, lane: 2, grab: false });
  ok(off.sideBlend === 0, 'without the side-view art loaded (sideAllowed false), the ride stays forward');
}

console.log('--- R5.4: routes are not dead zones ---');
for (const route of ['cave', 'alt']) {
  const r = new B2.Ride(cfg({ tunnelLane: 0 }));
  run(r, 11, { speed: 0, lane: route === 'cave' ? 0 : 2, grab: false });
  ok(r.route === route, `reached the ${route} route`);
  const lane = r.lane;
  r.collectible = { lane, z: 3 }; const n = r.collected;
  r.update(1 / 60, { speed: 0, lane, grab: true });
  ok(r.collected === n + 1, `a lantern can be collected on the ${route} route`);
  r.update(1 / 60, { speed: 0, lane: 1, grab: false });
  ok(r.lane === 1 && r.route === route, `lane changes still work on the ${route} route`);
}

console.log('--- R5.5 / R8: fade timing ---');
{
  const r = new B2.Ride(cfg({ tunnelLane: 1 }));
  const fast = { speed: 1, lane: 1, grab: false };
  let arrivedAt = null, at04 = null, at07 = null;
  run(r, 12, (t, ride) => {
    if (arrivedAt !== null && at04 === null && t - arrivedAt >= 0.4) at04 = ride.caveBlend;
    if (arrivedAt !== null && at07 === null && t - arrivedAt >= 0.7) at07 = ride.caveBlend;
    return fast;
  }, (e, t) => { if (e === 'route:cave' && arrivedAt === null) arrivedAt = t; });
  ok(at04 !== null && at04 < 1, `at top speed, cave fade not finished after 0.4 s (blend ${at04 && at04.toFixed(2)})`);
  ok(at07 === 1, 'at top speed, cave fade finished by 0.7 s');
  const clamped = sandbox(GAME_FILES, { fadeSec: 0.1 }).ST;
  ok(clamped.CONFIG.fadeSec === 0.5, 'a user override of fadeSec 0.1 is clamped to 0.5 s');
}

console.log('--- R6: config is respected ---');
{
  let n = 0;
  const off = new B2.Ride(cfg({ tunnelEnabled: false }));
  run(off, 300, CRUISE, (e) => { if (isRoute(e)) n++; }, 1 / 30);
  ok(n === 0 && off.arch === null, 'tunnelEnabled:false -> no tunnel in 5 minutes');

  n = 0;
  const two = new B2.Ride(cfg({ tunnelCount: 2 }));
  run(two, 600, CRUISE, (e) => { if (isRoute(e)) n++; }, 1 / 30);
  ok(n === 2, `tunnelCount:2 -> exactly 2 tunnels in 10 minutes (got ${n})`);

  n = 0;
  const forever = new B2.Ride(cfg());
  const d0 = forever.distance;
  run(forever, 600, CRUISE, (e) => { if (isRoute(e)) n++; }, 1 / 30);
  ok(n >= 15 && forever.distance > d0 + 600 * 8 * 0.99 && forever.ended === undefined,
     `nulls -> ride keeps going for 10 minutes, unlimited tunnels (${n} tunnels)`);

  n = 0;
  const menu = new B2.Ride(cfg());
  run(menu, 120, CRUISE, (e) => { if (isRoute(e)) n++; }, 1 / 30, false);
  ok(n === 0 && menu.arch === null, 'behind menus (active=false) no tunnel ever appears');
}

console.log('--- Property-style sweep: 200 seeds x 3 minutes, random inputs ---');
{
  let bad = [];
  for (let seed = 1; seed <= 200 && bad.length < 5; seed++) {
    const r = new B2.Ride(cfg({ seed }));
    const pick = B2.makeRng(seed * 7919);
    let input = { speed: 0, lane: 1, grab: false }, last = 0, lastCollected = 0, inRouteSince = null;
    const dt = 1 / 30;
    for (let t = dt; t <= 180; t += dt) {
      if (t - last > 0.4) { last = t; input = { speed: Math.round(pick() * 2) - 1, lane: Math.floor(pick() * 3), grab: pick() < 0.3 }; }
      r.update(dt, input, true);
      if (r.laneVis < -1e-9 || r.laneVis > 2 + 1e-9) bad.push(`seed ${seed}: laneVis ${r.laneVis}`);
      if (r.collected < lastCollected) bad.push(`seed ${seed}: collected went down`);
      lastCollected = r.collected;
      if (r.caveBlend < 0 || r.caveBlend > 1 || r.altBlend < 0 || r.altBlend > 1) bad.push(`seed ${seed}: blend out of range`);
      if (r.arch && (r.arch.z > 70 || r.arch.lane < 0 || r.arch.lane > 2)) bad.push(`seed ${seed}: bad arch ${JSON.stringify(r.arch)}`);
      if (r.route !== 'open') { if (inRouteSince === null) inRouteSince = t; if (t - inRouteSince > 12 / 0.25 + 1) bad.push(`seed ${seed}: route never returned to open`); }
      else inRouteSince = null;
      if (bad.length >= 5) break;
    }
  }
  ok(bad.length === 0, 'every frame: lane in 0..2, collected never drops, blends in 0..1, arch valid, route always returns to open' + (bad.length ? ' -> ' + bad.join('; ') : ''));
}

console.log('--- R4: scenery placement ---');
{
  const S = sandbox(['src/game/rng.js', 'src/game/scenery.js']).ST;
  const a = S.Scenery.build(1), b = S.Scenery.build(1);
  const all = a.main.concat(a.alt);
  ok(JSON.stringify(a) === JSON.stringify(b), 'same seed -> identical scenery (deterministic)');
  const intruders = all.filter((it) => (it.flip ? it.lane < 2.55 : it.lane > -0.55));
  ok(intruders.length === 0, 'no scenery inner edge inside the lane area (-0.55..2.55)' + (intruders.length ? ' -> ' + JSON.stringify(intruders[0]) : ''));
  const need = ['lamp', 'fence', 'tree', 'bush', 'flowers', 'rocks'];
  ok(need.every((k) => a.main.some((it) => it.key === k)), 'main scenery includes lamp, fence, tree, bush, flowers, rocks');
  ok(a.main.some((it) => it.key === 'lamp' && it.flip) && a.main.some((it) => it.key === 'lamp' && !it.flip), 'lamp posts on both sides, right side mirrored');
  ok(['waterfall', 'splash', 'cliffWide', 'cliffTall', 'treeMoon'].every((k) => a.alt.some((it) => it.key === k)), 'alternate route uses waterfall, splash, cliffs, moon tree');
  ok(all.every((it) => it.z0 >= 0 && it.z0 < a.period + 8), 'every item sits within the repeating stretch');
}

console.log('--- Determinism ---');
{
  const lanes = (seed) => { const r = new B2.Ride(cfg({ seed })); const out = []; let had = false;
    run(r, 300, (t, ride) => { if (ride.arch && !had) { out.push(ride.arch.lane); had = true; } if (!ride.arch) had = false; return CRUISE; }, null, 1 / 30);
    return out.join(''); };
  const a = lanes(7), b = lanes(7), c = lanes(8);
  ok(a.length >= 5 && a === b, `same seed -> same arch lanes (${a})`);
  ok(a !== c, `different seed -> different arch lanes (${c})`);
}

// ---------------------------------------------------------------------------
// Build 02 part 2: lanterns, keys and gems
console.log('--- P2: each pickup type is collected and counted separately ---');
{
  const cases = [['lantern', null, '+1 Lantern!'], ['key', null, '+1 Key!'], ['gem', 'pink', '+1 Gem!'], ['gem', 'blue', '+1 Gem!']];
  for (const [type, color, text] of cases) {
    const r = new B2.Ride(cfg());
    r.pickups = [{ type, color, lane: 1, z: 3, routeKey: false }];
    r.update(1 / 60, { speed: 0, lane: 1, grab: true });
    const counted = type === 'gem' ? r.counts.gem[color] === 1 && r.counts.lantern === 0 && r.counts.key === 0
      : r.counts[type] === 1 && Object.values(r.counts.gem).every((v) => v === 0) && r.counts[type === 'key' ? 'lantern' : 'key'] === 0;
    ok(counted && r.collected === 1, `${type}${color ? ' (' + color + ')' : ''}: counted on its own`);
    ok(r.events.includes('collect') && r.events.includes('collect:' + type) && (type !== 'gem' || r.events.includes('collect:gem:' + color)),
       `${type}${color ? ' (' + color + ')' : ''}: collect events fired`);
    ok(r.effects.some((e) => e.text === text), `${type}: shows "${text}"`);
  }
  // Nearest in lane is taken first when two are in the window... which the lane gap makes impossible in play.
  const r = new B2.Ride(cfg());
  r.pickups = [{ type: 'gem', color: 'gold', lane: 1, z: 6, routeKey: false }, { type: 'key', color: null, lane: 1, z: 2, routeKey: false }];
  r.update(1 / 60, { speed: 0, lane: 1, grab: true });
  ok(r.counts.key === 1 && r.pickups.length === 1, 'two in reach (test only): the nearer one is collected, only one per press');
}

console.log('--- P3.1: spawn mix matches the config ---');
{
  const r = new B2.Ride(cfg());
  const n = { lantern: 0, gem: 0, key: 0 }, col = { blue: 0, gold: 0, pink: 0, purple: 0, star: 0 };
  for (let i = 0; i < 10000; i++) {
    const t = r._pickType(); n[t]++;
    if (t === 'gem') { r.pickups = []; r._spawn('gem', false); col[r.pickups[0].color]++; }
  }
  const w = B2.CONFIG.pickups.weights;
  const within = (k) => Math.abs(n[k] / 10000 - w[k]) <= 0.03;
  ok(within('lantern') && within('gem') && within('key'),
     `10,000 spawns within ±3% of config (lantern ${(n.lantern / 100).toFixed(1)}%, gem ${(n.gem / 100).toFixed(1)}%, key ${(n.key / 100).toFixed(1)}%)`);
  const gems = n.gem, share = 1 / B2.CONFIG.pickups.gemColors.length;
  ok(Object.values(col).every((v) => Math.abs(v / gems - share) <= 0.03),
     `gem colours even within ±3% (${Object.entries(col).map(([k, v]) => k + ' ' + (100 * v / gems).toFixed(1) + '%').join(', ')})`);
  const sum = w.lantern + w.gem + w.key;
  ok(Math.abs(sum - 1) < 1e-9, 'config weights add up to 1');
  const odd = sandbox(GAME_FILES, { pickups: { weights: { lantern: 2, gem: 1, key: 1 } } }).ST.CONFIG.pickups.weights;
  ok(Math.abs(odd.lantern - 0.5) < 1e-9 && Math.abs(odd.key - 0.25) < 1e-9, 'user weights are normalised (2:1:1 -> 50/25/25)');
}

console.log('--- Dec 1: new art: all 9 lantern kinds, 5 gem colours, swapped gem files mapped by picture ---');
{
  const kinds = B2.CONFIG.pickups.lanternKinds;
  ok(kinds.length === 9 && new Set(kinds).size === 9, `9 lantern kinds configured (${kinds.join(', ')})`);
  const r = new B2.Ride(cfg()), seen = {};
  for (let i = 0; i < 9000; i++) { r.pickups = []; r._spawn('lantern', false); const k = r.pickups[0].kind; seen[k] = (seen[k] || 0) + 1; }
  ok(kinds.every((k) => Math.abs(seen[k] / 9000 - 1 / 9) <= 0.03), 'every lantern kind shows up, evenly within ±3%');
  r.pickups = [{ type: 'lantern', color: null, kind: 'moonBlue', lane: 1, z: 3, routeKey: false }];
  r.update(1 / 60, { speed: 0, lane: 1, grab: true });
  ok(r.counts.lantern === 1, 'any lantern kind counts as one lantern');
  const s = new B2.Ride(cfg());
  s.pickups = [{ type: 'gem', color: 'star', kind: null, lane: 1, z: 3, routeKey: false }];
  s.update(1 / 60, { speed: 0, lane: 1, grab: true });
  ok(s.counts.gem.star === 1 && s.events.includes('collect:gem:star'), 'the rare star gem is collected and counted');
  const I = sandbox(['src/game/inventory.js']).ST;
  const m = new Map(), inv = I.makeInventory({ getItem: (k) => m.get(k) || null, setItem: (k, v) => m.set(k, v) });
  inv.load(); inv.add('gem', 'star');
  ok(I.makeInventory({ getItem: (k) => m.get(k) || null, setItem() {} }).load().gem.star === 1, 'star gems are saved too');

  const A = sandbox(['src/game/assets.js']).ST.MANIFEST;
  ok(A.pickups.gemPink === 'assets/gems/gem-rare-star.png' && A.pickups.gemStar === 'assets/gems/gem-pink-heart.png',
     'swapped gem files mapped by picture: pink heart <- gem-rare-star.png, star <- gem-pink-heart.png');
  const paths = Object.values(A.pickups).filter(Boolean).concat([A.music.title]);
  const missing = paths.filter((p) => !fs.existsSync(path.join(ROOT, p)));
  ok(missing.length === 0, `every pickup picture and the main theme exist on disk (${paths.length} files)` + (missing.length ? ' -> missing: ' + missing.join(', ') : ''));
  const bg = Object.values(A.backgrounds || {});
  ok(bg.length === 4 && bg.every((p) => fs.existsSync(path.join(ROOT, p))) && !Object.values(A.core).some((p) => bg.includes(p)),
     'the four 12/1 background layers are listed, exist, and are not in the pre-Start core group');
  const old = paths.filter((p) => p.indexOf('assets/temp/') === 0 || /-2\.png$/.test(p));
  ok(old.length === 0, 'no superseded art (assets/temp lanterns, -2 gems) is used for pickups');
}

console.log('--- P3.2: one guaranteed key on every cave and every waterfall route ---');
for (const [route, lane] of [['cave', 0], ['alt', 2]]) {
  let routes = 0, keysPerRoute = [], current = 0, inRoute = false;
  const r = new B2.Ride(cfg({ tunnelLane: 0 }));
  run(r, 600, { speed: 0, lane, grab: false }, (e) => {
    if (e === 'route:' + route) { inRoute = true; current = 0; }
    else if (e === 'spawn:routeKey' && inRoute) current++;
    else if (e === 'route:open' && inRoute) { inRoute = false; routes++; keysPerRoute.push(current); }
  }, 1 / 30);
  ok(routes >= 10 && keysPerRoute.every((k) => k === 1), `${route}: ${routes} routes, each offered exactly one key (${keysPerRoute.join(',')})`);
}
{
  // The route key really reaches the cart while still on the route, so it can be grabbed there.
  const r = new B2.Ride(cfg({ tunnelLane: 0 }));
  let routeAtArrival = null;
  run(r, 40, (t, ride) => {
    const k = ride.pickups.find((p) => p.routeKey);
    if (k && routeAtArrival === null && k.z <= 3) routeAtArrival = ride.route;
    return { speed: 0, lane: 0, grab: false };
  }, null, 1 / 60);
  ok(routeAtArrival === 'cave', `the route key reaches the cart while still in the cave (route was "${routeAtArrival}")`);
}

console.log('--- P2.5: lane gap sweep, 200 seeds x 3 minutes ---');
{
  const bad = [];
  const gap = B2.CONFIG.pickups.minLaneGap;
  for (let seed = 1; seed <= 200 && bad.length < 3; seed++) {
    const r = new B2.Ride(cfg({ seed }));
    const pick = B2.makeRng(seed * 31 + 5);
    let input = { speed: 0, lane: 1, grab: false }, last = 0;
    for (let t = 1 / 30; t <= 180; t += 1 / 30) {
      if (t - last > 0.4) { last = t; input = { speed: Math.round(pick() * 2) - 1, lane: Math.floor(pick() * 3), grab: pick() < 0.3 }; }
      r.update(1 / 30, input, true);
      for (let lane = 0; lane < 3; lane++) {
        const zs = r.pickups.filter((p) => p.lane === lane).map((p) => p.z).sort((a, b) => a - b);
        for (let i = 1; i < zs.length; i++) if (zs[i] - zs[i - 1] < gap - 1e-6) bad.push(`seed ${seed} t=${t.toFixed(1)} lane ${lane}`);
        const inReach = r.pickups.filter((p) => p.lane === lane && r.inWindow(p)).length;
        if (inReach > 1) bad.push(`seed ${seed}: ${inReach} in reach in lane ${lane}`);
      }
      if (bad.length >= 3) break;
    }
  }
  ok(bad.length === 0, `never two pickups in one lane closer than ${gap}, never two in reach at once` + (bad.length ? ' -> ' + bad.join('; ') : ''));
}

console.log('--- P3.3: missing a pickup has no penalty ---');
{
  for (const type of ['lantern', 'key', 'gem']) {
    const r = new B2.Ride(cfg({ tunnelEnabled: false }));
    r.pickups = [{ type, color: type === 'gem' ? 'gold' : null, lane: 2, z: 3, routeKey: false }];
    r.respawnIn = 99;
    const before = JSON.stringify(r.counts);
    run(r, 2, { speed: 0, lane: 0, grab: false });
    ok(r.pickups.length === 0 && JSON.stringify(r.counts) === before && r.lane === 0 && Math.abs(r.speedNorm) < 1e-6,
       `missed ${type}: gone quietly, counts, lane and speed unchanged`);
  }
}

console.log('--- P5: saved inventory ---');
{
  const I = sandbox(['src/game/inventory.js']).ST;
  const fake = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), _m: m }; };

  const store = fake();
  const a = I.makeInventory(store); a.load();
  a.add('lantern'); a.add('lantern'); a.add('key'); a.add('gem', 'pink'); a.add('gem', 'blue'); a.add('gem', 'nope'); a.add('banana');
  const b = I.makeInventory(store); const t = b.load();
  ok(t.lantern === 2 && t.key === 1 && t.gem.pink === 1 && t.gem.blue === 1 && t.gemTotal === 2 && b.savedOk,
     'counts survive a reload (2 lanterns, 1 key, 2 gems); unknown types and colours are ignored');

  b.clear();
  const c = I.makeInventory(store).load();
  ok(c.lantern === 0 && c.key === 0 && c.gemTotal === 0, 'clear empties the saved counts');

  const bad = fake(); bad.setItem(I.INVENTORY_KEY, '{not json');
  let threw = false, d;
  try { d = I.makeInventory(bad); d.load(); } catch (_) { threw = true; }
  ok(!threw && d.totals().lantern === 0, 'corrupt saved data resets to zeros without an error');

  const wrong = fake(); wrong.setItem(I.INVENTORY_KEY, JSON.stringify({ v: 1, lantern: -5, key: 'lots', gem: { pink: 3.7 } }));
  const e = I.makeInventory(wrong).load();
  ok(e.lantern === 0 && e.key === 0 && e.gem.pink === 3, 'bad values are cleaned (negative -> 0, text -> 0, 3.7 -> 3)');

  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  let threw2 = false; const f = I.makeInventory(blocked);
  try { f.load(); f.add('key'); f.add('key'); } catch (_) { threw2 = true; }
  ok(!threw2 && f.totals().key === 2 && f.savedOk === false, 'storage blocked: no error, counts kept for this visit, savedOk is false');

  const none = I.makeInventory(null); none.load(); none.add('lantern');
  ok(none.totals().lantern === 1 && none.savedOk === false, 'no storage at all: counts kept for this visit');
}

// ---------------------------------------------------------------------------
// GitHub Pages is case-sensitive; Windows is not. Check every path the game loads matches the real file name exactly.
console.log('--- Paths match real file names exactly (for GitHub Pages) ---');
{
  function existsExact(rel) {
    let dir = ROOT;
    for (const part of rel.split('/')) {
      let names;
      try { names = fs.readdirSync(dir); } catch (_) { return false; }
      if (!names.includes(part)) return false;
      dir = path.join(dir, part);
    }
    return true;
  }
  const M = sandbox(['src/game/assets.js']).ST.MANIFEST;
  const paths = [];
  for (const [group, v] of Object.entries(M)) {
    if (group === 'cart') { if (v.body) paths.push(v.body); (v.passengers || []).forEach((p) => p && paths.push(p)); continue; }
    for (const p of Object.values(v)) if (typeof p === 'string') paths.push(p);
  }
  for (const page of ['index.html', 'input-lab.html', 'board-lab.html']) {
    const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
    for (const m of html.matchAll(/(?:src|href|poster)="([^"#?:]+\.(?:js|css|png|jpg|mp3|mp4))"/g)) paths.push(m[1]);
  }
  const bad = [...new Set(paths)].filter((p) => !existsExact(p));
  ok(bad.length === 0, `all ${new Set(paths).size} loaded paths match a real file, letter for letter` + (bad.length ? ' -> ' + bad.join(', ') : ''));
  const theme = path.join(ROOT, M.music.title);
  const head = fs.readFileSync(theme).subarray(0, 3);
  const isMp3 = head.toString('latin1') === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0);
  ok(isMp3 && fs.statSync(theme).size > 100000, `main theme is a real MP3 file (${fs.statSync(theme).size} bytes, starts with ${head.toString('hex')})`);
}

// ---------------------------------------------------------------------------
// Board Lab (Build 03 investigation): the pure Wii Balance Board helpers, checked with made-up numbers.
console.log('--- Board Lab: Wii Balance Board message helpers ---');
{
  const W = sandbox(['src/input/wii-board.js']).ST.WiiBoard;
  const wr = Array.from(W.writeReport(0xa400f0, [0x55]));
  ok(wr.length === 21 && wr.slice(0, 6).join(',') === [4, 0xa4, 0x00, 0xf0, 1, 0x55].join(',') && wr.slice(6).every((b) => b === 0),
     'write message: register flag, 3-byte address, size 1, the byte, then zero padding to 21 bytes');
  ok(Array.from(W.readReport(0xa40024, 24)).join(',') === [4, 0xa4, 0x00, 0x24, 0, 24].join(','),
     'read message: register flag, 3-byte address, 2-byte size');
  const rd = W.parseRead(new Uint8Array([0, 0, 0xf0, 0x00, 0x24].concat(Array.from({ length: 16 }, (_, i) => i))));
  ok(rd.size === 16 && rd.error === 0 && rd.offset === 0x24 && rd.bytes[15] === 15, 'read reply: size 16, no error, offset 0x24, data bytes');
  // Calibration: every sensor reads 1000 at 0 kg, 3000 at 17 kg, 5000 at 34 kg.
  const be = (n) => [n >> 8, n & 0xff];
  const calBytes = [].concat(...[1000, 3000, 5000].map((v) => [].concat(be(v), be(v), be(v), be(v))));
  const cal = W.parseCalibration(calBytes);
  ok(cal.length === 3 && cal[0].every((v) => v === 1000) && cal[1][2] === 3000 && cal[2][3] === 5000, 'calibration bytes -> 0/17/34 kg rows of 4 sensors');
  ok(Math.abs(W.sensorKg(1000, cal, 0)) < 1e-9 && Math.abs(W.sensorKg(2000, cal, 1) - 8.5) < 1e-9 && Math.abs(W.sensorKg(4000, cal, 2) - 25.5) < 1e-9,
     'sensor kg: 1000 -> 0, 2000 -> 8.5 (between 0 and 17), 4000 -> 25.5 (between 17 and 34)');
  ok(W.parseSensors([0x0b, 0xb8, 0, 1, 0x13, 0x88, 0xff, 0xff]).join(',') === '3000,1,5000,65535', 'sensor bytes are read big-endian in TR, BR, TL, BL order');
  const right = W.balance([10, 10, 0, 0], 3), front = W.balance([10, 0, 10, 0], 3), empty = W.balance([0.5, 0.5, 0.5, 0.5], 3);
  ok(right.x === 1 && right.y === 0 && front.y === 1 && front.x === 0 && right.total === 20,
     'weight all on the right -> x = 1; all on the top -> y = 1; total adds the corners');
  ok(!empty.inUse && empty.x === 0 && empty.y === 0, 'under 3 kg counts as nobody on the board (centre 0, 0)');
  ok(W.sameId([0, 0, 0xa4, 0x20, 0x04, 0x02]) && !W.sameId([0, 0, 0xa4, 0x20, 0x01, 0x01]), 'balance board id recognised; another extension id is not');
}

// ---------------------------------------------------------------------------
// Build 03: Balance Board mapper, replay of the Director's real recordings, adapter, auto-grab.
console.log('--- Build 03: board mapper (made-up readings) ---');
{
  const S = sandbox(['src/input/input-interface.js', 'src/input/board.js']).ST;
  const m = S.makeBoardMapper({ smoothSec: 0 });
  const at = (x, y, total = 15) => ({ x, y, total });
  // Sit-comfortably step: 3 s of readings at (0.3, -0.4) becomes the resting position.
  m.beginCentring();
  let t = 0, out;
  for (; t < 3.05; t += 0.01) out = m.feed(at(0.3, -0.4), t);
  ok(!m.isCentring && Math.abs(m.centre.x - 0.3) < 1e-9 && Math.abs(m.centre.y + 0.4) < 1e-9, 'sit-comfortably: 3 s of readings becomes the resting position');
  out = m.feed(at(0.35, -0.35), t += 0.01);
  ok(out.speed === 0 && out.step === 0, 'small shifts from rest (0.05) = cruise, no lane change');
  out = m.feed(at(0.3, 0.05), t += 0.01);
  ok(Math.abs(out.speed - 1) < 1e-9, 'toes 0.45 from rest = full faster');
  out = m.feed(at(0.3, -0.85), t += 0.01);
  ok(Math.abs(out.speed + 1) < 1e-9, 'heels 0.45 from rest = full slower');
  out = m.feed(at(0.3, -0.125), t += 0.01);
  ok(Math.abs(out.speed - 0.5) < 1e-9, `toes halfway between 0.10 and 0.45 (0.275 from rest) = half speed (${out.speed.toFixed(2)})`);
  m.feed(at(0.3, -0.4), t += 0.01);
  const steps = [];
  for (let i = 0; i < 100; i++) steps.push(m.feed(at(0.6, -0.4), t += 0.01).step); // hold a right lean for 1 s
  ok(steps.filter((s) => s === 1).length === 1 && !steps.includes(-1), 'holding a right lean steps exactly one lane');
  steps.length = 0;
  for (let i = 0; i < 20; i++) steps.push(m.feed(at(0.45, -0.4), t += 0.01).step); // ease back to 0.15 from rest (not re-armed)
  for (let i = 0; i < 20; i++) steps.push(m.feed(at(0.6, -0.4), t += 0.01).step);
  ok(steps.every((s) => s === 0), 'no second step until the lean comes back near the middle');
  m.feed(at(0.3, -0.4), t += 0.01);
  ok(m.feed(at(0.0, -0.4), t += 0.01).step === -1, 'back to the middle re-arms; a left lean then steps left');
  out = m.feed(at(0.0, -0.4, 1), t += 0.01);
  ok(!out.onBoard && out.speed === 0 && out.step === 0, 'under 3 kg (feet off): nothing happens');
  const f = S.makeBoardMapper({ smoothSec: 0, flipX: true }); f.setCentre({ x: 0, y: 0 });
  ok(f.feed(at(0.5, 0), 0).step === -1, 'flipX swaps left and right');
  const n = S.makeBoardMapper({}); n.setCentre(null);
  ok(n.feed(at(0.5, 0.5), 0).speed === 0, 'before the sit-comfortably step, the board does nothing');
}

console.log('--- Build 03: replay of the Director\'s Dec 1 recordings 3 and 4 ---');
for (const name of ['2026-12-01-board-test-3.json', '2026-12-01-board-test-4.json']) {
  const file = path.join(ROOT, 'docs', 'board-tests', name);
  if (!fs.existsSync(file)) { ok(false, `${name} exists`); continue; }
  const S = sandbox(['src/input/input-interface.js', 'src/game/config.js', 'src/input/board.js']).ST;
  const rows = JSON.parse(fs.readFileSync(file, 'utf8')).rows;
  const m = S.makeBoardMapper(S.CONFIG.board);
  m.beginCentring();
  const byPhase = { still: [], left: [], right: [], toes: [], heels: [] };
  const phase = (t) => (t < 3 ? 'still' : t < 6 ? 'left' : t < 9 ? 'right' : t < 12 ? 'toes' : 'heels');
  let lane = 1; const lanes = [];
  for (const r of rows) {
    const o = m.feed({ x: r.x, y: r.y, total: r.total }, r.t);
    if (o.step) { lane = Math.min(2, Math.max(0, lane + o.step)); lanes.push(`${phase(r.t)}:${lane}`); }
    if (r.t % 3 >= 1) byPhase[phase(r.t)].push(o.speed);
  }
  const avg = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
  const stepsIn = (p) => lanes.filter((s) => s.startsWith(p + ':'));
  ok(stepsIn('still').length === 0, `${name}: sitting still never changes lane`);
  ok(stepsIn('left').length >= 1 && stepsIn('left')[0] === 'left:0', `${name}: lean left -> left lane (${stepsIn('left').join(' ') || 'none'})`);
  const rightSteps = stepsIn('right');
  ok(rightSteps.length >= 1 && Number(rightSteps[rightSteps.length - 1].split(':')[1]) >= 1,
     `${name}: lean right moves back toward the right (${rightSteps.join(' ') || 'none'})`);
  ok(avg(byPhase.toes) > 0.7 && avg(byPhase.heels) < -0.7, `${name}: toes = faster (${avg(byPhase.toes).toFixed(2)}), heels = slower (${avg(byPhase.heels).toFixed(2)})`);
  ok(Math.abs(avg(byPhase.still)) < 0.05, `${name}: sitting still = cruise (${avg(byPhase.still).toFixed(3)})`);
  console.log('    lane changes: ' + lanes.join(', '));
}

console.log('--- Dec 4: board calibration (settle, resting weight, corner presses from the recordings) ---');
{
  const S = sandbox(['src/input/input-interface.js', 'src/game/config.js', 'src/input/board.js', 'src/input/rhythm-pads.js']).ST;
  // Re-centring while still leaning toward the keyboard: the first part of the step is ignored.
  const m = S.makeBoardMapper(Object.assign({}, S.CONFIG.board, { smoothSec: 0 }));
  m.beginCentring();
  for (let t = 0; t < 3.05; t += 0.01) m.feed({ x: t < 1 ? 0.5 : 0.1, y: t < 1 ? 0.4 : -0.3, total: 9 }, t);
  ok(!m.isCentring && Math.abs(m.centre.x - 0.1) < 0.02 && Math.abs(m.centre.y + 0.3) < 0.02,
     `re-centre ignores the first second (reaching for C or the button): rest ${m.centre.x.toFixed(2)}, ${m.centre.y.toFixed(2)}`);
  ok(Math.abs(m.centre.kg - 9) < 1e-6, 'the resting weight is kept from the centring step');
  const d = S.makeCornerDetector({ pressOn: 0.12, pressOff: 0.06 });
  const seq = [[0, 0, 0, 0], [0.2, 0, 0, 0], [0.25, 0, 0, 0], [0.03, 0, 0, 0], [0.2, 0, 0, 0], [0.2, 0, 0.3, 0]].map((g) => d.feed(g).press);
  ok(seq.join() === '-1,3,-1,-1,3,0', 'corner rule: one press per push, re-armed after letting go; a stronger corner presses straight away (' + seq.join() + ')');

  // The Director's seated recordings (rows have per-corner kg). 0-3 s centring, 3-6 left, 6-9 right, 9-12 toes, 12-15 heels.
  const PH = (t) => (t < 3 ? 'still' : t < 6 ? 'left' : t < 9 ? 'right' : t < 12 ? 'toes' : 'heels');
  function replay(rows, kgScale) {
    const mm = S.makeBoardMapper(S.CONFIG.board), dd = S.makeCornerDetector({ pressOn: S.CONFIG.rhythm.cornerPressOn, pressOff: S.CONFIG.rhythm.cornerPressOff });
    mm.beginCentring();
    const presses = [];
    for (const r of rows) {
      if (!r.kg) continue;
      const kg = r.kg.map((k) => k * kgScale);
      const o = mm.feed({ x: r.x, y: r.y, total: r.total * kgScale, kg }, r.t);
      const p = dd.feed(o.gain).press;
      if (p >= 0) presses.push(PH(r.t) + ':' + p);
    }
    return { presses, kg: mm.centre && mm.centre.kg };
  }
  for (const name of ['2026-12-01-board-test-3.json', '2026-12-01-board-test-4.json']) {
    const file = path.join(ROOT, 'docs', 'board-tests', name);
    if (!fs.existsSync(file)) { ok(false, name + ' exists'); continue; }
    const rows = JSON.parse(fs.readFileSync(file, 'utf8')).rows;
    if (!rows.some((r) => r.kg)) { console.log('    ' + name + ': no per-corner kg in this file, skipped'); continue; }
    const a = replay(rows, 1), light = replay(rows, 0.75);
    const has = (ph, lanes) => a.presses.some((s) => s.startsWith(ph + ':') && lanes.includes(Number(s.split(':')[1])));
    console.log(`    ${name}: resting ${a.kg && a.kg.toFixed(1)} kg, presses ${a.presses.join(' ')}`);
    ok(!a.presses.some((s) => s.startsWith('still:')), `${name}: sitting still presses nothing`);
    ok(has('toes', [0, 3]), `${name}: pushing with the toes presses a toes floorboard`);
    ok(has('heels', [1, 2]), `${name}: pushing with the heels presses a heel floorboard`);
    ok(light.presses.join() === a.presses.join(), `${name}: the same presses with 25% lighter feet (threshold follows the resting weight)`);
  }
}

console.log('--- Dec 1: still scenery and the approved cart ---');
{
  const src = fs.readFileSync(path.join(ROOT, 'src/game/render.js'), 'utf8');
  const sceneryFn = src.slice(src.indexOf('_scenery(ride) {'), src.indexOf('// Tunnel arch approaching'));
  ok(sceneryFn.length > 0 && /ride\.distance/.test(sceneryFn), 'side scenery moves past the cart with the track (Director, Dec 1: "the scenery needs to move")');
  const M = sandbox(['src/game/assets.js']).ST.MANIFEST;
  ok(M.cart.body === 'assets/approved-2026-11-29/cart/cart-rear-empty.png' && M.cart.passengers[0] === 'assets/track-world/librarian-v2/cat-rear-sit.png',
     'the approved rear-view cart is used, with Cat Girl behind the seat-back');
}

console.log('--- Build 03: auto-grab for board players ---');
{
  const r = new B2.Ride(cfg({ tunnelEnabled: false }));
  r.pickups = [{ type: 'lantern', kind: 'lit', color: null, lane: 1, z: 6, routeKey: false }];
  r.respawnIn = 99;
  r.autoGrab = true;
  run(r, 2, { speed: 0, lane: 1, grab: false });
  ok(r.counts.lantern === 1 && !r.events.includes('whiff'), 'auto-grab on: a lantern in your lane is collected with no press');
  const k = new B2.Ride(cfg({ tunnelEnabled: false }));
  k.pickups = [{ type: 'lantern', kind: 'lit', color: null, lane: 1, z: 6, routeKey: false }];
  k.respawnIn = 99;
  run(k, 2, { speed: 0, lane: 1, grab: false });
  ok(k.counts.lantern === 0 && k.autoGrab === false, 'auto-grab off (keyboard and touch rides): nothing is collected without a press');
  const o = new B2.Ride(cfg({ tunnelEnabled: false }));
  o.pickups = [{ type: 'gem', kind: null, color: 'blue', lane: 2, z: 6, routeKey: false }];
  o.respawnIn = 99; o.autoGrab = true;
  run(o, 2, { speed: 0, lane: 1, grab: false });
  ok(o.collected === 0, 'auto-grab only collects in your own lane');
}

console.log('--- Build 04: Rhythm Ride ---');
{
  const R = sandbox(['src/game/beatmaps-data.js', 'src/game/rhythm.js', 'src/input/rhythm-pads.js']).ST;
  const B = R.BEATMAPS;
  // The copied note times match the beat maps exactly (no hand edits).
  // Dec 2 music update: country for the_entertainer and frog_legs_rag, K-pop for maple_leaf_rag (22 versions in all).
  const third = { the_entertainer: 'country', maple_leaf_rag: 'kpop', frog_legs_rag: 'country' };
  const keys = ['main-theme'].concat(...['the_entertainer', 'maple_leaf_rag', 'frog_legs_rag'].map((s) => ['piano', 'organ', 'swing', 'rock', 'pop', 'electro_swing', third[s]].map((v) => s + '/' + v)));
  const wrong = keys.filter((k) => {
    if (!B[k]) return true;
    const dir = k === 'main-theme' ? 'assets/music/main-theme/spirit-town-rag-main-theme' : `assets/music/${k.split('/')[0]}/${k.split('/')[0]}_${k.split('/')[1]}`;
    const src = JSON.parse(fs.readFileSync(path.join(ROOT, dir + '_beatmap.json'), 'utf8')).notes;
    return src.length !== B[k].notes.length || src.some((n, i) => Math.abs(n.time - B[k].notes[i][0]) > 0.0006) || !fs.existsSync(path.join(ROOT, B[k].audio));
  });
  ok(wrong.length === 0, `all ${keys.length} songs copied with the same note times as their beat maps, and each audio file exists` + (wrong.length ? ' -> ' + wrong.join(', ') : ''));
  const superseded = Object.values(B).filter((m) => m.audio.indexOf('_superseded') >= 0);
  ok(superseded.length === 0 && Object.keys(B).length === keys.length, `Dec 2 music: the old pop and rock in _superseded are never loaded; exactly ${keys.length} versions listed`);
  // Sparse Easy (music update: "if easy feels sparse ... fall back to beats or downbeats").
  const rockMap = B['the_entertainer/rock'];
  const rockEasy = R.Rhythm.buildChart(rockMap, { level: 0, seed: 3 });
  const rockMed = R.Rhythm.buildChart(rockMap, { level: 1, seed: 3 });
  const rockDown = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/music/the_entertainer/the_entertainer_rock_beatmap.json'), 'utf8')).downbeats;
  ok(rockEasy.source === 'downbeats' && rockEasy.notes.length === rockDown.length && rockMed.source === 'notes',
     `sparse Easy (the_entertainer rock, 12 easy notes in 58 s) uses its ${rockDown.length} downbeats; Medium keeps the notes`);
  const popEasy = R.Rhythm.buildChart(B['the_entertainer/pop'], { level: 0, seed: 3 });
  ok(popEasy.source === 'notes' && R.Rhythm.buildChart(B['main-theme'], { level: 0, seed: 3 }).source === 'notes',
     'songs with enough Easy notes (the_entertainer pop, the main theme) keep their own Easy notes');
  const theme = B['main-theme'];
  const easy = R.Rhythm.buildChart(theme, { level: 0, seed: 3 });
  const med = R.Rhythm.buildChart(theme, { level: 1, seed: 3 });
  const gentle = R.Rhythm.buildChart(theme, { gentle: true, seed: 3 });
  ok(easy.notes.length === 97 && med.notes.length === 193, `main theme: easy uses the 97 easy notes, medium all 193 (got ${easy.notes.length}, ${med.notes.length})`);
  ok(gentle.notes.length >= 45 && gentle.notes.length <= 52, `Tutorial is gentler: every other easy note (${gentle.notes.length} notes, about 1.15 s apart)`);
  const again = R.Rhythm.buildChart(theme, { level: 0, seed: 3 });
  ok(JSON.stringify(again.notes.map((n) => n.lane)) === JSON.stringify(easy.notes.map((n) => n.lane)), 'same song and seed -> same floorboards every time');
  let triple = 0, stretch = 0;
  const hard = R.Rhythm.buildChart(B['the_entertainer/piano'], { level: 2, seed: 5 });
  for (const c of [easy, med, hard]) {
    c.notes.forEach((n, i) => {
      if (i >= 2 && c.notes[i - 1].lane === n.lane && c.notes[i - 2].lane === n.lane) triple++;
      if (i >= 1 && n.t - c.notes[i - 1].t < 0.35 && Math.abs(n.lane - c.notes[i - 1].lane) > 1) stretch++;
    });
  }
  ok(triple === 0 && stretch === 0, `never the same floorboard three times running; quick notes stay on a neighbour (${triple}, ${stretch})`);
  ok(easy.notes.every((n) => n.lane >= 0 && n.lane <= 3), 'every note is on one of the four floorboards');

  // Judging: press on time = caught; a miss costs nothing.
  const chart = { notes: [{ t: 1, lane: 0 }, { t: 2, lane: 2 }, { t: 3, lane: 1 }].map((n) => Object.assign({ result: null }, n)), duration: 4 };
  const s = new R.Rhythm.RhythmSession(chart);
  s.update(0.95);
  const quarter = R.Rhythm.buildChart(theme, { level: 0, every: 4, seed: 3 });
  ok(quarter.notes.length === 25 && quarter.notes.every((n, i) => i === 0 || n.t - quarter.notes[i - 1].t > 2),
     `Quick Play test (Dec 2): a quarter of the easy beats (${quarter.notes.length} boards, over 2 s apart)`);
  ok(s.press(0, 1.03) === 'perfect', 'pressing the right floorboard within 0.08 s = "Lovely!" (perfect)');
  ok(s.rewards[0].type === 'gem' && s.rewards[0].id === 'gold', 'catching the amber board gives a gold gem');
  ok(s.press(3, 1.9) === null && s.lit === 1, 'pressing where no gem is: nothing happens (no penalty)');
  ok(s.press(2, 2.15) === 'good', 'within 0.18 s = "Nice!" (good)');
  ok(s.rewards[1].type === 'lantern' && s.rewards[1].id === 'starPink', 'the next catch gives a lantern, in that board\'s colour (pink board -> pink star lantern)');
  // Ten in a row gives the rare star gem; a miss resets the run but takes nothing away.
  const ten = { notes: Array.from({ length: 12 }, (_, i) => ({ t: 1 + i, lane: i % 4, result: null })), duration: 14 };
  const s10 = new R.Rhythm.RhythmSession(ten);
  for (let i = 0; i < 10; i++) { s10.update(1 + i - 0.01); s10.press(i % 4, 1 + i); }
  ok(s10.rewards.filter((r) => r.bonus && r.id === 'star').length === 1 && s10.rewards.length === 11, 'ten caught in a row: ten rewards plus one rare star gem');
  s.update(3.5);
  ok(s.counts.missed === 1 && s.lit === 2 && s.streak === 0, 'a gem that floats past is marked missed quietly; caught gems are kept');
  s.update(4.1);
  ok(s.done, 'the song ends at its duration');

  // Board corners -> floorboards.
  const c = R.rhythmCornerLane;
  ok(c(-0.3, 0.3, 0.25) === 0 && c(-0.3, -0.3, 0.25) === 1 && c(0.3, -0.3, 0.25) === 2 && c(0.3, 0.3, 0.25) === 3 && c(0.1, 0.1, 0.25) === -1,
     'board corners: left toes, left heel, right heel, right toes; small leans press nothing');
  const fakeBoard = { isLive: () => true, onBoard: true, last: { out: { rx: 0, ry: 0 } } };
  const pads = new R.RhythmPads({ board: fakeBoard });
  pads.setActive(true);
  fakeBoard.last.out = { rx: 0.35, ry: 0.3 }; const p1 = pads.poll();
  const p2 = pads.poll();
  fakeBoard.last.out = { rx: 0, ry: 0 }; pads.poll();
  fakeBoard.last.out = { rx: -0.35, ry: -0.3 }; const p3 = pads.poll();
  ok(p1.taps.join() === '3' && p2.taps.length === 0 && p3.taps.join() === '1', 'one press per corner lean; back to rest re-arms (right toes, then left heel)');
}

console.log('--- Dec 4: Rhythm Ride tutorial pattern ---');
{
  const T = sandbox(['src/game/config.js', 'src/game/beatmaps-data.js', 'src/game/rhythm.js']).ST;
  const cfg = T.CONFIG.rhythmTutorial;
  const theme = T.BEATMAPS['main-theme'];
  const spb = 60 / theme.bpm;
  ok(cfg.stepBeats >= 1 && cfg.restBeats >= 2 && cfg.roundRestBeats >= 4 && cfg.counts.join() === '4,2,1',
     `config.js rhythmTutorial: rounds of 4, 2, 1; rest ${cfg.restBeats} beats between moves, ${cfg.roundRestBeats} between rounds`);
  const low = sandbox(['src/game/config.js'], { rhythmTutorial: { restBeats: 0, roundRestBeats: 1 } }).ST.CONFIG.rhythmTutorial;
  ok(low.restBeats === 2 && low.roundRestBeats === 4, 'rests can never be set below 2 beats (moves) and 4 beats (rounds)');
  const chart = T.Rhythm.buildTutorialChart(theme, cfg);
  const N = chart.notes;
  const lanesOf = (r) => N.filter((n) => n.round === r).map((n) => n.lane).join('');
  ok(lanesOf(0) === '0000111122223333' + '03030303' + '12121212', `round 1 (fours): each corner x4, then toes L/R x4, heels L/R x4 (${lanesOf(0)})`);
  ok(lanesOf(1) === '00112233' + '0303' + '1212', `round 2 (twos): each corner x2, toes x2 pairs, heels x2 pairs (${lanesOf(1)})`);
  ok(lanesOf(2) === '0123' + '03' + '12', `round 3 (ones): one press each, toes pair, heels pair (${lanesOf(2)})`);
  const mix = N.filter((n) => n.round === 3);
  ok(mix.length === cfg.randomCount && new Set(mix.map((n) => n.lane)).size >= 3, `round 4: a ${mix.length}-press mix of the corners`);
  // On the beat: every press is one of the song's Easy (on-beat) notes, in this repeat of the song or a later one.
  const easyT = theme.notes.filter((n) => n[1] === 0).map((n) => n[0]);
  const onBeat = N.every((n) => easyT.some((e) => { const k = Math.round((n.t - e) / theme.duration); return k >= 0 && Math.abs(n.t - e - k * theme.duration) < 0.002; }));
  ok(onBeat, 'every tutorial press is on one of the main theme\'s beats');
  let backToBack = 0, shortMoveRest = 0, shortRoundRest = 0, tooQuick = 0;
  for (let i = 1; i < N.length; i++) {
    const gap = (N[i].t - N[i - 1].t) / spb;
    if (N[i].lane !== N[i - 1].lane && gap < 1.5) backToBack++;
    if (gap < cfg.stepBeats - 0.1) tooQuick++;
    if (N[i].round !== N[i - 1].round && gap < cfg.stepBeats + cfg.roundRestBeats - 0.1) shortRoundRest++;
    else if (N[i].move !== N[i - 1].move && gap < cfg.stepBeats + cfg.restBeats - 0.1) shortMoveRest++;
  }
  ok(backToBack === 0 && tooQuick === 0, `never two different corners on back-to-back beats; presses at least ${cfg.stepBeats} beats apart`);
  ok(shortMoveRest === 0 && shortRoundRest === 0, `real rests: at least ${cfg.restBeats} free beats between moves and ${cfg.roundRestBeats} between rounds`);
  const lastT = N[N.length - 1].t;
  const inSilence = N.filter((n) => (n.t % theme.duration) > 56.1);
  ok(chart.repeats >= 2 && chart.duration > theme.duration && inSilence.length === 0,
     `the theme repeats under the tutorial (${chart.repeats} plays, ${Math.round(chart.duration)} s); no press falls in the quiet end of a repeat`);
  ok(N.length === 64 && lastT < 150, `${N.length} presses in about ${Math.round(lastT)} s`);
  ok(N.every((n, i) => n.cue === ['left toes', 'left heel', 'right heel', 'right toes'][n.lane]), 'each press carries its corner name for the on-screen cue');
  // No misses count against the player: a missed board does not break the run.
  const s = new T.Rhythm.RhythmSession(chart, { forgiving: true });
  s.press(N[0].lane, N[0].t); s.update(N[1].t + 1); s.press(N[2].lane, N[2].t);
  ok(s.lit === 2 && s.counts.missed === 1 && s.streak === 2, 'tutorial: a miss does not reset the run of catches');
}

// A pretend board: answers the start-up messages like a real one and then streams readings.
function fakeBoard() {
  const listeners = [];
  const be = (n) => [n >> 8, n & 0xff];
  const cal = [].concat(...[1000, 3000, 5000].map((v) => [].concat(be(v), be(v), be(v), be(v))));
  const dev = {
    vendorId: 0x057e, productId: 0x0306, productName: 'Nintendo RVL-CNT-01', opened: false,
    open: async () => { dev.opened = true; }, close: async () => { dev.opened = false; },
    addEventListener: (t, f) => listeners.push(f), removeEventListener: (t, f) => { const i = listeners.indexOf(f); if (i >= 0) listeners.splice(i, 1); },
    emit(id, bytes) { const data = new DataView(new Uint8Array(bytes).buffer); listeners.slice().forEach((f) => f({ reportId: id, data })); },
    async sendReport(id, d) {
      setTimeout(() => {
        if (id === 0x16) dev.emit(0x22, [0, 0, 0x16, 0]);
        if (id === 0x17) {
          const addr = (d[2] << 8) | d[3], size = (d[4] << 8) | d[5];
          const src = addr === 0x00fa ? [0, 0, 0xa4, 0x20, 0x04, 0x02] : cal;
          // A real board sends a long reply in 16-byte parts, one report at a time.
          for (let off = 0; off < size; off += 16) {
            const part = src.slice(off, off + 16);
            setTimeout(() => dev.emit(0x21, [0, 0, ((part.length - 1) << 4), 0, (addr + off) & 0xff].concat(part, Array(16 - part.length).fill(0))), off);
          }
        }
      }, 0);
    },
    // Weight in kg on each corner (TR, BR, TL, BL) -> one streamed reading. Sensor = 1000 + kg * 2000 / 17.
    send(kgs, button) { dev.emit(0x32, [0, button ? 0x08 : 0].concat(...kgs.map((k) => be(Math.round(1000 + k * 2000 / 17)))), Array(11).fill(0)); },
  };
  return dev;
}

async function boardAdapterTests() {
  console.log('--- Build 03: board adapter with a pretend board ---');
  const hidListeners = {};
  const dev = fakeBoard();
  const hid = {
    requestDevice: async () => [dev], getDevices: async () => [dev],
    addEventListener: (t, f) => { (hidListeners[t] = hidListeners[t] || []).push(f); },
  };
  let clock = 0;
  const store = new Map();
  const storage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, v) };
  const ctx = { window: {}, performance: { now: () => clock }, setTimeout, clearTimeout, console, Math, JSON, Object, Array, Promise, Uint8Array, DataView, Number, String, Error, isFinite };
  vm.createContext(ctx);
  for (const f of ['src/input/input-interface.js', 'src/game/config.js', 'src/input/wii-board.js', 'src/input/board.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  }
  const S = ctx.window.SpiritTown;
  const b = new S.BoardAdapter({ hid, storage, now: () => clock, settings: Object.assign({}, S.CONFIG.board, { smoothSec: 0 }) });
  const im = new S.InputManager();
  im.register(b);
  const okConnect = await b.connect(true);
  ok(okConnect && b.status === 'centring', `connects to the pretend board and starts the sit-comfortably step (status ${b.status})`);
  const stream = (sec, kgs, button) => { for (let i = 0; i < sec * 100; i++) { clock += 10; dev.send(kgs, button); im.poll(); } };
  stream(3.1, [4, 4, 4, 4]);
  ok(b.status === 'ready' && store.has(S.BOARD_CENTRE_KEY), 'after 3 s sitting still: ready, and the resting position is saved');
  stream(0.5, [4, 4, 4, 4]);
  let st = im.poll();
  ok(st.speed === 0 && st.lane === 1 && im.sources.includes('board'), 'sitting still: cruise, middle lane, board counted as active');
  stream(0.5, [7, 7, 1, 1]);   // weight to the right
  st = im.poll();
  ok(st.lane === 2, `lean right -> right lane (lane ${st.lane})`);
  stream(0.5, [4, 4, 4, 4]); stream(0.5, [1, 1, 7, 7]); // back to rest, then lean left
  st = im.poll();
  ok(st.lane === 1, `back to rest, then lean left -> middle lane (lane ${st.lane})`);
  stream(0.5, [7, 1, 7, 1]);   // toes
  ok(im.poll().speed > 0.9, 'toes -> faster');
  stream(0.3, [4, 4, 4, 4], true);
  ok(im.poll().grab === true, 'front button -> grab');
  ok(b.wantsAutoGrab(), 'on the board and live -> auto-grab wanted');
  stream(0.3, [0.2, 0.2, 0.2, 0.2]);
  st = im.poll();
  ok(st.speed === 0 && !im.sources.includes('board') && !b.wantsAutoGrab(), 'feet off the board: no speed, not active, no auto-grab');
  stream(0.3, [7, 1, 7, 1]);
  clock += 800;                 // readings stop for 0.8 s
  st = im.poll();
  ok(b.status === 'disconnected' && st.speed === 0 && /Keys and touch still work/.test(b.message), 'readings stop: treated as disconnected, speed 0, note says keys still work');
  (hidListeners.disconnect || []).forEach((f) => f({ device: dev }));
  ok(b.status === 'disconnected', 'unplug event: stays quietly disconnected (no error)');
  const blocked = new S.BoardAdapter({ hid, storage: { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } }, now: () => clock });
  ok(blocked.mapper.centre === null, 'blocked storage: no error, simply no saved resting position');
  // Re-centre any time (Director, Dec 1): mid-ride, on a fresh connection.
  const b2 = new S.BoardAdapter({ hid, storage, now: () => clock, settings: Object.assign({}, S.CONFIG.board, { smoothSec: 0 }) });
  await b2.connect(true);
  for (let i = 0; i < 310; i++) { clock += 10; dev.send([4, 4, 4, 4]); }
  const before = b2.status;
  b2.recentre();
  const during = b2.status, livePoll = b2.poll();
  for (let i = 0; i < 310; i++) { clock += 10; dev.send([6, 6, 2, 2]); } // now resting with more weight to the right
  for (let i = 0; i < 30; i++) { clock += 10; dev.send([6, 6, 2, 2]); }
  const st2 = b2.poll();
  ok(before === 'ready' && during === 'centring' && livePoll.speed === 0 && b2.status === 'ready' && st2.lane === b2.lane && b2.lane === 1,
     're-centre mid-ride: board pauses for 3 s, then the new resting position counts as the middle (no lane change)');
  // Dec 4 (Director: "Re-centre doesn't seem to take"): the new centre replaces the old one in storage, a reload
  // loads the NEW one, and the player sees "Centred ✓".
  const saved = JSON.parse(storage.getItem(S.BOARD_CENTRE_KEY));
  const reloaded = new S.BoardAdapter({ hid, storage, now: () => clock });
  ok(b2.mapper.centre.x > 0.2 && Math.abs(saved.x - b2.mapper.centre.x) < 1e-3 && Math.abs(reloaded.mapper.centre.x - b2.mapper.centre.x) < 1e-3,
     `re-centre replaces the saved centre, and a reload uses the new one (x ${saved.x})`);
  ok(/Centred \u2713/.test(b2.message) && saved.kg > 0 && Array.isArray(saved.corners) && saved.corners.length === 4,
     're-centre shows "Centred ✓" and keeps the resting weight and corner weights');

  const none = new S.BoardAdapter({ hid: null, now: () => clock });
  const p = none.poll();
  ok(!none.supported && none.status === 'unsupported' && p.speed === 0 && p.active === false, 'no WebHID (phones, other browsers): adapter stays inactive');
}

// ---------------------------------------------------------------------------
console.log('--- Dec 3: Ghost Girl cheers, art button plates ---');
{
  const { ST } = sandbox(['src/ui/cheer.js']);
  const C = ST.Cheer, L = C.LINES;
  ok(L.WELCOME === 'Grab the lanterns as they glide by!' && L.FIRST === 'First light! Keep rolling.', 'welcome and first-lantern lines as the Director wrote them');
  const said = [];
  let turn = 0;
  for (let n = 1; n <= 31; n++) { const l = C.lineFor(n, turn); if (l) { said.push(n + ':' + l.sprite + ':' + l.text); if (n > 1) turn++; } }
  ok(said.length === 7 && said[0] === '1:excited:First light! Keep rolling.', 'first lantern, then only every 5th (5, 10 ... 30): ' + said.map((s) => s.split(':')[0]).join(','));
  ok(said.slice(1, 6).map((s) => s.split(':')[2]).join('|') === L.CHEERS.join('|') && said[6].endsWith(L.CHEERS[0]), 'the five cheers come in order, then start again');
  ok(said.every((s) => s.split(':')[1] === 'excited'), 'lantern cheers use conductor-excited');
  ok(['conductor-welcome.png', 'conductor-excited.png'].every((f) => fs.existsSync(path.join(ROOT, 'assets/temp/spirit-town-sprites/ghost-girl-conductor', f))), 'both Ghost Girl sprites exist');
  const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  ok(/\.plate \{[^}]*border:none[^}]*border-radius:0[^}]*min-height:0|\.plate \{[^}]*min-height:0[^}]*border:none[^}]*border-radius:0/.test(css), 'plates switch off the plain button border, corners and minimum height');
  ok(!/start-plate[^{]*\{[^}]*button-plate-original/.test(css) && /id="btn-start" class="plate start-plate"/.test(html), 'Start uses the same plate rules as the menu (blank plate once loaded), not a fixed picture');
  ok(/#cheer \{[^}]*pointer-events:none/.test(css) && /body\.touch-on #cheer/.test(css), 'Ghost Girl never blocks taps, and moves above LEFT/RIGHT on touch screens');
}

// ---------------------------------------------------------------------------
console.log('--- Dec 3 plan, part A: station unlock ---');
{
  const { ST } = sandbox(['src/game/config.js', 'src/game/unlock.js']);
  const need = ST.CONFIG.unlock, U = ST.Unlock;
  ok(need.lantern === 10 && need.gem === 10 && need.key === 5 && need.star === 3, 'unlock numbers live in config.js: 10 lanterns, 10 gems, 5 keys, 3 stars');
  ok(ST.CONFIG.cartRideSec === 90, 'the short cart ride lasts 90 s (decision B4)');
  const t = (l, k, g, star) => ({ lantern: l, key: k, gem: { blue: g, gold: 0, pink: 0, purple: 0, star }, gemTotal: g + star });
  ok(!U.reached(t(10, 5, 9, 3), need), '9 gems: not yet');
  ok(!U.reached(t(10, 5, 7, 6), need), 'stars are not counted as gems (7 gems + 6 stars is not 10 gems)');
  ok(U.reached(t(10, 5, 10, 3), need), '10 lanterns, 10 gems, 5 keys, 3 stars: unlocked');
  ok(!U.reached(t(10, 4, 20, 9), need), 'one key short: not yet');
  const p = U.progress(t(4, 7, 2, 1), need);
  ok(p.map((x) => x.have + '/' + x.need).join(' ') === '4/10 2/10 5/5 1/3', 'menu hint counts never go past the target: ' + p.map((x) => x.have + '/' + x.need).join(' '));
  const mem = new Map();
  const store = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  const f = U.makeFlags(store);
  ok(!f.unlocked && !f.cartDone, 'a new player: locked, no cart ride finished');
  f.finishCart(); f.unlock();
  const f2 = U.makeFlags(store);
  ok(f2.unlocked && f2.cartDone, 'the unlock and the finished cart ride survive a reload');
  f2.clear();
  ok(!U.makeFlags(store).unlocked, 'Clear saved items resets the unlock');
  const blocked = U.makeFlags({ getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } });
  let threw = false; try { blocked.unlock(); } catch (_) { threw = true; }
  ok(!threw && blocked.unlocked, 'blocked storage: no error, unlocked for this visit');
  // Item 7 (Dec 3 evening): the totals alone are not enough; the first cart ride AND the first Quick Play count too.
  const full = t(10, 5, 10, 3);
  ok(!U.ready(full, need, { cartDone: true, quickDone: false }) && !U.ready(full, need, { cartDone: false, quickDone: true }) &&
     U.ready(full, need, { cartDone: true, quickDone: true }) && !U.ready(t(9, 5, 10, 3), need, { cartDone: true, quickDone: true }),
     'item 7: the station lights up only after both first rides AND the totals');
  const m2 = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');
  ok(/ST\.Unlock\.ready\(inventory\.totals\(\), ST\.CONFIG\.unlock, unlock\)/.test(m2), 'item 7: the game uses that rule after each ride');

  // Item 8: station picker. A chosen route is taken whichever lane the cart is in; a lantern colour is the common one.
  {
    const R = sandbox(GAME_FILES).ST;
    const routesFor = (route, lane) => {
      const r = new R.Ride(Object.assign({}, R.CONFIG, { tunnelLane: 'random' }));
      r.setChoice({ route });
      const got = [];
      run(r, 120, { speed: 0, lane, grab: false }, (e) => { if (isRoute(e)) got.push(e); });
      return got;
    };
    const cave = routesFor('cave', 0), alt = routesFor('alt', 1);
    ok(cave.length >= 2 && cave.every((e) => e === 'route:cave') && alt.length >= 2 && alt.every((e) => e === 'route:alt'),
       `item 8: picker route is always taken (cave ${cave.length}x, waterfall ${alt.length}x)`);
    const r = new R.Ride(R.CONFIG);
    r.setChoice({ route: 'cave', lantern: 'teal' });
    const teal = R.CONFIG.lanternColors.teal;
    let mine = 0, all = 0;
    for (let i = 0; i < 400; i++) { const k = r._pickLanternKind(); all++; if (teal.indexOf(k) >= 0) mine++; }
    ok(mine / all > 0.6 && mine < all, `item 8: teal lanterns are the common ones (${Math.round(100 * mine / all)}%), the others still appear`);
    r.reset();
    ok(r.choice.route === null && r.choice.lantern === null, 'item 8: a normal ride (reset) has no route or colour chosen');
    const h8 = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    ok(['cave', 'alt'].every((x) => h8.includes(`data-route="${x}"`)) && ['amber', 'teal', 'pink', 'violet', 'none'].every((x) => h8.includes(`data-lantern="${x}"`)),
       'item 8: the picker offers Cave / Waterfall and amber, teal, pink, violet or none');
    const c8 = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
    ok(/\.st-card \{[^}]*assets\/ui\/story-plate\.png/.test(c8), 'item 9: the station card is the gold story plate');
    ok(/id="saved-plaque"/.test(h8) && /id="st-progress"/.test(h8) && !/id="saved-totals"/.test(h8) && /class="plaque"/.test(h8),
       'item 10: one saved-items plaque on the menu, progress inside the Station button, ride counts on a matching plaque');
  }

  // The judge funnel (Director, Dec 3): a first cart ride plus a first Quick Play, catching most items
  // (4 of every 5), always reaches the unlock. Played by a simple pretend player, frame by frame.
  const F = sandbox(GAME_FILES.concat(['src/game/beatmaps-data.js', 'src/game/rhythm.js', 'src/game/unlock.js'])).ST;
  const fr = F.CONFIG.firstRun;
  function firstCartRide(boost) {
    const r = new F.Ride(F.CONFIG);
    if (boost) r.setBoost({ keysAt: fr.cartKeysAt, weights: fr.cartWeights });
    const input = { speed: 0, lane: 1, grab: false };
    let seen = 0, frameNo = 0;
    const len = boost ? F.CONFIG.firstCartRideSec : F.CONFIG.cartRideSec; // the first ride is the short one
    for (let t = 0; t < len; t += 1 / 60) {
      // Head for the nearest pickup not yet passed; let every 5th one go by.
      let target = null;
      for (const p of r.pickups) {
        if (p._skip === undefined) p._skip = (++seen % 5 === 0);
        if (!p._skip && p.z >= r.cfg.grabWindow.near && (!target || p.z < target.z)) target = p;
      }
      if (target) input.lane = target.lane;
      input.grab = !!target && r.inWindow(target) && (frameNo++ % 2 === 0);
      r.update(1 / 60, input, true);
    }
    return r.counts;
  }
  function firstQuickPlay(starEvery) {
    const chart = F.Rhythm.buildChart(F.BEATMAPS['main-theme'], { level: 0, every: 4, seed: 7 });
    const s = new F.Rhythm.RhythmSession(chart, { starEvery });
    chart.notes.forEach((n, i) => { if (i % 5 !== 4) s.press(n.lane, n.t); s.update(n.t + 0.01); });
    return s.rewards;
  }
  function funnelTotals(boost, starEvery) {
    const c = firstCartRide(boost), rw = firstQuickPlay(starEvery);
    const gem = Object.assign({}, c.gem);
    let lantern = c.lantern;
    for (const x of rw) { if (x.type === 'gem') gem[x.id] = (gem[x.id] || 0) + 1; else lantern++; }
    const gemTotal = Object.values(gem).reduce((a, b) => a + b, 0);
    return { lantern, key: c.key, gem, gemTotal };
  }
  const tot = funnelTotals(true, fr.quickStarEvery);
  const got = F.Unlock.counts(tot);
  ok(F.Unlock.reached(tot, F.CONFIG.unlock), `first cart ride + first Quick Play, catching 4 of 5: reaches the unlock (${got.lantern} lanterns, ${got.gem} gems, ${got.key} keys, ${got.star} stars)`);
  ok(F.CONFIG.firstCartRideSec === 45 && F.CONFIG.cartRideSec === 90, 'the first cart ride is 45 s; later rides keep 90 s (config.js)');
  ok(F.CONFIG.firstCartMaxSec > 60 && /rideTime >= rideLen && !voiceBusy/.test(fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8')),
     'the first ride runs on until Ghost Girl has finished explaining (capped at firstCartMaxSec)');
  ok(fr.cartKeysAt.length >= 5 && fr.cartKeysAt.every((s) => s > 0 && s + 70 / 8 < F.CONFIG.firstCartRideSec),
     'first ride: at least 5 extra keys, each early enough to reach the cart inside the 45 s ride');
  const plain = funnelTotals(false, 0);
  const pc = F.Unlock.counts(plain);
  ok(pc.key < got.key && pc.star < got.star, `later runs use the normal amounts (same player: ${pc.key} keys, ${pc.star} stars)`);

  // Part B: title, menu, storybook.
  {
    // Dec 3 evening: the four story clips replace the three still pages (src/ui/story.js).
    const SY = sandbox(['src/ui/story.js']).ST.Story;
    const clips = { opening: 'story-1-2.mp4', gathering: 'story-3.mp4', hallway: 'story-4.mp4', home: 'story-5.mp4' };
    ok(SY.ORDER.join(',') === 'opening,gathering,hallway,home' && SY.ORDER.every((id) => SY.CHAPTERS[id].clip === 'assets/storybook/' + clips[id]),
       'story: four chapters in order, story-1-2, 3, 4 and 5');
    const files = [];
    SY.ORDER.forEach((id) => { const c = SY.CHAPTERS[id]; files.push(c.clip); c.pages.forEach((p) => files.push(p.img, p.voice)); });
    const missing = files.filter((f) => !fs.existsSync(path.join(ROOT, f)));
    ok(!missing.length, 'story: every clip, fallback still and narration mp3 exists' + (missing.length ? ' (missing: ' + missing.join(', ') + ')' : ''));
    // Captions word for word: every line in story.js appears in assets/voice/README.md (quotes and dots normalised).
    const norm = (s) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/\u2026/g, '...').replace(/\s+/g, ' ');
    const vreadme = fs.existsSync(path.join(ROOT, 'assets/voice/README.md')) ? norm(fs.readFileSync(path.join(ROOT, 'assets/voice/README.md'), 'utf8')) : '';
    const off = [1, 2, 3, 4, 5].filter((n) => !vreadme.includes(norm(SY.LINES[n])));
    ok(!off.length, 'story captions match assets/voice/README.md word for word' + (off.length ? ' (lines differ: ' + off.join(', ') + ')' : ''));
    const op = SY.CHAPTERS.opening;
    ok(SY.captionAt(op, 1.0) === null && SY.captionAt(op, 2) === SY.LINES[1] && SY.captionAt(op, 25) === SY.LINES[2],
       'story: no caption before the narration starts, then line 1, then line 2 at 21.8 s');
    const mem = new Map();
    const seen = SY.makeSeen({ getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) });
    seen.mark('gathering');
    ok(seen.has('gathering') && !seen.has('opening'), 'story: each chapter is remembered once seen');
    seen.clear();
    ok(!seen.has('gathering'), 'story: Clear saved items lets the clips play again');
    const html2 = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const css2 = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
    const main2 = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');
    const audio2 = fs.readFileSync(path.join(ROOT, 'src/game/audio.js'), 'utf8');
    ok(/id="btn-story-skip"/.test(html2) && /id="btn-story"/.test(html2) && /src\/ui\/story\.js/.test(html2) && !/storybook\.js/.test(html2),
       'story has a Skip button, "Story" is in the menu, and story.js replaces storybook.js');
    ok(/storyOnce\('opening'/.test(main2) && /storyOnce\('gathering'/.test(main2) && /storyOnce\('hallway'/.test(main2) && /storyOnce\('home'/.test(main2),
       'story: opening on a fresh start, gathering after the first cart ride, hallway before the first Quick Play, home after the station');
    ok(!/\['title', 'menu', 'settings', 'board', 'story'\]/.test(audio2), 'no music under the story clips');
    ok(!/logo-original\.png/.test(html2) && (html2.match(/assets\/ui\/spirit-town-logo\.png/g) || []).length === 2, 'the new logo on the title and the menu; logo-original.png retired');
    ok([1, 2, 3, 4].every((n) => html2.includes(`assets/ui/wisp-${n}.png`)), 'the four new wisps drift on the title');
    ok(/\.screen\.title \{[^}]*assets\/ui\/title-background\.jpg/.test(css2) && /\.screen\.menu \{[^}]*assets\/ui\/menu-background\.jpg/.test(css2),
       'title uses title-background.jpg, menu uses menu-background.jpg');
    ok(/OPAQUE_SCREENS = new Set\(\[[^\]]*'title'/.test(main2), 'the ride is not drawn behind the title (no rails or lane labels)');
    ok(/--plate:url\("assets\/ui\/button-plate\.png"\)[^}]*--plate-hover:url\("assets\/ui\/button-plate-hover\.png"\)[^}]*--plate-down:url\("assets\/ui\/button-plate-pressed\.png"\)/.test(css2) &&
       !/\.plate:hover \{[^}]*(filter|transform)/.test(css2), 'one plate picture per state; hover has no filter or zoom');
  }

  // Part C: small fixes.
  {
    const rsrc = fs.readFileSync(path.join(ROOT, 'src/game/render.js'), 'utf8');
    const msrc = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');
    const h3 = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const c3 = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
    ok(!/'MIDDLE'/.test(rsrc) && !/fillText\(txt/.test(rsrc) && !/Tunnel ahead: '/.test(msrc), 'C1: no LEFT / MIDDLE / RIGHT lane labels, and the tunnel chip uses an arrow');
    ok(/id="debug" class="off"/.test(h3) && /Debug: off/.test(h3), 'C2: the debug panel is off by default');
    ok(/function pressStart\(\) \{[\s\S]{0,200}goLandscape\(\)/.test(msrc) && /body\.ask-rotate #rotate/.test(c3), 'C3: Start asks for fullscreen + landscape; a phone held upright then sees "turn sideways"');
    ok(!/orientation:portrait\) \{[^}]*#rotate/.test(c3) && /mode !== 'story'/.test(msrc) && /rotateClosed = true/.test(msrc),
       'play test: the rotate prompt is set by the game only when really portrait, never during a story clip, and a tap closes it');
  }

  // Part E: layout rebuild (one camera, one scale sheet, the three-lane tile).
  {
    const E = sandbox(['src/game/config.js', 'src/game/assets.js']).ST;
    const L = E.CONFIG.layout, s = L.sizes;
    const want = { lampPost: 2.0, fence: 0.6, tree: 3.2, bush: 0.5, flowers: 0.5, rocks: 0.5, crystal: 0.8, waterfall: 5.0, cliff: 4.5, station: 6.0, lantern: 0.45, gem: 0.35, key: 0.4, cart: 0.63 };
    ok(Object.keys(want).every((k) => s[k] === want[k]), 'E2: the scale sheet in config.js matches the plan (lamp 2.0 ... cart 0.63, Director Dec 3 evening: 70% of 0.9)');
    ok(E.MANIFEST.cart.passengerOffsets[0].y > 0.55, 'fix 1: Cat Girl sits higher in the cart, so more than her ears shows');
    ok(L.enabled === true && L.maxLaneOfWidth > 0 && L.maxLaneOfWidth <= 1 / 3, 'part E stays switchable (layout.enabled), and the portrait limit keeps three lanes on screen');
    ok(E.MANIFEST.track.junctionRight && E.MANIFEST.track.junctionLeft && ['junctionRight', 'junctionLeft'].every((k) => fs.existsSync(path.join(ROOT, E.MANIFEST.track[k]))),
       'fix 4: both junction pictures are in the manifest and exist');
    ok(L.laneOfHeight === 0.42, 'E1: lane spacing = 0.42 x screen height');
    const rsrc = fs.readFileSync(path.join(ROOT, 'src/game/render.js'), 'utf8');
    ok(/this\.h \* this\.laneOfH/.test(rsrc) && /Math\.max\(this\.w, this\.h \* 16 \/ 9\)/.test(rsrc), 'E1: one camera from the screen height; horizon pictures keep their shape and crop at the sides');
    ok(E.MANIFEST.track && E.MANIFEST.track.trackTile === 'assets/track/track-3lane-tile.jpg' && fs.existsSync(path.join(ROOT, 'assets/track/track-3lane-tile.jpg')) && /_trackFromTile\(/.test(rsrc),
       'E3: the track is drawn from the flat three-lane tile');
    ok(/bendK \* zz \* zz/.test(rsrc), 'E3: bends shift each slice sideways (no extra art)');
  }

  // Director's play test, Dec 3 8 pm.
  {
    const ms = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');
    ok(/storyOnce\('opening', \(\) => whenReady\(\(\) => startRide\(\)\)\)/.test(ms),
       'play test: a new player goes from story-1-2 straight into the first cart ride (no menu)');
    ok(/if \(autoFlow\) \{ storyOnce\('gathering', \(\) => storyOnce\('hallway', \(\) => playSong\(quickSong\(\)\)\)\)/.test(ms),
       'play test: first ride ends -> story-3 -> story-4 -> Quick Play starts by itself');
    ok(/showRhythmResults\(r, ready\)/.test(ms) && /stationTimer = setTimeout/.test(ms) && /station\.start\(\(\) => storyOnce\('home'/.test(ms),
       'play test: Quick Play results -> the station lights up by itself -> First Visitor -> story-5 -> menu');
    const SC = sandbox(['src/ui/station.js']).ST.StationScene;
    ok(SC.AUTO_END_MS > SC.STEPS[SC.STEPS.length - 1].at, 'play test: the station card goes on by itself after the sequence (no tap needed)');
    ok(sandbox(['src/ui/story.js']).ST.Story.SHOW_CAPTIONS === false, 'play test: story clips and stills play without the caption plate (MVP)');
    // Rhythm Ride taps: zones match the floorboards drawn at the hit line, not quarters of the screen.
    const RR = sandbox(['src/game/rhythm-render.js']).ST;
    const view = new RR.RhythmRenderer({ w: 1920, h: 1080, ctx: null }, null);
    const L = view._layout(null);
    const a = view._pt(L, 0, RR.RHYTHM_VIEW.HIT_Z), b = view._pt(L, 4, RR.RHYTHM_VIEW.HIT_Z);
    const lw = (b.x - a.x) / 4;
    const centres = [0, 1, 2, 3].map((i) => a.x + lw * (i + 0.5));
    ok(centres.every((x, i) => view.laneAtX(x) === i) && view.laneAtX(5) === 0 && view.laneAtX(1915) === 3,
       'Rhythm Ride: a tap on each drawn floorboard picks that floorboard; taps off the floor go to the nearest outer one');
    ok(Math.floor(centres[0] / 1920 * 4) !== 0, 'Rhythm Ride: the old quarter-screen zones would have picked the wrong lane there (the bug)');
    const P = sandbox(['src/input/rhythm-pads.js']).ST;
    let down = null, seenX = null;
    const target = { addEventListener: (t, f) => { if (t === 'pointerdown') down = f; }, getBoundingClientRect: () => ({ left: 100, width: 1000 }) };
    const pads2 = new P.RhythmPads({ target });
    pads2.laneAt = (x) => { seenX = x; return 2; };
    pads2.setActive(true);
    down({ clientX: 600 });
    ok(seenX === 500 && pads2.poll().taps.join() === '2', 'Rhythm Ride: taps are measured from the canvas edge, then matched to the drawn floorboards');
    const rr = fs.readFileSync(path.join(ROOT, 'src/game/rhythm-render.js'), 'utf8');
    ok(/for \(const lane of pads\.taps\) this\.fx\.push/.test(rr), 'Rhythm Ride: the floorboard that took a tap flashes');
    const rs = fs.readFileSync(path.join(ROOT, 'src/game/render.js'), 'utf8');
    ok(/_passengerOnTop\(\)/.test(rs) && rs.indexOf('this._passengerOnTop();') > rs.indexOf('ride.pickups.filter(overCart)'),
       'Cat Girl: her head and shoulders are drawn over the pickup arriving in her lane');
  }

  // Dec 4 overnight list: plate hover (third attempt), cave walls and tunnel scale.
  {
    const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
    const rule = (sel) => { const m = css.match(new RegExp(sel + '[^{]*\\{([^}]*)\\}')); return m ? m[1] : ''; };
    ok(!/(^|\n)button:hover \{/.test(css) && /button:not\(\.plate\):not\(\.story-tap\):hover \{/.test(css),
       'plates: the plain-button hover shorthand no longer reaches the art plates (it reset their size and position)');
    // rule() appends its own "[^{]*\{", so the selector must not include the brace (Director's fix, Dec 4).
    // The lookahead keeps it to the ".plate {" rule itself, not ".plate span" or ".plate.small".
    const base = rule('\\.plate (?=\\{)'), hover = rule('\\.plate:hover'), press = rule('\\.plate:active');
    ok(/background-image:var\(--plate-down\), var\(--plate-hover\), var\(--plate\)/.test(base) && /background-size:contain/.test(base),
       'plates: all three pictures are stacked in every button, with one size rule');
    ok(!/background-image|filter|transform|background-size/.test(hover) && !/background-image|filter|transform|background-size/.test(press) &&
       /background-position/.test(hover) && /background-position/.test(press),
       'plates: hover and press only move layers (no picture swap, no filter, zoom or size change)');
    const rs = fs.readFileSync(path.join(ROOT, 'src/game/render.js'), 'utf8');
    ok(/_caveSkirt\(cb, edgeL, edgeR\)/.test(rs) && /near \? 1 : clamp01/.test(rs) && /if \(this\.useLayout\) return;/.test(rs),
       'cave: solid rock meets the track edge to the bottom of the screen; near walls no longer fade out; cut-off corner rocks gone');
    const E4 = sandbox(['src/game/config.js']).ST.CONFIG.layout;
    ok(E4.archDepthScale === true && E4.archLanes === 1.3 && /\(L\.archLanes \|\| 1\.3\) \* p\.spacing \* p\.scale/.test(rs),
       'tunnel: the arch is sized by depth like the ties (switchable in config.js)');
    ok(/id="pick-pink"/.test(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')) && /force-hover/.test(fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8')),
       'review: plates can be shown mid-hover and pressed for screenshots');
  }

  const { ST: S2 } = sandbox(['src/ui/station.js']);
  const steps = S2.StationScene.STEPS;
  const sounds = steps.filter((s) => s.sound).map((s) => s.sound).join(',');
  ok(sounds === 'station,station,station,ending', 'a chime on each of the three lighting steps, the ending sting after: ' + sounds);
  ok(steps[steps.length - 1].at <= 9000 && steps.map((s) => s.cls).filter(Boolean).join(',') === 's-off,s-building,s-all,s-visitor,s-card', 'off -> building -> all lit -> First Visitor -> card, about 8 s');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const pics = ['assets/station/station-lights-off.png', 'assets/station/station-building-lit.png', 'assets/station/station-all-lit.png', 'assets/characters/first-visitor/first-visitor.png'];
  ok(pics.every((p) => html.includes(p) && fs.existsSync(path.join(ROOT, p))), 'the three station pictures and the First Visitor are used and exist');
  ok(/still being built/i.test(html) && /id="btn-station"/.test(html), '"still being built" card, and a Station menu item to replay it');
}

// ---------------------------------------------------------------------------
// Dec 2 sound effects (.kiro/steering/sfx-2026-12-02.md): files listed and present, file first,
// code-made sound when a file fails, never an error; the Ghost Girl narration is not wired in yet.
async function sfxTests() {
  console.log('--- Dec 2: sound effect files ---');
  const want = { lantern: 'pickup_lantern', gem: 'pickup_gem', key: 'pickup_key', roll: 'cart_roll_loop', whoosh: 'ghost_whoosh',
    station: 'station_chime', rhythmHit: 'rhythm_hit', rhythmMiss: 'rhythm_miss', ending: 'ending_sting', giggle: 'bunny_giggle' };
  const created = [], played = [], tones = [];
  let failMode = false;
  function FakeAudio(src) {
    this.src = src; this.paused = true; this.ls = {};
    this.addEventListener = (t, f) => { this.ls[t] = f; };
    this.cloneNode = () => { const c = new FakeAudio(this.src); return c; };
    this.play = () => { if (failMode) return Promise.reject(new Error('blocked')); this.paused = false; played.push(this); return Promise.resolve(); };
    this.pause = () => { this.paused = true; };
    created.push(this);
  }
  function FakeAC() {
    this.state = 'running'; this.currentTime = 0; this.destination = {};
    const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
    this.createGain = () => ({ gain: param, connect: (x) => x });
    this.createOscillator = () => { const o = { frequency: {}, connect: (g) => g, start() { tones.push(1); }, stop() {} }; return o; };
  }
  const store = new Map();
  const win = { AudioContext: FakeAC };
  const ctx = { window: win, Audio: FakeAudio, localStorage: { getItem: (k) => store.get(k) || null, setItem: (k, v) => store.set(k, v) },
    console: { info() {}, warn() {}, log() {} }, Math, Object, Array, Promise, location: { protocol: 'file:' } };
  vm.createContext(ctx);
  for (const f of ['src/game/assets.js', 'src/game/audio.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  const S = win.SpiritTown;
  const list = S.MANIFEST.sfx || {};
  ok(Object.keys(want).every((k) => list[k] === 'assets/sfx/' + want[k] + '.mp3'), 'all ten Dec 2 sound effects are in the manifest under assets/sfx/');
  ok(Object.values(list).every((p) => fs.existsSync(path.join(ROOT, p))), 'every listed sound file exists');
  const srcFiles = ['index.html'].concat(...['src', 'src/game', 'src/ui'].map((d) => fs.readdirSync(path.join(ROOT, d)).filter((n) => n.endsWith('.js')).map((n) => d + '/' + n)));
  // Director's play test, Dec 3 8 pm: the Ghost Girl tutorial voice now plays as the first cart ride starts.
  const mainSrc = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');
  ok(S.MANIFEST.voice && S.MANIFEST.voice.tutorial === 'assets/voice/ghost_girl_tutorial_full.mp3' && fs.existsSync(path.join(ROOT, S.MANIFEST.voice.tutorial)) &&
     /if \(first\) \{\s*playTutorialVoice\(\)/.test(mainSrc), 'Ghost Girl\'s tutorial voice plays as the FIRST cart ride starts (file exists)');
  ok(srcFiles.filter((f) => fs.readFileSync(path.join(ROOT, f), 'utf8').includes('ghost_girl_tutorial_full')).join() === 'src/game/assets.js',
     'the tutorial voice is named only in the manifest');

  S.Audio.unlock();
  S.Audio.play('gem');
  ok(played.length === 1 && /pickup_gem/.test(played[0].src) && tones.length === 0, 'gem pickup plays the gem file, not the code-made chime');
  S.Audio.play('whiff');
  ok(played.length === 1 && tones.length > 0, 'the "whiff" (not in the list) stays code-made');
  tones.length = 0;
  const base = created.find((a) => /pickup_key/.test(a.src));
  base.ls.error();                       // the key file fails to load
  S.Audio.play('key');
  ok(played.length === 1 && tones.length > 0, 'a file that fails to load falls back to the code-made sound');
  tones.length = 0; failMode = true;
  let threw = false;
  try { S.Audio.play('lantern'); } catch (_) { threw = true; }
  await new Promise((r) => setTimeout(r, 0));
  ok(!threw && tones.length > 0, 'a file that refuses to play falls back too, without an error');
  failMode = false;
  S.Audio.roll(true, 1.5);
  const roll = played.find((a) => /cart_roll_loop/.test(a.src));
  ok(roll && roll.loop === true && Math.abs(roll.volume - 0.3) < 1e-9 && roll.playbackRate === 1.25, 'cart roll loops at 30% volume and speeds up with the cart (capped)');
  S.Audio.roll(false);
  ok(roll.paused, 'cart roll stops when the ride is not running');
  S.Audio.setSounds(false);
  const before = played.length;
  S.Audio.roll(true, 1); S.Audio.play('rhythmHit');
  ok(played.length === before && roll.paused, 'Sound effects off: nothing plays, including the roll');
}

(async () => {
  try { await sfxTests(); } catch (e) { ok(false, 'sound effect tests ran without an error: ' + (e && e.stack || e)); }
  try { await boardAdapterTests(); } catch (e) { ok(false, 'board adapter tests ran without an error: ' + (e && e.stack || e)); }
  console.log(`\n${passes} passed, ${fails} failed`);
  console.log(fails ? 'SOME FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
