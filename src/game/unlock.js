/*
 * Station unlock (Director's plan, Dec 3, part A). Pure rules plus a small saved flag.
 * The station lights up once the saved totals across both rides reach the numbers in config.js
 * (CONFIG.unlock: 10 lanterns, 10 gems, 5 keys, 3 stars). Stars are the rare star gems; "gems" are the
 * other four colours, so a star is never counted twice.
 * Storage is passed in (tests use a fake). Blocked storage never throws: the unlock lasts this visit.
 */
(function (ST) {
  'use strict';

  const KEY = 'spiritTown.unlocked';     // 'yes' once the station has lit up
  const CART_KEY = 'spiritTown.cartDone'; // 'yes' after the first finished cart ride (menu steers to the Rhythm Ride)
  const QUICK_KEY = 'spiritTown.quickDone'; // 'yes' after the first finished Quick Play (first-run stars end)

  // What counts toward the unlock, from inventory totals.
  function counts(t) {
    const star = (t.gem && t.gem.star) || 0;
    return { lantern: t.lantern || 0, gem: (t.gemTotal || 0) - star, key: t.key || 0, star };
  }

  // True when every count has reached its number.
  function reached(t, need) {
    const c = counts(t);
    return ['lantern', 'gem', 'key', 'star'].every((k) => c[k] >= (need[k] || 0));
  }

  // Director, Dec 3 evening: the station lights up only once BOTH first rides are played (the first cart ride and
  // the first Quick Play) AND the totals are reached. `flags` is makeFlags() or any {cartDone, quickDone}.
  function ready(t, need, flags) {
    return !!(flags && flags.cartDone && flags.quickDone) && reached(t, need);
  }

  // "4 of 10 lanterns ..." pieces, for the menu hint.
  function progress(t, need) {
    const c = counts(t);
    return ['lantern', 'gem', 'key', 'star'].map((k) => ({ kind: k, have: Math.min(c[k], need[k] || 0), need: need[k] || 0 }));
  }

  function makeFlags(storage) {
    const mem = {};
    const get = (k) => { try { return storage ? storage.getItem(k) : mem[k] || null; } catch (_) { return mem[k] || null; } };
    const set = (k, v) => { mem[k] = v; try { if (storage) storage.setItem(k, v); } catch (_) { /* this visit only */ } };
    const del = (k) => { delete mem[k]; try { if (storage) storage.removeItem(k); } catch (_) { /* ignore */ } };
    return {
      get unlocked() { return get(KEY) === 'yes' || mem[KEY] === 'yes'; },
      get cartDone() { return get(CART_KEY) === 'yes' || mem[CART_KEY] === 'yes'; },
      get quickDone() { return get(QUICK_KEY) === 'yes' || mem[QUICK_KEY] === 'yes'; },
      unlock() { set(KEY, 'yes'); },
      finishCart() { set(CART_KEY, 'yes'); },
      finishQuick() { set(QUICK_KEY, 'yes'); },
      clear() { del(KEY); del(CART_KEY); del(QUICK_KEY); }, // Settings > "Clear saved items"
    };
  }

  let store = null;
  try { store = (typeof window !== 'undefined' && window.localStorage) || null; } catch (_) { store = null; }

  ST.Unlock = { KEY, CART_KEY, QUICK_KEY, counts, reached, ready, progress, makeFlags, flags: makeFlags(store) };
})(window.SpiritTown = window.SpiritTown || {});
