/*
 * Small seeded random number generator (mulberry32).
 * Same seed -> same sequence, so rides can be repeated exactly for review and recording.
 */
(function (ST) {
  'use strict';

  function makeRng(seed) {
    let a = (seed >>> 0) || 1;
    const next = function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    next.int = (n) => Math.floor(next() * n);          // 0 .. n-1
    next.range = (lo, hi) => lo + next() * (hi - lo);   // lo .. hi
    return next;
  }

  ST.makeRng = makeRng;
})(window.SpiritTown = window.SpiritTown || {});
