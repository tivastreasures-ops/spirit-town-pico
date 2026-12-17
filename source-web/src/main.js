/*
 * Entry point: screens, settings, art loading and the main loop.
 * The ride (ride.js) only receives the merged {speed, lane, grab} from InputManager.
 *
 * URL options:
 *   ?placeholder=1   Build 01 look (no art loaded)
 *   ?touch=1         show touch buttons on a desktop
 *   ?review=open|arch|cave|alt|exit|pickups   jump straight to one moment, for review screenshots
 *   ?screen=menu|board|settings|station-pick|...  open one screen directly, for review screenshots
 *   ?storyshot=opening|gathering|hallway|home [&still=1]  one story chapter held still, for review screenshots
 */
(function (ST) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const screens = { title: $('screen-title'), intro: $('screen-intro'), menu: $('screen-menu'), board: $('screen-board'),
    rhythm: $('screen-rhythm'), settings: $('screen-settings'), howto: $('screen-howto'), rhythmDone: $('screen-rhythm-done'),
    station: $('screen-station'), story: $('screen-story') };
  const hud = $('hud');
  const touchUi = $('touch');
  const isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 ||
    (window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const reducedMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const artMode = params.get('placeholder') !== '1';
  const review = params.get('review');
  const TUNNEL_ARROWS = ['\u25C0', '\u25B2', '\u25B6']; // left, middle, right
  const LANE_NAMES = ['left', 'middle', 'right'];       // not shown on screen any more (plan part C1)

  // One adapter per device, all behind the same interface.
  const input = new ST.InputManager();
  input.register(new ST.KeyboardAdapter());
  input.register(new ST.TouchAdapter(touchUi));
  // Build 03: Wii Balance Board over WebHID (Chrome / Edge on a computer). Inactive unless connected and centred.
  const board = new ST.BoardAdapter({ onChange: () => updateBoardUi() });
  input.register(board);
  // PICO port (Dec 2026): headset controllers and game pads, same {speed, lane, grab} contract (src/input/pico-controller.js).
  const pico = new ST.PicoController({ mode: () => mode });
  input.register(pico);

  const renderer = new ST.Renderer($('game'), {
    assets: artMode ? ST.Assets : null,
    artMode,
    reducedMotion,
    scenery: ST.Scenery.build(ST.CONFIG.seed),
  });
  const debug = new ST.DebugPanel();
  if (params.get('debug') === '1') debug.setVisible(true); // plan part C2: hidden by default; ?debug=1, F3 or Settings shows it
  const ride = new ST.Ride();
  const idleInput = ST.neutralInput();

  let mode = 'title';     // a screen name above, or 'ride' / 'rhythmPlay'
  let touchPref = 'auto'; // 'auto' | 'on' | 'off'
  if (params.get('touch') === '1') touchPref = 'on';

  // ---- GRAB hint setting (R13), remembered on this device ----
  const HINT_KEY = 'spiritTown.grabHint';
  let grabHint = true;
  try { grabHint = localStorage.getItem(HINT_KEY) !== 'off'; } catch (_) { grabHint = true; }
  function updateHintLabel() { $('btn-grabhint').textContent = 'GRAB hint: ' + (grabHint ? 'on' : 'off'); }
  $('btn-grabhint').addEventListener('click', () => {
    grabHint = !grabHint;
    try { localStorage.setItem(HINT_KEY, grabHint ? 'on' : 'off'); } catch (_) { /* storage unavailable: setting lasts this visit */ }
    updateHintLabel();
  });
  updateHintLabel();

  // Dec 3 plan, part B: the final logo, wisps and plates are named directly in index.html and styles.css
  // (the old "try the cleaner art if it exists" step is gone; logo-original.png is retired).

  // Fetch all three plate pictures now, so the first hover or press never shows a half-loaded plate.
  ['assets/ui/button-plate.png', 'assets/ui/button-plate-hover.png', 'assets/ui/button-plate-pressed.png', 'assets/ui/story-plate.png']
    .forEach((src) => { const im = new Image(); im.src = src; });

  // Story chapters (Director, Dec 3 evening; src/ui/story.js): four clips, each played once per save.
  const story = new ST.Story.StoryPlayer({ screen: $('screen-story'), video: $('story-video'), img: $('story-img'),
    caption: $('story-caption'), skip: $('btn-story-skip'), tap: $('story-tap') });
  let storyStore = null;
  try { storyStore = window.localStorage; } catch (_) { storyStore = null; }
  const storySeen = ST.Story.makeSeen(storyStore);
  // Play chapter `id` the first time only, then run `then` (straight away if it was already seen).
  // The flag is saved when it starts, so a skipped or interrupted clip does not come back.
  function storyOnce(id, then) {
    if (storySeen.has(id)) { then(); return; }
    if (fading) { setTimeout(() => storyOnce(id, then), 500); return; } // wait for a fade already running
    storySeen.mark(id);
    fadeTo('story', () => story.play(id, then));
  }

  // Ghost Girl cheering in the corner during the cart ride (Director, Dec 3; src/ui/cheer.js).
  const cheer = new ST.Cheer($('cheer'));

  // ---- Station unlock (Director's plan, Dec 3, part A; src/game/unlock.js, src/ui/station.js) ----
  const unlock = ST.Unlock.flags;
  const station = new ST.StationScene($('screen-station'), (name) => ST.Audio.play(name));
  const KIND_NAMES = { lantern: 'lanterns', gem: 'gems', key: 'keys', star: 'stars' };
  const KIND_ICONS = { lantern: 'assets/props/ui/icon-lanterns.png', gem: 'assets/props/ui/icon-gems.png', key: null, star: 'assets/gems/gem-pink-heart.png' }; // holds the STAR picture (files swapped, see assets.js)
  // Menu before the unlock: Cart Ride glows first, then Rhythm Ride; Station is locked and shows the progress
  // on its plate (Dec 3 evening), with a short hint under the menu.
  function refreshMenu() {
    const open = unlock.unlocked;
    document.body.classList.toggle('locked', !open);
    $('btn-cart').classList.toggle('next', !open && !unlock.cartDone);
    $('btn-rhythm').classList.toggle('next', !open && unlock.cartDone && !unlock.quickDone);
    $('btn-station').classList.toggle('locked', !open);
    const p = ST.Unlock.progress(inventory.totals(), ST.CONFIG.unlock);
    const prog = $('st-progress');
    prog.textContent = '';
    if (!open) {
      p.forEach((x) => {
        const it = document.createElement('i');
        it.title = `${x.have} of ${x.need} ${KIND_NAMES[x.kind]}`;
        if (x.have >= x.need) it.className = 'done';
        if (KIND_ICONS[x.kind]) { const im = document.createElement('img'); im.src = KIND_ICONS[x.kind]; im.alt = KIND_NAMES[x.kind]; it.appendChild(im); }
        else { const k = document.createElement('i'); k.className = 'key-icon'; it.appendChild(k); }
        it.appendChild(document.createTextNode(`${x.have}/${x.need}`));
        prog.appendChild(it);
      });
    }
    // What is still needed, in words (shown under the menu, and flashed when a locked item is pressed).
    const left = [];
    if (!unlock.cartDone) left.push('ride the Cart Ride');
    if (!unlock.quickDone) left.push('play a Quick Play in the Rhythm Ride');
    if (!ST.Unlock.reached(inventory.totals(), ST.CONFIG.unlock)) left.push('collect what the Station plate shows');
    $('menu-hint').textContent = open ? '' : 'Light the station to open: ' + left.join(', then ') + '.';
  }
  // The lights-up sequence (first unlock only), then story-5, then the menu with everything open.
  // The unlock is saved first, so skipping loses nothing.
  function playStation() {
    unlock.unlock();
    show('station');
    station.start(() => storyOnce('home', () => { fadeTo('menu'); refreshMenu(); }));
  }
  // After a ride: the station if this ride completed the unlock (both first rides played and the totals
  // reached, Director Dec 3 evening); otherwise `otherwise()`.
  function afterRide(otherwise) {
    if (!unlock.unlocked && ST.Unlock.ready(inventory.totals(), ST.CONFIG.unlock, unlock)) { playStation(); return; }
    otherwise();
  }
  function flashHint() { $('menu-hint').classList.add('flash'); setTimeout(() => $('menu-hint').classList.remove('flash'), 600); }

  // ---- Station picker (Director, Dec 3 evening): after the unlock, the Station button opens a route and lantern
  // choice over the lit station. Choosing starts a cart ride with those settings. ----
  const pick = { route: 'cave', lantern: 'none' };
  function markPicked(rowId, attr, value) {
    $(rowId).querySelectorAll('button').forEach((b) => b.classList.toggle('picked', b.dataset[attr] === value));
  }
  function openPicker() {
    show('station');
    screens.station.className = 'screen station s-all s-visitor s-now s-pick';
    markPicked('pick-route', 'route', pick.route);
    markPicked('pick-lantern', 'lantern', pick.lantern);
  }
  $('pick-route').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    pick.route = b.dataset.route; markPicked('pick-route', 'route', pick.route);
  });
  $('pick-lantern').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    pick.lantern = b.dataset.lantern; markPicked('pick-lantern', 'lantern', pick.lantern);
  });
  $('btn-pick-go').addEventListener('click', () => startRide({ route: pick.route, lantern: pick.lantern === 'none' ? null : pick.lantern }));
  $('btn-pick-back').addEventListener('click', () => show('menu'));
  $('btn-station').addEventListener('click', () => {
    if (unlock.unlocked) openPicker();
    else flashHint();
  });

  // ---- Art loading (R7): core art before the cart ride, the rest in the background ----
  // Dec 2: the title's Start works straight away (it leads to the tutorial or the menu); the menu's
  // Cart Ride button waits for the core art instead.
  let startReady = !artMode;
  const startBtn = $('btn-cart');
  const loading = $('loading');
  function setStartReady(note) {
    if (startReady) return;
    startReady = true;
    startBtn.disabled = false;
    loading.textContent = note || '';
  }
  if (artMode) {
    startBtn.disabled = true;
    loading.textContent = 'Loading art...';
    const timeout = setTimeout(() => setStartReady('Some art is still loading; simple shapes fill in for now.'), 10000);
    // Only the core scenery (about 0.6 MB) loads before Start, to keep the approved 1 MB start budget (R8).
    // The 12/1 pickup art (about 2 MB) loads first in the background; drawn shapes stand in until it arrives.
    ST.Assets.load('core', (n, total) => { if (!startReady) loading.textContent = `Loading art ${n}/${total}...`; })
      .then((core) => {
        clearTimeout(timeout);
        setStartReady(core.failed ? `${core.failed} art file(s) missing; simple shapes fill in.` : '');
        // The cart (about 0.2 MB) loads together with the pickups, so it is in place almost straight away.
        return Promise.all([ST.Assets.load('pickups'), ST.Assets.load('cart')]);
      })
      .then(() => Promise.all([ST.Assets.load('backgrounds'), ST.Assets.load('track'), ST.Assets.load('tunnel'), ST.Assets.load('alt'), ST.Assets.load('extra')]))
      // The side-view pictures (about 13 MB) last; the review screenshots of the side view wait for them.
      .then(() => (review === 'side' ? ST.Assets.load('side') : (ST.Assets.load('side'), null)))
      .then(() => { if (review) beginReview(); });
  } else {
    loading.textContent = 'Placeholder mode (Build 01 look).';
    if (review) setTimeout(beginReview, 0);
  }

  function artSummary() {
    if (!artMode) return 'placeholder';
    const f = (g) => { const c = ST.Assets.counts(g); return c.loaded + '/' + c.total; };
    return f('core') + ' ' + f('pickups') + ' ' + f('tunnel') + ' ' + f('alt');
  }

  // ---- Saved inventory (P5): totals on the title screen, clear with confirmation ----
  const inventory = ST.Inventory;
  inventory.load();
  // Dec 3 evening: the saved totals sit on one icon plaque in the menu's top-right corner
  // (gems without the rare stars, which have their own count, as in the unlock).
  function showSavedTotals() {
    const c = ST.Unlock.counts(inventory.totals());
    $('pq-lantern').textContent = c.lantern;
    $('pq-gem').textContent = c.gem;
    $('pq-key').textContent = c.key;
    $('pq-star').textContent = c.star;
    $('saved-plaque').title = inventory.savedOk ? 'Saved on this device' : 'Saved for this visit only (storage is blocked)';
    refreshMenu();
  }
  $('btn-clear').addEventListener('click', () => {
    // The browser's own confirm dialog: nothing is cleared unless the player says yes.
    if (window.confirm('Clear all saved lanterns, keys and gems on this device? The station goes dark again too.')) {
      inventory.clear();
      unlock.clear(); // Director's plan, Dec 3: clearing also resets the station unlock
      storySeen.clear(); // ...and the story clips play again (once per save)
      showSavedTotals();
    }
  });
  showSavedTotals();

  // Browsers block sound until the first click, tap or key press: start the music then (Start is a click).
  const firstGesture = () => {
    ST.Audio.unlock();
    window.removeEventListener('pointerdown', firstGesture);
    window.removeEventListener('keydown', firstGesture);
  };
  window.addEventListener('pointerdown', firstGesture);
  window.addEventListener('keydown', firstGesture);

  // ---- Collection sounds on/off (Settings) ----
  const soundsLabel = () => { $('btn-sounds').textContent = 'Sound effects: ' + (ST.Audio.soundsOn ? 'on' : 'off'); };
  $('btn-sounds').addEventListener('click', () => { ST.Audio.setSounds(!ST.Audio.soundsOn); soundsLabel(); });
  soundsLabel();

  // ---- Music on/off (Settings): the button only appears once a track is named in the manifest ----
  if (ST.Audio.hasMusic()) {
    $('music-row').classList.remove('hidden');
    const label = () => { $('btn-music').textContent = 'Music: ' + (ST.Audio.musicOn ? 'on' : 'off'); };
    $('btn-music').addEventListener('click', () => { ST.Audio.setMusic(!ST.Audio.musicOn); label(); });
    label();
    // Music during the cart ride (Director, Dec 1): its own switch, the main theme on a loop.
    $('ride-music-row').classList.remove('hidden');
    const rideLabel = () => { $('btn-ride-music').textContent = 'Music during the ride: ' + (ST.Audio.rideMusicOn ? 'on' : 'off'); };
    $('btn-ride-music').addEventListener('click', () => { ST.Audio.setRideMusic(!ST.Audio.rideMusicOn); rideLabel(); });
    rideLabel();
  }

  // ---- Balance Board (Build 03): connect and re-centre on the title screen, a short note in the ride ----
  // The row only appears where the browser can talk to the board (WebHID), so phones never see a broken button.
  const hudBoard = $('hud-board');
  let hudBoardUntil = 0;
  function updateBoardUi() {
    $('board-unsupported').classList.toggle('hidden', board.supported);
    if (!board.supported) return;
    const connected = board.status === 'ready' || board.status === 'centring';
    $('board-row').classList.remove('hidden');
    $('btn-board').textContent = connected ? 'Reconnect board' : 'Connect balance board';
    $('btn-board').disabled = board.status === 'connecting';
    // Re-centre: in Settings and as a button in the ride, whenever a board is connected.
    $('settings-board-row').classList.toggle('hidden', !connected);
    $('recentre-note').classList.toggle('hidden', !connected);
    $('btn-hud-recentre').classList.toggle('hidden', !connected);
    document.querySelectorAll('.board-status').forEach((el) => {
      el.textContent = board.message;
      el.classList.toggle('hidden', !board.message);
    });
    if (board.status === 'centring' && mode === 'ride') { hudBoard.textContent = 'Sit back, hands off: re-centring...'; hudBoardUntil = performance.now() + 3500; }
    if (board.status === 'disconnected') { hudBoard.textContent = board.message; hudBoardUntil = performance.now() + 5000; }
    if (board.status === 'ready' && mode === 'ride') { hudBoard.textContent = 'Centred \u2713 Board ready'; hudBoardUntil = performance.now() + 2500; }
  }
  $('btn-board').addEventListener('click', () => board.connect(true));
  $('btn-recentre').addEventListener('click', () => board.recentre());
  $('btn-hud-recentre').addEventListener('click', (e) => { board.recentre(); e.currentTarget.blur(); });
  updateBoardUi();
  if (board.supported && !review) board.connect(false); // reconnects a board this browser was allowed before, with no list

  function boardDebug() {
    if (!board.supported) return { board: 'no WebHID', boardXY: '-' };
    const l = board.last;
    const text = `${board.status} ${board.rate}/s` + (l ? ` ${l.raw.total.toFixed(1)}kg` : '') + (ride.autoGrab ? ' auto-grab' : '');
    const xy = l ? `${l.raw.x.toFixed(2)},${l.raw.y.toFixed(2)} rest ${l.out.rx.toFixed(2)},${l.out.ry.toFixed(2)}` : '-';
    return { board: text, boardXY: xy };
  }

  // ---- HUD counts for this ride (P4) ----
  const hudL = $('hud-lanterns'), hudK = $('hud-keys'), hudG = $('hud-gems');
  function updateHud() {
    const c = ride.counts;
    hudL.textContent = c.lantern;
    hudK.textContent = c.key;
    hudG.textContent = Object.values(c.gem).reduce((s, v) => s + v, 0);
  }

  // ---- Screens ----
  function touchVisible() {
    return mode === 'ride' && !review && (touchPref === 'on' || (touchPref === 'auto' && isTouchDevice));
  }

  function show(next) {
    mode = next;
    ST.Audio.musicFor(review ? 'review' : next); // main theme on title and settings, and in the ride if that switch is on
    for (const k in screens) screens[k].classList.toggle('hidden', k !== next);
    if (next !== 'howto') $('howto-video').pause(); // leaving How to Play (button, Esc or Start) stops the clip
    if (next !== 'intro') $('intro-video').pause();
    if (next !== 'rhythmPlay' && rhythmGame.playing) rhythmGame.stop(); // leaving a song stops its music
    hud.classList.toggle('hidden', next !== 'ride');
    document.body.classList.toggle('riding', next === 'ride'); // drives the portrait "turn sideways" prompt
    touchUi.classList.toggle('hidden', !touchVisible());
    document.body.classList.toggle('touch-on', touchVisible()); // Ghost Girl moves up above LEFT/RIGHT
    if (next !== 'ride') cheer.stop();
    if (next !== 'station') station.stop();
    if (next === 'menu') refreshMenu(); // which ride glows, what is locked
    if (next !== 'story') story.stop();
    if (next !== 'ride') stopTutorialVoice();
    updateRotate();
    if (next === 'ride') {
      // Plain ASCII separators so the hint never renders garbled.
      $('hud-hint').textContent = touchVisible() || review ? ''
        : board.status === 'ready' ? 'Board: lean = lane | toes/heels = speed | grabs by itself | Esc: menu'
        : pico.recentlyUsed() ? 'Stick: lane and speed | Trigger or A: grab | Menu: back'
        : 'W/S: speed | A/D: lane | Space: grab | Esc: menu';
    }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); // Space must not re-click a button
  }

  // ---- Landscape on phones ----
  // Browsers only allow a screen-orientation lock while fullscreen, and only after a tap or key press,
  // so it is asked for here, on Start. Android Chrome honours it. iPhone Safari does not (no orientation
  // lock on the web), so the CSS "turn your phone sideways" prompt covers that case. Failure is silent.
  function goLandscape() {
    if (!isTouchDevice || review) return;
    try {
      const el = document.documentElement;
      const fs = !document.fullscreenElement && el.requestFullscreen
        ? el.requestFullscreen({ navigationUI: 'hide' }) : Promise.resolve();
      Promise.resolve(fs)
        .then(() => (screen.orientation && screen.orientation.lock ? screen.orientation.lock('landscape') : null))
        .catch(() => {});
    } catch (e) { /* not supported: the rotate prompt covers it */ }
  }

  // ---- "Turn your phone sideways" (Director's play test, Dec 3: it showed over the story in landscape) ----
  // Shown only on a touch screen that really is portrait (taller than wide, by both the viewport and the
  // screen orientation when the browser reports one), after Start, never during a story clip. A tap closes it
  // until the phone is turned again.
  let rotateClosed = false;
  function isPortrait() {
    const tall = window.innerHeight > window.innerWidth;
    const t = screen.orientation && screen.orientation.type;
    return t ? tall && t.indexOf('portrait') === 0 : tall;
  }
  function updateRotate() {
    if (!isPortrait()) rotateClosed = false; // turned to landscape: ask again next time it goes upright
    const ask = isTouchDevice && !review && document.body.classList.contains('started') &&
      mode !== 'story' && !rotateClosed && isPortrait();
    document.body.classList.toggle('ask-rotate', ask);
  }
  $('rotate').addEventListener('click', () => { rotateClosed = true; updateRotate(); });
  window.addEventListener('resize', updateRotate);
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', updateRotate);

  // ---- Ghost Girl explains steering and grabbing as the FIRST cart ride starts (Director's play test, Dec 3) ----
  let tutorialVoice = null;
  function playTutorialVoice() {
    const src = ST.MANIFEST && ST.MANIFEST.voice && ST.MANIFEST.voice.tutorial;
    if (!src) return;
    try {
      stopTutorialVoice();
      const a = new Audio(src);
      a.volume = 0.9;
      tutorialVoice = a;
      ST.Audio.duck(true); // music down while she speaks
      const done = () => { if (tutorialVoice === a) { tutorialVoice = null; ST.Audio.duck(false); } };
      a.addEventListener('ended', done);
      a.addEventListener('error', done); // no file: the ride simply carries on
      const p = a.play();
      if (p && p.catch) p.catch(done);
    } catch (_) { ST.Audio.duck(false); }
  }
  function stopTutorialVoice() {
    if (tutorialVoice) { try { tutorialVoice.pause(); } catch (_) { /* ignore */ } tutorialVoice = null; }
    ST.Audio.duck(false);
  }

  // ---- The automatic first-time flow (Director's play test, Dec 3 8 pm): no clicks needed ----
  // Title -> story-1-2 -> first cart ride (short, with Ghost Girl's voice) -> story-3 -> story-4 -> Quick Play ->
  // results -> station lights up -> First Visitor -> story-5 -> menu. Only Skip and "Tap to begin" are optional.
  let autoFlow = false;
  // Run fn once the cart ride's core art has loaded (or its 10 s wait has passed).
  function whenReady(fn) { if (startReady) fn(); else setTimeout(() => whenReady(fn), 200); }

  // ---- The short cart ride ends after CONFIG.cartRideSec of riding (decision B4, plan part A) ----
  // The first cart ride uses CONFIG.firstCartRideSec instead (45 s).
  let rideTime = 0;
  let rideLen = 0;
  let rideOver = false; // set once the ride has ended, so the end runs once while the next screen fades in
  function endCartRide() {
    rideOver = true;
    ST.Audio.play('station'); // arriving at the station
    unlock.finishCart();       // the menu now points to the Rhythm Ride
    // Director, Dec 3 evening: story-3 plays after the FIRST cart ride (then the station, if it is ready).
    // First-time flow: story-3, then story-4, then Quick Play starts by itself.
    if (autoFlow) { storyOnce('gathering', () => storyOnce('hallway', () => playSong(quickSong()))); return; }
    storyOnce('gathering', () => afterRide(() => { fadeTo('menu'); refreshMenu(); }));
  }

  // choice (station picker, after the unlock): { route: 'cave' | 'alt', lantern: colour or null }.
  function startRide(choice) {
    if (!startReady) return;
    goLandscape();
    ST.Audio.unlock();
    ride.reset();
    if (choice && choice.route) ride.setChoice(choice);
    input.resetLane(1); // every ride starts in the middle lane
    rideTime = 0;
    rideOver = false;
    const first = !unlock.cartDone;
    rideLen = first ? (ST.CONFIG.firstCartRideSec || ST.CONFIG.cartRideSec) : ST.CONFIG.cartRideSec;
    // First cart ride only: extra guaranteed keys and more gems (config.js firstRun), so the funnel reaches the unlock.
    const fr = ST.CONFIG.firstRun;
    if (first && fr) ride.setBoost({ keysAt: fr.cartKeysAt, weights: fr.cartWeights });
    updateHud();
    show('ride');
    cheer.start(); // Ghost Girl: "Grab the lanterns as they glide by!"
    if (first) {
      playTutorialVoice(); // Ghost Girl, the conductor, explains steering and grabbing
      if (artMode && !rhythmArtAsked) { rhythmArtAsked = true; ST.Assets.load('rhythm'); } // ready for the Quick Play after
    }
  }

  // Review screenshots: jump straight to one moment, with menus and debug hidden (unless &debug=1).
  function beginReview() {
    startReady = true;
    if (review === 'rhythm' || review === 'rhythm-tutorial') { // the Rhythm Ride (Quick Play, or the Tutorial), for screenshots
      const song = review === 'rhythm' ? { key: 'main-theme', title: 'Quick Play: Spirit Town Rag', level: 0, every: 4 }
        : { key: 'main-theme', title: 'Tutorial: Spirit Town Rag', gentle: true, tutorial: true };
      const go = () => { playSong(song); if (params.get('debug') !== '1') debug.setVisible(false); };
      if (artMode) ST.Assets.load('rhythm').then(go); else go();
      return;
    }
    ride.reset();
    input.resetLane(1);
    show('ride');
    ride.forceReviewState(review);
    if (params.get('debug') !== '1') debug.setVisible(false);
  }

  // ---- Start flow (Director, Dec 2): title -> 20 s tutorial (first launch only) -> menu, with fades ----
  const fade = $('fade');
  let fading = false;
  // Fade to black, switch screens, fade back in. `then` runs once the new screen is showing.
  function fadeTo(next, then) {
    if (fading) return;
    if (reducedMotion) { show(next); if (then) then(); return; }
    fading = true;
    fade.classList.add('on');
    setTimeout(() => {
      show(next);
      if (then) then();
      fade.classList.remove('on');
      fading = false;
    }, 460);
  }
  const INTRO_KEY = 'spiritTown.introSeen';
  function introSeen() { try { return localStorage.getItem(INTRO_KEY) === 'yes'; } catch (_) { return false; } }
  const introVideo = $('intro-video');
  function endIntro() { if (mode === 'intro') fadeTo('menu'); }
  introVideo.addEventListener('ended', endIntro);
  introVideo.addEventListener('error', endIntro); // no clip: straight on to the menu
  $('btn-intro-skip').addEventListener('click', endIntro);
  // First launch: Start -> story-1-2 -> 20 s tutorial -> menu. Later launches: Start -> menu.
  function pressStart() {
    ST.Audio.unlock();
    goLandscape();                                       // phones: fullscreen + landscape, asked on this tap
    document.body.classList.add('started');              // from now on a phone held upright sees "turn sideways"
    new Image().src = 'assets/ui/menu-background.jpg';   // fetched while the story and tutorial play
    // Director's play test, Dec 3 8 pm: a new player goes story-1-2 -> straight into the first cart ride, with
    // Ghost Girl's voice explaining the controls (the 20 s tutorial clip stays under How to Play).
    if (!unlock.unlocked && !unlock.cartDone && !unlock.quickDone) {
      autoFlow = true;
      try { localStorage.setItem(INTRO_KEY, 'yes'); } catch (_) { /* storage blocked */ }
      storyOnce('opening', () => whenReady(() => startRide()));
      return;
    }
    // Dec 3 evening: a fresh save plays story-1-2 first, then (first launch only) the 20 s tutorial, then the menu.
    storyOnce('opening', () => {
      if (introSeen()) { fadeTo('menu'); return; }
      try { localStorage.setItem(INTRO_KEY, 'yes'); } catch (_) { /* storage blocked: it may show again next visit */ }
      fadeTo('intro', () => {
        try { introVideo.currentTime = 0; const p = introVideo.play(); if (p && p.catch) p.catch(() => {}); } catch (_) { endIntro(); }
      });
    });
  }
  // "Story" in the menu: every chapter seen so far (the opening always), in order, then back to the menu.
  $('btn-story').addEventListener('click', () => {
    const ids = ST.Story.ORDER.filter((id, i) => i === 0 || storySeen.has(id));
    const next = (i) => { if (i >= ids.length) { fadeTo('menu'); return; } story.play(ids[i], () => next(i + 1)); };
    fadeTo('story', () => next(0));
  });
  $('btn-start').addEventListener('click', pressStart);
  startBtn.addEventListener('click', () => startRide());
  $('btn-board-help').addEventListener('click', () => show('board'));
  // ---- Rhythm Ride (Build 04) ----
  const pads = new ST.RhythmPads({ target: $('game'), board, settings: ST.CONFIG.rhythm });
  const rhythmGame = new ST.RhythmGame({
    renderer, assets: artMode ? ST.Assets : null, pads, board, settings: ST.CONFIG.rhythm,
    onDone: (r) => {
      if (r.song && r.song.quick) unlock.finishQuick(); // first-run stars end after one finished Quick Play
      // Director's play test, Dec 3 8 pm: the results first; if this song completed the unlock, the station
      // lights up a few seconds later by itself (any results button goes there straight away).
      const ready = !unlock.unlocked && ST.Unlock.ready(inventory.totals(), ST.CONFIG.unlock, unlock);
      showRhythmResults(r, ready);
      autoFlow = false;
    },
    // Gems and lanterns won in the Rhythm Ride go into the same saved collection as the cart ride's.
    onReward: (rw) => { if (rw.type === 'gem') inventory.add('gem', rw.id); else inventory.add('lantern'); showSavedTotals(); },
  });
  // Taps land on the floorboard drawn under the finger at the hit line (Director's play test, Dec 3).
  pads.laneAt = (x) => rhythmGame.view.laneAtX(x);
  pico.attachPads(pads); // controller buttons X Y A B press floorboards 1 to 4
  let lastSong = null;
  let rhythmArtAsked = false;
  $('btn-rhythm').addEventListener('click', () => {
    show('rhythm');
    if (artMode && !rhythmArtAsked) {
      rhythmArtAsked = true;
      $('rr-loading').textContent = 'Loading the hallway...';
      ST.Assets.load('rhythm').then((c) => { $('rr-loading').textContent = c.failed ? 'Some hallway art is missing; simple shapes fill in.' : ''; });
    }
  });
  function playSong(song) {
    ST.Audio.unlock();
    if (!rhythmGame.start(song)) {
      if (mode !== 'rhythm') show('rhythm'); // e.g. straight after story-4: back to the song list, never a blank screen
      $('rr-loading').textContent = 'That song is not available.';
      return;
    }
    lastSong = song;
    show('rhythmPlay');
  }
  const pickText = (id) => { const s = $(id); return s.options[s.selectedIndex].text; };
  // Styles a song really has (music update, Dec 2: country for two songs, K-pop for Maple Leaf Rag), and the
  // chosen version's length on the Play button (the new pop, rock, country and K-pop are about a minute).
  function refreshSongPick() {
    const song = $('rr-song').value, style = $('rr-style');
    for (const o of style.options) o.hidden = !(ST.BEATMAPS && ST.BEATMAPS[song + '/' + o.value]);
    if (style.selectedOptions[0] && style.selectedOptions[0].hidden) style.value = 'piano';
    const map = ST.BEATMAPS && ST.BEATMAPS[song + '/' + style.value];
    const sec = map ? Math.round(map.duration) : 0;
    $('rr-length').textContent = !sec ? '' : sec < 90 ? `(${sec} s)` : `(about ${Math.round(sec / 60)} min)`;
  }
  $('rr-song').addEventListener('change', refreshSongPick);
  $('rr-style').addEventListener('change', refreshSongPick);
  refreshSongPick();
  const level = () => Number($('rr-level').value) || 0;
  // Director, Dec 1: the main theme plays in the Tutorial and Quick Play (one minute each).
  // Dec 4: the Tutorial is a fixed corner-by-corner pattern (config.js rhythmTutorial); the theme repeats under it.
  $('btn-rr-tutorial').addEventListener('click', () => playSong({ key: 'main-theme', title: 'Tutorial: Spirit Town Rag', gentle: true, tutorial: true }));
  // Dec 2 test (Director): Quick Play uses only a quarter of the beats (every 4th easy note, about 2.3 s apart).
  // Dec 3: the first Quick Play gives a star for every 5 caught (config.js firstRun), so the funnel reaches the unlock.
  const quickSong = () => ({ key: 'main-theme', title: 'Quick Play: Spirit Town Rag', level: 0, every: 4,
    quick: true, starEvery: unlock.quickDone ? 0 : (ST.CONFIG.firstRun && ST.CONFIG.firstRun.quickStarEvery) || 0 });
  // Director, Dec 3 evening: story-4 plays right before the FIRST Quick Play. Its last frame is the hallway,
  // so the song starts straight after it, with no fade.
  $('btn-rr-quick').addEventListener('click', () => storyOnce('hallway', () => playSong(quickSong())));
  $('btn-rr-song').addEventListener('click', () => playSong({
    key: $('rr-song').value + '/' + $('rr-style').value,
    title: pickText('rr-song') + ' (' + pickText('rr-style') + ', ' + pickText('rr-level') + ')', level: level(),
  }));
  // stationNext: this song completed the unlock, so the station lights up after a short pause by itself.
  let stationTimer = null;
  function goStationNow() {
    if (!stationTimer) return false;
    clearTimeout(stationTimer);
    stationTimer = null;
    playStation();
    return true;
  }
  // While the station is waiting, any results button goes to it instead (capture phase, before their own handlers).
  screens.rhythmDone.addEventListener('click', (e) => {
    if (stationTimer && e.target.closest('button')) { e.stopPropagation(); e.preventDefault(); goStationNow(); }
  }, true);
  function showRhythmResults(r, stationNext) {
    const share = r.total ? r.lit / r.total : 0;
    // Tutorial (Director, Dec 4): no "of N", nothing about misses.
    if (r.song && r.song.tutorial) {
      $('rr-done-title').textContent = 'Tutorial done!';
      $('rr-done-text').textContent = `You caught ${r.lit} floorboard${r.lit === 1 ? '' : 's'} and won ${r.gems} gem${r.gems === 1 ? '' : 's'}` +
        ` and ${r.lanterns} lantern${r.lanterns === 1 ? '' : 's'}` + (r.stars ? `, plus ${r.stars} rare star gem${r.stars === 1 ? '' : 's'}` : '') +
        '. They are saved with your collection. Quick Play is next whenever you are ready.' + (stationNext ? ' Listen... the station is waking up!' : '');
      show('rhythmDone');
      if (stationTimer) { clearTimeout(stationTimer); stationTimer = null; }
      if (stationNext) stationTimer = setTimeout(() => { stationTimer = 1; goStationNow(); }, 6000);
      return;
    }
    $('rr-done-title').textContent = share >= 0.8 ? 'Wonderful dancing!' : share >= 0.4 ? 'Lovely dancing!' : 'What a nice stroll!';
    $('rr-done-text').textContent = `${r.title}: you caught ${r.lit} of ${r.total} floorboards` +
      (r.perfect ? ` (${r.perfect} right on the beat)` : '') + ` and won ${r.gems} gem${r.gems === 1 ? '' : 's'}, ` +
      `${r.lanterns} lantern${r.lanterns === 1 ? '' : 's'}` + (r.stars ? ` and ${r.stars} rare star gem${r.stars === 1 ? '' : 's'}` : '') +
      `. Longest run: ${r.best}. They are saved with your collection.` +
      (stationNext ? ' Listen... the station is waking up!' : '');
    show('rhythmDone');
    if (stationTimer) { clearTimeout(stationTimer); stationTimer = null; }
    if (stationNext) stationTimer = setTimeout(() => { stationTimer = 1; goStationNow(); }, 6000);
  }
  $('btn-rr-again').addEventListener('click', () => { if (lastSong) playSong(lastSong); });
  $('btn-rr-menu').addEventListener('click', () => show('rhythm'));
  $('btn-settings').addEventListener('click', () => show('settings'));

  // ---- How to Play: the 20 s tutorial clip. The title music pauses while it shows (it has its own voice). ----
  const howtoVideo = $('howto-video');
  howtoVideo.addEventListener('error', () => { $('howto-missing').hidden = false; });
  $('btn-howto').addEventListener('click', () => {
    show('howto');
    try { howtoVideo.currentTime = 0; const p = howtoVideo.play(); if (p && p.catch) p.catch(() => {}); } catch (_) { /* controls still work */ }
  });
  $('btn-howto-ride').addEventListener('click', () => { howtoVideo.pause(); startRide(); });

  document.querySelectorAll('.back').forEach((b) => b.addEventListener('click', () => show('menu')));
  $('btn-menu').addEventListener('click', () => show('menu'));

  function updateTouchLabel() { $('btn-touch').textContent = 'Touch controls: ' + touchPref; }
  $('btn-touch').addEventListener('click', () => {
    touchPref = touchPref === 'auto' ? 'on' : touchPref === 'on' ? 'off' : 'auto';
    updateTouchLabel();
  });
  updateTouchLabel();

  function toggleDebug() {
    debug.setVisible(!debug.visible);
    $('btn-debug').textContent = 'Debug: ' + (debug.visible ? 'on' : 'off');
  }
  $('btn-debug').addEventListener('click', toggleDebug);

  window.addEventListener('keydown', (e) => {
    if (e.code === 'F3') { e.preventDefault(); toggleDebug(); }
    else if (e.code === 'Escape' && mode === 'station' && screens.station.classList.contains('s-pick')) show('menu'); // leave the picker
    else if (mode === 'story' || mode === 'station') return; // those screens handle their own keys (Esc skips)
    else if (e.code === 'Escape' && mode === 'rhythmDone' && goStationNow()) return; // the unlock is never skipped
    else if (e.code === 'Escape' && mode === 'rhythmPlay') show('rhythm'); // stop the song, back to the song list
    else if (e.code === 'Escape' && mode === 'intro') endIntro();
    else if (e.code === 'Escape' && mode !== 'title' && mode !== 'menu') show('menu');
    else if (e.code === 'Enter' && mode === 'title') { e.preventDefault(); pressStart(); }
    else if (e.code === 'KeyC' && !e.repeat) board.recentre(); // re-centre the board any time (does nothing without one)
  });

  // ---- Worst frame time over the last 5 seconds (R7.6, R8.2) ----
  const frameLog = []; // [timestamp ms, frame ms]
  function worstFrame(now, ms) {
    frameLog.push([now, ms]);
    while (frameLog.length && now - frameLog[0][0] > 5000) frameLog.shift();
    let worst = 0;
    for (const f of frameLog) if (f[1] > worst) worst = f[1];
    return worst;
  }

  // ---- Main loop ----
  const OPAQUE_SCREENS = new Set(['title', 'menu', 'story', 'station', 'intro']);
  const tunnelChip = $('hud-tunnel');
  let lastChip = '';
  let last = performance.now();
  function frame(now) {
    const rawMs = now - last;
    const dt = Math.min(0.05, rawMs / 1000);
    last = now;

    // Always poll, so the debug readout responds on every screen.
    const state = input.poll();
    const worst = worstFrame(now, rawMs);
    debug.update(state, input.sources, Object.assign({ art: artSummary(), route: ride.route, worstMs: worst }, boardDebug()));
    hudBoard.classList.toggle('hidden', mode !== 'ride' || now > hudBoardUntil);

    if (mode !== 'ride') ST.Audio.roll(false); // the rolling loop only plays during the cart ride
    if (mode === 'rhythmPlay') {
      rhythmGame.frame(now);  // the Rhythm Ride draws its own scene
      requestAnimationFrame(frame);
      return;
    }
    if (mode === 'rhythm' || mode === 'rhythmDone') {
      rhythmGame.view.drawIdle(mode === 'rhythmDone'); // the long hallway behind the song list; the window behind the results
      requestAnimationFrame(frame);
      return;
    }
    if (mode === 'ride') {
      ride.autoGrab = ST.CONFIG.board.autoGrab && board.wantsAutoGrab(); // board players collect by themselves
      ride.sideAllowed = artMode && ST.Assets.ready('side'); // the waterfall route's side view, once its art is in
      const routeBefore = ride.route;
      ride.update(dt, state, true);
      ST.Audio.roll(true, ride.currentSpeed / ST.RIDE_TUNING.BASE_SPEED); // quiet rolling loop, follows speed
      let collectedNow = false;
      for (const ev of ride.events) {
        if (ev === 'whiff') ST.Audio.play('whiff');
        else if (ev === 'route:cave' || (ev === 'route:open' && routeBefore === 'cave')) ST.Audio.play('whoosh'); // into or out of the cave
        else if (ev === 'collect:lantern') { ST.Audio.play('lantern'); inventory.add('lantern'); collectedNow = true; cheer.lantern(); }
        else if (ev === 'collect:key') { ST.Audio.play('key'); inventory.add('key'); collectedNow = true; }
        else if (ev === 'collect:gem') ST.Audio.play('gem');
        else if (ev.indexOf('collect:gem:') === 0) { inventory.add('gem', ev.slice(12)); collectedNow = true; }
      }
      if (collectedNow) { updateHud(); showSavedTotals(); }
      // The short ride ends here (review screenshots never end).
      rideTime += dt;
      // Director, Dec 3: the first ride waits for Ghost Girl to finish explaining (about 60 s), up to firstCartMaxSec.
      const voiceBusy = tutorialVoice && rideTime < (ST.CONFIG.firstCartMaxSec || 75);
      if (!review && !rideOver && rideLen && rideTime >= rideLen && !voiceBusy) endCartRide();
      // "Tunnel ahead" cue (R5.10): informational only.
      // Plan part C1: no lane names; an arrow shows which lane the tunnel is in.
      const chip = ride.arch ? 'Tunnel ahead ' + TUNNEL_ARROWS[ride.arch.lane] : '';
      if (chip !== lastChip) {
        tunnelChip.textContent = chip;
        tunnelChip.classList.toggle('hidden', !chip);
        lastChip = chip;
      }
    } else {
      ride.update(dt, idleInput, false); // gentle idle drift behind menus, no tunnels
    }
    // Plan part B: the title, menu, story, station and tutorial cover the whole screen with their own pictures,
    // so the ride is not drawn behind them (no rails or lane labels behind the title).
    if (!OPAQUE_SCREENS.has(mode)) renderer.draw(ride, now / 1000, { grabHint });
    requestAnimationFrame(frame);
  }

  // ?screen=menu (or board, settings, ...) opens that screen directly, for review screenshots.
  // ?storyshot=<chapter>[&still=1] holds one story chapter still, for tools/story-shots.ps1.
  // ?screen=station-pick opens the station picker (review only).
  const firstScreen = params.get('screen');
  const storyShot = params.get('storyshot');
  if (storyShot && ST.Story.CHAPTERS[storyShot]) { show('story'); story.review(storyShot, params.get('still') === '1'); }
  else if (firstScreen === 'station-pick') openPicker();
  else show(firstScreen && screens[firstScreen] ? firstScreen : 'title');
  // Review screenshots: ?hover=<id,id> and ?press=<id> show plate buttons mid-hover and pressed.
  (params.get('hover') || '').split(',').forEach((id) => { const el = id && document.getElementById(id); if (el) el.classList.add('force-hover'); });
  (params.get('press') || '').split(',').forEach((id) => { const el = id && document.getElementById(id); if (el) el.classList.add('force-press'); });
  requestAnimationFrame(frame);

  ST.debugApi = { input, ride, renderer }; // for manual checks in the browser console
})(window.SpiritTown = window.SpiritTown || {});
