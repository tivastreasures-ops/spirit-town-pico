/*
 * Saved inventory: lanterns, keys and gems collected across rides, on this device.
 * This is the "persistent inventory" from the Master Decisions (section 3).
 * Nothing here is spent or unlocked yet; later builds (Town, Build 05) will use these counts.
 *
 * Storage is passed in, so tests can use a fake. If storage is missing or fails,
 * counts still work for this visit and `savedOk` is false. It never throws.
 */
(function (ST) {
  'use strict';

  const KEY = 'spiritTown.inventory.v1';
  const COLORS = ['blue', 'gold', 'pink', 'purple', 'star']; // 'star' added Dec 1 (rare iridescent star)

  function zero() { return { lantern: 0, key: 0, gem: { blue: 0, gold: 0, pink: 0, purple: 0, star: 0 } }; }
  const n = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);

  // Accept only the expected shape; anything else becomes zeros.
  function sanitize(raw) {
    const out = zero();
    if (!raw || typeof raw !== 'object' || raw.v !== 1) return out;
    out.lantern = n(raw.lantern);
    out.key = n(raw.key);
    const g = raw.gem && typeof raw.gem === 'object' ? raw.gem : {};
    for (const c of COLORS) out.gem[c] = n(g[c]);
    return out;
  }

  function makeInventory(storage) {
    let counts = zero();
    const inv = {
      savedOk: !!storage,

      load() {
        counts = zero();
        if (!storage) { inv.savedOk = false; return inv.totals(); }
        try {
          const text = storage.getItem(KEY);
          counts = text ? sanitize(JSON.parse(text)) : zero();
          inv.savedOk = true;
        } catch (_) {
          counts = zero();        // corrupt data or storage blocked: start fresh, keep playing
          inv.savedOk = false;
        }
        return inv.totals();
      },

      add(type, color) {
        if (type === 'gem') { if (COLORS.indexOf(color) >= 0) counts.gem[color] += 1; }
        else if (type === 'lantern' || type === 'key') counts[type] += 1;
        else return;
        save();
      },

      clear() { counts = zero(); save(); },

      totals() {
        const gem = Object.assign({}, counts.gem);
        return { lantern: counts.lantern, key: counts.key, gem, gemTotal: COLORS.reduce((s, c) => s + gem[c], 0) };
      },
    };

    function save() {
      if (!storage) { inv.savedOk = false; return; }
      try {
        storage.setItem(KEY, JSON.stringify({ v: 1, lantern: counts.lantern, key: counts.key, gem: counts.gem }));
        inv.savedOk = true;
      } catch (_) { inv.savedOk = false; } // full or blocked: counts stay for this visit
    }

    return inv;
  }

  // The game's inventory uses the browser's localStorage when it is available.
  let store = null;
  try { store = (typeof window !== 'undefined' && window.localStorage) || null; } catch (_) { store = null; }

  ST.INVENTORY_KEY = KEY;
  ST.makeInventory = makeInventory;
  ST.Inventory = makeInventory(store);
})(window.SpiritTown = window.SpiritTown || {});
