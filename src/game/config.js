/*
 * Ride settings. Nothing here is a final decision; change values freely.
 * To override without editing this file, define window.SPIRIT_CONFIG before the scripts load.
 * null = "not decided / not enforced". Build 02 never ends the ride.
 */
(function (ST) {
  'use strict';

  const DEFAULTS = {
    // Not decided yet
    rideLength: null,
    tunnelCount: null,      // null = unlimited tunnels
    collectGoal: null,
    endCondition: null,

    // Tunnels (starting values approved Nov 27, 2026). "Seconds" are measured at cruise speed.
    tunnelEnabled: true,
    firstTunnelSec: 10,     // first arch reaches the cart about this far into the ride
    tunnelGapSec: [15, 25], // from the end of one route until the next arch arrives
    tunnelLane: 'random',   // 'random', or 0 / 1 / 2 for a fixed lane
    routeSec: 12,           // length of the cave or the alternate route
    fadeSec: 0.6,           // cross-fade into and out of a route (never below 0.5 s)

    // Grabbing. Same as Build 01. Gentle / Standard / Playful will set this later.
    grabWindow: { near: -1, far: 7 },

    // Pickups (Build 02 part 2, approved Nov 28, 2026). Starting values, easy to change.
    pickups: {
      weights: { lantern: 0.70, gem: 0.25, key: 0.05 }, // spawn mix on the open track
      // 12/1 art. Director, Dec 1: "for now they all show up" (all lantern kinds, picked evenly).
      // Which are common or rare is not decided yet: to change it, repeat a name to make it more common.
      lanternKinds: ['basic', 'lit', 'spirit', 'purpleCrystal', 'starGold', 'starPink', 'starPurple', 'moonBlue', 'butterflyTeal'],
      // Gems, picked evenly. 'star' is the rare iridescent star (Director, Dec 1: add it as a fifth gem).
      // Its rarity is not decided: to make it rarer, list the other colours more than once.
      gemColors: ['blue', 'gold', 'pink', 'purple', 'star'],
      routeKey: true,       // one guaranteed key on every cave AND every waterfall route
      routeKeyAt: 0.1,      // how far into the route the key appears (0..1); at cruise it reaches the cart about 80% of the way through
      minLaneGap: 10,       // world units: never two pickups in the same lane closer than this
      spawnEverySec: [2.2, 3.2], // time between spawns. Dec 1: was 1.4-2.2; Director found pickups too close together
      // Future uses, recorded here and NOT built in part 2:
      //   lantern -> lights and restores the railway at arrival (Build 05 ending)
      //   key     -> opens the house and secrets in Town (Build 05)
      //   gem     -> decorations (later build)
    },

    // Wii Balance Board, seated (Build 03, approved by the Director Dec 1). All values are measured from the
    // player's own resting position ("sit comfortably" step). Set from the Dec 1 recordings 3 and 4, where the
    // Director's leans from rest reached about 0.34-0.55 left, 0.37-0.43 right, 1.1-1.3 toes, 0.6 heels,
    // and sitting still varied by under 0.03.
    board: {
      onKg: 3,            // total weight above this = someone is on the board (same as the transmitter setting)
      laneOn: 0.18,       // lean left/right this far to step one lane. Dec 1: was 0.22; Director found leaning LEFT hard
      laneOff: 0.08,      // come back inside this before the next step (holding a lean never skips two lanes)
      speedDead: 0.10,    // toes/heels inside this = cruise
      speedFull: 0.45,    // toes/heels this far = full faster/slower
      smoothSec: 0.1,     // smoothing, so a twitch does not jerk the cart
      flipX: false,       // swap left and right (recordings show it is not needed for the Director's board)
      centreSec: 3,       // length of the "sit comfortably" step
      stallSec: 0.5,      // no readings for this long = treated as disconnected
      autoGrab: true,     // board players collect automatically in their lane (Director, Dec 1)
      autoGrabZ: 1.5,     // how close a pickup comes before it is collected automatically (inside the grab window)
    },

    // Rhythm Ride (Build 04). Starting values, easy to change.
    rhythm: {
      offsetSec: 0,       // shift every note later (+) or earlier (-) if presses feel early or late on a device
      cornerOn: 0.25,     // board: lean this far from rest toward a corner to press that floorboard
      cornerOff: 0.12,    // board: come back inside this before the next corner press
      // Dec 4 (seated foot presses did not register): once the board has been centred, a corner press is that
      // corner gaining this share of the player's RESTING weight (0.12 of 8.5 kg seated feet = about 1 kg),
      // and it re-arms below cornerPressOff. cornerOn / cornerOff above are only used with an older saved centre.
      cornerPressOn: 0.12,
      cornerPressOff: 0.06,
      // Music update, Dec 2: if a song's Easy notes are on average farther apart than this (seconds), Easy uses
      // the song's downbeats instead. Catches the_entertainer rock (4.9 s), frog_legs_rag country (4.5 s) and
      // maple_leaf_rag pop (2.5 s); every other song keeps its own Easy notes.
      sparseGapSec: 2.0,
    },

    // Rhythm Ride TUTORIAL (Director, Dec 4): a fixed, slow pattern on the main theme's beat instead of random
    // floorboards. All values are in beats of the song (104 BPM, so one beat is about 0.58 s).
    //   Rounds 1-3 (counts 4, 2, 1): left toes, left heel, right heel, right toes, each `count` times, then
    //   alternating toes (left, right) `count` pairs, then alternating heels `count` pairs. Round 4: a short mix.
    rhythmTutorial: {
      counts: [4, 2, 1],   // presses per corner in rounds 1, 2 and 3
      randomCount: 8,      // presses in round 4 (the mix)
      stepBeats: 2,        // beats from one press to the next inside a move (2 = about 1.15 s, slow and steady)
      changeBeats: 2,      // at least this many beats before pressing a DIFFERENT corner
      restBeats: 2,        // extra beats of rest between moves (at least 2)
      roundRestBeats: 4,   // extra beats of rest between rounds (at least 4)
      leadBeats: 4,        // beats of music before the first press
      cueBeats: 1,         // the corner's name shows this many beats before its floorboard lights
      lightBeats: 1,       // the floorboard lights this many beats before it should be pressed
      seed: 11,            // round 4's mix (same seed = same mix every time)
    },

    // Station unlock (Director's plan, Dec 3, part A): saved totals across both rides. Stars = rare star gems;
    // "gem" counts the other colours.
    unlock: { lantern: 10, gem: 10, key: 5, star: 3 },
    // A short cart ride for judges (decision B4: about 90 s). The ride ends at this many seconds of riding,
    // then the station lights up if the totals are reached, otherwise the menu points to the Rhythm Ride.
    cartRideSec: 90,
    // Director's play test, Dec 3 8 pm: the FIRST cart ride (the automatic first-time flow) is shorter.
    // It also runs on until Ghost Girl's tutorial voice (about 60 s) has finished, but never past firstCartMaxSec.
    firstCartRideSec: 45,
    firstCartMaxSec: 75,
    // First runs only (Director, Dec 3): the first cart ride and the first Quick Play together always reach the
    // unlock when the player catches most items. After the first run of each, the normal amounts apply.
    firstRun: {
      // Seconds of riding: extra guaranteed keys (on top of tunnel keys). A key takes about 9 s to reach the cart,
      // so the last one appears by 33 s and still arrives inside the 45 s first ride.
      cartKeysAt: [3, 9, 15, 21, 27, 33],
      cartWeights: { lantern: 0.55, gem: 0.40, key: 0.05 }, // more gems on the first cart ride
      quickStarEvery: 5,                                   // first Quick Play: a star for every 5 floorboards caught (no streak needed)
    },
    // Station picker (Director, Dec 3 evening, after the unlock): a lantern colour makes that colour's lanterns
    // the most common. Which lantern pictures belong to each colour, and the chosen colour's share of lanterns.
    // "none" = every lantern kind, evenly (the normal ride).
    lanternColors: {
      amber: ['basic', 'lit', 'starGold'],
      teal: ['butterflyTeal', 'spirit', 'moonBlue'],
      pink: ['starPink'],
      violet: ['purpleCrystal', 'starPurple'],
    },
    chosenLanternShare: 0.7,

    // Layout rebuild (plan part E). One camera and one scale sheet. Sizes are heights in LANE units at the cart
    // (lane = 1.5 m), except cart (a width). Lane spacing comes from the screen height only, so a narrow screen
    // shows less to the sides instead of a smaller world. Change any number to retune the look.
    layout: {
      enabled: true,        // false = the look before the rebuild (old camera, track picture and sizes)
      laneOfHeight: 0.42,   // lane spacing at the cart = this x screen height
      maxLaneOfWidth: 1 / 3.3, // ...but never wider than this x screen width, so all three lanes stay visible (portrait)
      sizes: {
        lampPost: 2.0, fence: 0.6, tree: 3.2, bush: 0.5, flowers: 0.5, rocks: 0.5, crystal: 0.8,
        waterfall: 5.0, cliff: 4.5, station: 6.0,
        lantern: 0.45, gem: 0.35, key: 0.4,
        cart: 0.63,         // Dec 3 evening: was 0.9 (Cat Girl showed only her ears); 70% to start, Director tunes
      },
      // World units from one tie to the next (track-3lane-tile.jpg has 16 ties per repeat). 0.7 gives ties about
      // 40 px apart at the cart on a 1080 px screen, so the track looks foreshortened instead of stretched.
      tieZ: 0.7,
      // Gentle bends: each slice of track (and everything on it) shifts sideways by bend x z^2 lanes.
      // The bend drifts slowly between left and right. 0 = straight.
      bend: 0.00035,
      bendPeriod: 900,      // world units for one full left-right-left swing
      // Dec 4: the tunnel arch grows with depth like the ties and passes off the screen as the cart goes through.
      // false = the earlier steady growth (Dec 2). archLanes = its width in lanes at the cart.
      archDepthScale: true,
      archLanes: 1.3,
    },

    // Side view (plan part E5; Director, Dec 3 11:29 pm: shown when the cart takes the waterfall route instead of a
    // tunnel). from / to = which part of the route (0..1) is seen from the side; the turn fades in and out.
    // Sizes are shares of the screen height. enabled: false = the forward view all the way, as before.
    sideView: {
      enabled: true, from: 0.15, to: 0.85,
      trackH: 0.12,        // the rail strip (plan: about 0.12 of the screen height)
      trackTop: 0.78,      // where the top of the rail strip sits, down the screen
      cartH: 0.34,         // the cart with Cat Girl
      cartX: 0.3,          // the cart's centre, across the screen
      fenceH: 0.22,        // the fence-and-waterfall strip just behind the track
      panoramaH: 0.72,     // the far waterfalls
    },

    seed: 1,                // same seed = same tunnel lanes and scenery
  };

  const user = (typeof window !== 'undefined' && window.SPIRIT_CONFIG) || {};
  const cfg = Object.assign({}, DEFAULTS, user);
  cfg.grabWindow = Object.assign({}, DEFAULTS.grabWindow, user.grabWindow || {});
  cfg.fadeSec = Math.max(0.5, Number(cfg.fadeSec) || 0.5); // comfort floor (R8)
  cfg.board = Object.assign({}, DEFAULTS.board, user.board || {});
  cfg.rhythm = Object.assign({}, DEFAULTS.rhythm, user.rhythm || {});
  cfg.rhythmTutorial = Object.assign({}, DEFAULTS.rhythmTutorial, user.rhythmTutorial || {});
  // Comfort floors (Director, Dec 4): at least 2 beats between moves and 4 between rounds.
  cfg.rhythmTutorial.restBeats = Math.max(2, Number(cfg.rhythmTutorial.restBeats) || 2);
  cfg.rhythmTutorial.roundRestBeats = Math.max(4, Number(cfg.rhythmTutorial.roundRestBeats) || 4);
  cfg.unlock = Object.assign({}, DEFAULTS.unlock, user.unlock || {});
  cfg.firstRun = Object.assign({}, DEFAULTS.firstRun, user.firstRun || {});
  cfg.sideView = Object.assign({}, DEFAULTS.sideView, user.sideView || {});
  const ul = user.layout || {};
  cfg.layout = Object.assign({}, DEFAULTS.layout, ul);
  cfg.layout.sizes = Object.assign({}, DEFAULTS.layout.sizes, ul.sizes || {});

  // Pickups: merge, make the weights add up to 1, and keep pickups in one lane far enough apart
  // that two can never be in reach at once.
  const up = user.pickups || {};
  const p = cfg.pickups = Object.assign({}, DEFAULTS.pickups, up);
  p.weights = Object.assign({}, DEFAULTS.pickups.weights, up.weights || {});
  const total = (p.weights.lantern || 0) + (p.weights.gem || 0) + (p.weights.key || 0);
  if (total > 0) for (const k of ['lantern', 'gem', 'key']) p.weights[k] = (p.weights[k] || 0) / total;
  else p.weights = { lantern: 1, gem: 0, key: 0 };
  p.minLaneGap = Math.max(cfg.grabWindow.far - cfg.grabWindow.near, Number(p.minLaneGap) || 0);

  ST.CONFIG = cfg;
})(window.SpiritTown = window.SpiritTown || {});
