/*
 * Renderer (Canvas 2D).
 * Two modes, same geometry and gameplay:
 *   - placeholder mode: the Build 01 shapes, unchanged (used with ?placeholder=1)
 *   - art mode: track-world art drawn over the same lanes; any missing image falls back to a shape
 * Forward-facing view: three lanes run from the cart toward a vanishing point at the horizon.
 */
(function (ST) {
  'use strict';

  const FAR_Z = 80;
  const SEG = 6;        // spacing of cave wall segments (world units)
  const CAVE_MIN_Z = -2.5; // cave segments slide this far past the cart before they are dropped

  // Fixed star field so it does not shimmer between frames.
  const STARS = Array.from({ length: 70 }, (_, i) => {
    const r = (n) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
    return { x: r(1), y: r(2) * 0.9, s: 0.5 + r(3) * 1.5 };
  });

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const smooth = (v, a, b) => { const x = clamp01((v - a) / (b - a)); return x * x * (3 - 2 * x); };

  // Rounded rectangle with a fallback for older browsers.
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function glow(ctx, x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,216,121,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  // Extra scenery falls back to a core sprite until it loads (or if its file is missing).
  const SCENERY_FALLBACK = { treeWisp: 'tree', treeDroop: 'tree', rocksFlowers: 'rocks', rocksMossyFlowers: 'rocks', crystal: 'rocks' };
  // Plan part E2: which line of the scale sheet (config.js layout.sizes) each scenery picture uses.
  const SIZE_GROUP = {
    lamp: 'lampPost', fence: 'fence', tree: 'tree', treeWisp: 'tree', treeDroop: 'tree', treeMoon: 'tree',
    bush: 'bush', flowers: 'flowers', rocks: 'rocks', rocksFlowers: 'rocks', rocksMossyFlowers: 'rocks', crystal: 'crystal',
    waterfall: 'waterfall', cliffWide: 'cliff', cliffTall: 'cliff',
  };

  // How each pickup looks. `sprite` is the asset key; `h` is height in units of r (r = 20 px at the cart).
  const PICKUP_LOOK = {
    lantern: { sprite: 'pLantern', h: 3.4, glow: 'rgba(255,216,121,0.45)', readyGlow: 'rgba(255,170,220,0.55)' },
    key:     { sprite: 'pKey',     h: 3.6, glow: 'rgba(255,240,170,0.55)', readyGlow: 'rgba(255,250,210,0.75)' },
    blue:    { sprite: 'gemBlue',   h: 2.4, fill: '#6fb6ff', glow: 'rgba(120,180,255,0.45)', readyGlow: 'rgba(160,210,255,0.65)' },
    gold:    { sprite: 'gemGold',   h: 2.4, fill: '#ffd36a', glow: 'rgba(255,214,110,0.45)', readyGlow: 'rgba(255,232,160,0.65)' },
    pink:    { sprite: 'gemPink',   h: 2.4, fill: '#ff8fd0', glow: 'rgba(255,140,205,0.45)', readyGlow: 'rgba(255,185,225,0.65)' },
    purple:  { sprite: 'gemPurple', h: 2.4, fill: '#c48cff', glow: 'rgba(196,140,255,0.45)', readyGlow: 'rgba(220,185,255,0.65)' },
    star:    { sprite: 'gemStar',   h: 2.6, fill: '#cfe0ff', glow: 'rgba(200,220,255,0.55)', readyGlow: 'rgba(235,240,255,0.8)' },
  };
  // Glow colour for each lantern kind (the picture comes from 'lan_' + kind).
  const LANTERN_GLOW = {
    basic: 'rgba(230,190,120,0.30)', lit: 'rgba(255,216,121,0.45)', spirit: 'rgba(120,200,255,0.45)',
    purpleCrystal: 'rgba(200,130,255,0.45)', starGold: 'rgba(255,220,110,0.45)', starPink: 'rgba(255,150,210,0.45)',
    starPurple: 'rgba(200,150,255,0.45)', moonBlue: 'rgba(130,150,255,0.45)', butterflyTeal: 'rgba(110,230,220,0.45)',
  };

  // Drawn key (used until key art exists): ring bow, shaft, two teeth, with a slow twinkle.
  function drawKey(ctx, x, y, r, t) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#7a4a12'; ctx.lineWidth = r * 0.42;      // dark outline
    keyPath(ctx, x, y, r); ctx.stroke();
    ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = r * 0.24;      // gold
    keyPath(ctx, x, y, r); ctx.stroke();
    const tw = 0.5 + 0.5 * Math.sin(t * 3);                       // twinkle on the bow
    ctx.fillStyle = `rgba(255,255,240,${0.5 + 0.5 * tw})`;
    ctx.beginPath(); ctx.arc(x - r * 0.75, y - r * 0.2, r * 0.1 + r * 0.06 * tw, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function keyPath(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x - r * 0.6, y, r * 0.42, 0, Math.PI * 2);           // bow
    ctx.moveTo(x - r * 0.18, y); ctx.lineTo(x + r * 0.95, y);    // shaft
    ctx.moveTo(x + r * 0.55, y); ctx.lineTo(x + r * 0.55, y + r * 0.38); // tooth
    ctx.moveTo(x + r * 0.85, y); ctx.lineTo(x + r * 0.85, y + r * 0.3);  // tooth
  }

  // Drawn gem (used if a gem file is missing): a faceted diamond in its colour.
  function drawGem(ctx, x, y, r, fill) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - r * 0.8, y - r * 0.3); ctx.lineTo(x - r * 0.4, y - r * 0.8); ctx.lineTo(x + r * 0.4, y - r * 0.8);
    ctx.lineTo(x + r * 0.8, y - r * 0.3); ctx.lineTo(x, y + r * 0.9); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(1, r * 0.08); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - r * 0.8, y - r * 0.3); ctx.lineTo(x + r * 0.8, y - r * 0.3);
    ctx.moveTo(x - r * 0.25, y - r * 0.3); ctx.lineTo(x, y + r * 0.9); ctx.lineTo(x + r * 0.25, y - r * 0.3);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.stroke();
    ctx.restore();
  }

  // Draw an image with its bottom-left at (x, yBottom), optionally mirrored.
  function drawImg(ctx, img, x, yBottom, w, h, flip) {
    if (!flip) { ctx.drawImage(img, x, yBottom - h, w, h); return; }
    ctx.save(); ctx.translate(x + w, yBottom - h); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, w, h); ctx.restore();
  }

  class Renderer {
    // opts: { assets, artMode, reducedMotion, scenery }
    constructor(canvas, opts) {
      opts = opts || {};
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.assets = opts.assets || null;
      this.artMode = !!opts.artMode && !!this.assets;
      this.reducedMotion = !!opts.reducedMotion;
      this.scenery = opts.scenery || null;
      // Plan part E: one camera and one scale sheet (config.js layout).
      this.layout = (ST.CONFIG && ST.CONFIG.layout) || { laneOfHeight: 0.42, sizes: {}, tieZ: 0.7, bend: 0, bendPeriod: 900 };
      this.laneOfH = this.layout.laneOfHeight || 0.42;
      this.useLayout = this.artMode && this.layout.enabled !== false; // config.js layout.enabled switches part E off
      this.bendK = 0;
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }

    img(key) { return this.assets ? this.assets.get(key) : null; }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2); // cap for phone performance (R8)
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.canvas.width = Math.floor(this.w * dpr);
      this.canvas.height = Math.floor(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Perspective: z = 0 is the cart (scale 1); larger z shrinks toward the horizon.
    // minZ limits how close to the camera a point may come (Build 01 used -0.9).
    // Layout rebuild (plan part E1): lane spacing comes from the screen HEIGHT only, so a narrow screen shows
    // less to the sides instead of a smaller world. bendK bends the track: each distance shifts sideways by
    // bendK x z^2 lanes (0 at the cart), and everything drawn through proj() follows the same bend.
    proj(lane, z, minZ = -0.9) {
      const zz = Math.max(z, minZ);
      const scale = 1 / (1 + zz * 0.16);
      // Placeholder mode, and layout.enabled = false, keep the look from before the rebuild.
      // The width limit keeps all three lanes on screen on a phone held upright.
      const spacing = this.useLayout ? Math.min(this.h * this.laneOfH, this.w * (this.layout.maxLaneOfWidth || 1 / 3.3))
        : Math.min(this.w * 0.2, this.h * 0.42);
      const bend = this.bendK && zz > 0 ? this.bendK * zz * zz : 0;
      return {
        x: this.w / 2 + (lane - 1 + bend) * spacing * scale,
        y: this.horizon + (this.cartY - this.horizon) * scale,
        scale,
        spacing,
      };
    }

    // opts: { grabHint }
    draw(ride, t, opts) {
      opts = opts || {};
      this.grabHint = opts.grabHint !== false;
      this.horizon = this.h * 0.36;
      this.cartY = this.h * 0.74;
      // The bend drifts slowly left and right with distance (none in placeholder mode or review screenshots).
      const L = this.layout;
      this.bendK = this.useLayout && !ride.reviewFrozen && L.bend ? L.bend * Math.sin((2 * Math.PI * ride.distance) / (L.bendPeriod || 900)) : 0;
      if (!this.artMode) {
        // Build 01 drawing, plus a simple placeholder tunnel.
        this._sky();
        this._ground();
        this._placeholderCave(ride);
        this._track(ride);
        this._sidePosts(ride);
        this._pickupsAndArch(ride, t, () => this._placeholderArch(ride));
        this._cart(ride);
        this._effects(ride);
        return;
      }
      this._artSky(t);
      this._artGround();
      this._cave(ride);
      this._artTrack(ride);
      this._scenery(ride);
      this._archPass(ride);  // behind pickups and the cart, so nothing grabbable is hidden
      // Plan part C5/E: the cart and Cat Girl must never hide a gem or lantern, so pickups just ahead in the
      // cart's lane are drawn after (in front of) the cart.
      const overCart = (it) => it.z < 8 && Math.abs(it.lane - ride.laneVis) < 0.7;
      this._pickupsAndArch(ride, t, () => this._arch(ride), overCart);
      this._cartSlot(ride);
      ride.pickups.filter(overCart).sort((a, b) => b.z - a.z).forEach((it) => this._pickup(ride, it, t));
      // Director's play test, Dec 3: the pickup arriving in her lane (and its gold ring) covered Cat Girl's face.
      // Her head and shoulders, above the cart's seat-back, are drawn once more on top of those pickups.
      this._passengerOnTop();
      this._caveForeground(ride);
      if (ride.sideBlend > 0.01) this._sideView(ride, t); // waterfall route, seen from the side
      this._effects(ride);
    }

    // ===================== Build 01 placeholder drawing (unchanged) =====================

    _sky() {
      const { ctx, w, h, horizon } = this;
      const g = ctx.createLinearGradient(0, 0, 0, horizon);
      g.addColorStop(0, '#0a0d28'); g.addColorStop(1, '#3a2f7a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, horizon + 1);
      ctx.fillStyle = '#fff';
      for (const s of STARS) { ctx.globalAlpha = 0.5 + s.s * 0.25; ctx.fillRect(s.x * w, s.y * horizon, s.s, s.s); }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff6d8'; ctx.shadowColor = '#fff6d8'; ctx.shadowBlur = 30;
      ctx.beginPath(); ctx.arc(w * 0.8, horizon * 0.35, Math.min(w, h) * 0.05, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#1a1a4a';
      ctx.beginPath(); ctx.moveTo(0, horizon);
      for (let x = 0; x <= w; x += 20) ctx.lineTo(x, horizon - 14 - Math.sin(x * 0.012) * 12 - Math.sin(x * 0.005) * 14);
      ctx.lineTo(w, horizon); ctx.fill();
    }

    _ground() {
      const { ctx, w, h, horizon } = this;
      const g = ctx.createLinearGradient(0, horizon, 0, h);
      g.addColorStop(0, '#1d2250'); g.addColorStop(1, '#0c1030');
      ctx.fillStyle = g; ctx.fillRect(0, horizon, w, h - horizon);
    }

    _track(ride) {
      const { ctx } = this;
      const a = this.proj(ride.laneVis - 0.5, 0), b = this.proj(ride.laneVis + 0.5, 0);
      const fa = this.proj(ride.laneVis - 0.5, FAR_Z), fb = this.proj(ride.laneVis + 0.5, FAR_Z);
      ctx.fillStyle = 'rgba(255,216,121,0.10)';
      ctx.beginPath(); ctx.moveTo(a.x, this.h); ctx.lineTo(b.x, this.h); ctx.lineTo(fb.x, fb.y); ctx.lineTo(fa.x, fa.y); ctx.fill();

      const tieGap = 2;
      const offset = ride.distance % tieGap;
      for (let lane = 0; lane < ST.LANE_COUNT; lane++) {
        for (let z = -offset; z < FAR_Z; z += tieGap) {
          const p = this.proj(lane, z);
          if (p.y > this.h + 40) continue;
          const half = p.spacing * p.scale * 0.39;
          ctx.strokeStyle = '#6b4a35'; ctx.lineWidth = Math.max(1, 6 * p.scale);
          ctx.beginPath(); ctx.moveTo(p.x - half, p.y); ctx.lineTo(p.x + half, p.y); ctx.stroke();
        }
        const n = this.proj(lane, -0.6), f = this.proj(lane, FAR_Z);
        for (const side of [-1, 1]) {
          ctx.strokeStyle = '#b9c0e8'; ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(n.x + side * n.spacing * n.scale * 0.34, n.y);
          ctx.lineTo(f.x + side * f.spacing * f.scale * 0.34, f.y);
          ctx.stroke();
        }
      }
      // Plan part C1 (Dec 3): no LEFT / MIDDLE / RIGHT lane labels.
    }

    _sidePosts(ride) {
      const gap = 10;
      const off = ride.distance % gap;
      for (let z = gap - off; z < FAR_Z; z += gap) {
        for (const lane of [-0.9, 2.9]) this._placeholderPost(this.proj(lane, z), 1);
      }
    }

    _placeholderPost(p, alpha) {
      const { ctx } = this;
      const hgt = 90 * p.scale;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#2d2a5e'; ctx.lineWidth = Math.max(1, 5 * p.scale);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - hgt); ctx.stroke();
      ctx.fillStyle = '#ffd879'; ctx.shadowColor = '#ffd879'; ctx.shadowBlur = 12 * p.scale;
      ctx.beginPath(); ctx.arc(p.x, p.y - hgt, Math.max(1.5, 7 * p.scale), 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }

    // Pickups and the tunnel arch, drawn far to near so nearer things cover farther ones.
    // `skip` (optional): pickups to leave out here (drawn later, in front of the cart).
    _pickupsAndArch(ride, t, drawArch, skip) {
      const items = ride.pickups.filter((it) => !skip || !skip(it)).sort((a, b) => b.z - a.z);
      const archZ = ride.arch ? ride.arch.z : -Infinity;
      let archDrawn = false;
      for (const it of items) {
        if (!archDrawn && it.z < archZ) { drawArch(); archDrawn = true; }
        this._pickup(ride, it, t);
      }
      if (!archDrawn) drawArch();
    }

    // One pickup: sprite if it loaded, otherwise a drawn shape. Same size and position for every type,
    // so grabbing feels the same as Build 01.
    _pickup(ride, it, t) {
      if (it.z > FAR_Z) return;
      const ctx = this.ctx;
      const p = this.proj(it.lane, it.z);
      const look = PICKUP_LOOK[it.type === 'gem' ? it.color : it.type] || PICKUP_LOOK.lantern;
      // Plan part E2: in art mode the picture's height comes from the scale sheet (lantern 0.45, gem 0.35,
      // key 0.4 lanes at the cart); r is set so the same height results. Placeholder mode keeps Build 01 sizes.
      const sheet = this.useLayout ? (this.layout.sizes || {}) : {};
      const lanes = sheet[it.type];
      const r = lanes ? (lanes * p.spacing * p.scale) / look.h : 20 * p.scale;
      const lift = lanes ? r * look.h * 0.5 + 0.06 * p.spacing * p.scale : 50 * p.scale; // float just above the track
      const y = p.y - lift + Math.sin(t * 4 + it.lane) * 4 * p.scale;
      const ready = ride.inWindow(it);
      const isLantern = it.type === 'lantern';
      const baseGlow = isLantern ? (LANTERN_GLOW[it.kind] || look.glow) : look.glow;
      glow(ctx, p.x, y, r * (ready ? 4.2 : 3), ready ? look.readyGlow : baseGlow);
      ctx.globalAlpha = clamp01((FAR_Z - it.z) / 8);

      // Each lantern kind has its own picture; fall back to the lit lantern, then to the drawn shape.
      const img = isLantern ? (this.img('lan_' + (it.kind || 'lit')) || this.img('lan_lit')) : this.img(look.sprite);
      let top;
      if (img) {
        const hh = r * look.h, ww = hh * img.naturalWidth / img.naturalHeight;
        ctx.drawImage(img, p.x - ww / 2, y - hh / 2, ww, hh);
        top = y - hh / 2;
      } else if (it.type === 'key') {
        drawKey(ctx, p.x, y, r, t);
        top = y - r * 1.1;
      } else if (it.type === 'gem') {
        drawGem(ctx, p.x, y, r, look.fill);
        top = y - r * 1.1;
      } else {
        // Build 01 lantern: a glowing rounded box with a handle.
        ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = Math.max(1, 2 * p.scale);
        ctx.beginPath(); ctx.arc(p.x, y - r * 1.0, r * 0.6, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = '#ffd879'; ctx.strokeStyle = '#fff3c4';
        roundRect(ctx, p.x - r * 0.7, y - r, r * 1.4, r * 2, r * 0.3); ctx.fill(); ctx.stroke();
        top = y - r * 1.6;
      }
      ctx.globalAlpha = 1;
      if (this.grabHint && ready && it.lane === ride.lane) { // R13: hint can be turned off
        if (this.artMode) {
          // Dec 3 evening: the "GRAB!" text sat on Cat Girl's head. In art mode the hint is a soft pulsing gold
          // ring around the pickup itself instead, so it always marks the right item and covers nothing.
          const rr = Math.max(r * look.h * 0.62, 10) * (1 + 0.08 * Math.sin(t * 8));
          ctx.save();
          ctx.strokeStyle = 'rgba(255,226,140,0.9)'; ctx.lineWidth = Math.max(2, r * 0.18);
          ctx.shadowColor = 'rgba(255,216,121,0.9)'; ctx.shadowBlur = 10;
          ctx.beginPath(); ctx.arc(p.x, y, rr, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        } else {
          ctx.fillStyle = '#fff'; ctx.font = 'bold 18px Segoe UI, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('GRAB!', p.x, top - 10);
        }
      }
    }

    _wobble(ride) {
      return this.reducedMotion ? 0 : Math.sin(ride.distance * 3) * 1.5 * (0.5 + Math.abs(ride.speedNorm));
    }

    _cartSize() {
      const cw = Math.min(this.w * 0.17, 150);
      return { cw, ch: cw * 0.55 };
    }

    // Placeholder cart seen from behind.
    _cart(ride) {
      const { ctx } = this;
      const p = this.proj(ride.laneVis, 0);
      const { cw, ch } = this._cartSize();
      ctx.save(); ctx.translate(p.x, this.cartY + this._wobble(ride));
      ctx.fillStyle = '#7a3f2a'; ctx.strokeStyle = '#e0a074'; ctx.lineWidth = 3;
      roundRect(ctx, -cw / 2, -ch, cw, ch, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3a1f16'; ctx.fillRect(-cw / 2 + 8, -ch + 8, cw - 16, ch * 0.35);
      ctx.fillStyle = '#222';
      for (const wx of [-cw * 0.32, cw * 0.32]) { ctx.beginPath(); ctx.arc(wx, 2, cw * 0.07, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = '600 11px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('CART (placeholder)', 0, -ch * 0.35);
      ctx.restore();
    }

    _effects(ride) {
      const { ctx } = this;
      for (const e of ride.effects) {
        const base = this.proj(e.lane, 0);
        const k = e.age / e.life;
        if (e.type === 'spark') {
          const px = base.x + e.vx * e.age * 120;
          const py = this.cartY - 60 + e.vy * e.age * 120 + 80 * e.age * e.age;
          ctx.globalAlpha = 1 - k; ctx.fillStyle = e.color || '#ffe9a0';
          ctx.beginPath(); ctx.arc(px, py, 4 * (1 - k) + 1, 0, Math.PI * 2); ctx.fill();
        } else if (e.type === 'text') {
          ctx.globalAlpha = 1 - k * k;
          ctx.fillStyle = e.soft ? '#c8cdf0' : '#ffe9a0';
          ctx.font = (e.soft ? '600 16px' : 'bold 26px') + ' Segoe UI, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(e.text, base.x, this.cartY - 110 - k * 50);
        }
      }
      ctx.globalAlpha = 1;
    }

    // Placeholder tunnel: an outlined arch in one lane, and a gentle purple tint inside.
    _placeholderArch(ride) {
      const a = ride.arch;
      if (!a) return;
      const { ctx } = this;
      const p = this.proj(a.lane, a.z);
      const hw = p.spacing * p.scale * 0.65, ht = p.spacing * p.scale * 1.1;
      ctx.globalAlpha = clamp01((70 - a.z) / 5);
      ctx.strokeStyle = '#c9b6ff'; ctx.lineWidth = Math.max(2, 8 * p.scale);
      ctx.beginPath(); ctx.moveTo(p.x - hw, p.y); ctx.lineTo(p.x - hw, p.y - ht * 0.6);
      ctx.quadraticCurveTo(p.x - hw, p.y - ht, p.x, p.y - ht); ctx.quadraticCurveTo(p.x + hw, p.y - ht, p.x + hw, p.y - ht * 0.6);
      ctx.lineTo(p.x + hw, p.y); ctx.stroke();
      ctx.globalAlpha = 1;
    }

    _placeholderCave(ride) {
      if (ride.caveBlend <= 0.01) return;
      const { ctx } = this;
      ctx.globalAlpha = ride.caveBlend * 0.6;
      ctx.fillStyle = '#1a1040'; ctx.fillRect(0, 0, this.w, this.h);
      ctx.globalAlpha = 1;
    }

    // ===================== Art mode =====================

    // A background picture and how far it has faded in (0 to 1). The pictures load in the background
    // after Start, so each one fades in over about 0.6 s instead of popping. Missing file: { img: null }.
    _bg(key) {
      const img = this.img(key);
      if (!img) return { img: null, a: 0 };
      this._bgSeen = this._bgSeen || {};
      const now = performance.now();
      if (!this._bgSeen[key]) this._bgSeen[key] = now;
      return { img, a: this.reducedMotion ? 1 : clamp01((now - this._bgSeen[key]) / 600) };
    }

    // One horizon band, as wide as the screen, with the bottom of its ART (not of the file) on the horizon.
    // artBottom: the last row with art in it (the files have blank rows under the art; see the 12/1 note).
    _band(key, artBottom) {
      const { img, a } = this._bg(key);
      if (!img || a <= 0) return;
      // Plan part E1: keep the picture's shape. It is sized as if the screen were 16:9 at its height, or to the
      // full width on wider screens, and centred, so a narrow screen crops the sides instead of squashing it.
      const s = (this.useLayout ? Math.max(this.w, this.h * 16 / 9) : this.w) / img.naturalWidth;
      const dw = img.naturalWidth * s;
      this.ctx.globalAlpha = a;
      this.ctx.drawImage(img, 0, 0, img.naturalWidth, artBottom, (this.w - dw) / 2, this.horizon + 2 - artBottom * s, dw, artBottom * s);
      this.ctx.globalAlpha = 1;
    }

    _artSky(t) {
      const { ctx, w, h, horizon } = this;
      const g = ctx.createLinearGradient(0, 0, 0, horizon + 20);
      g.addColorStop(0, '#0d0638'); g.addColorStop(0.6, '#3a1a78'); g.addColorStop(1, '#8a4fb0');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, horizon + 21);
      ctx.fillStyle = '#fff';
      for (const s of STARS) { ctx.globalAlpha = 0.45 + s.s * 0.25; ctx.fillRect(s.x * w, s.y * horizon * 0.85, s.s, s.s); }
      ctx.globalAlpha = 1;

      // Sky picture (12/1). Row SKY_ROW (just above the low fog) sits on the horizon and the picture
      // covers the whole sky, so the upper rows, including the wisteria corners, are mostly cropped off.
      const sky = this._bg('sky');
      if (sky.img) {
        const SKY_ROW = 760;
        const s = Math.max(w / sky.img.naturalWidth, (horizon + 20) / SKY_ROW);
        const sw = sky.img.naturalWidth * s;
        ctx.globalAlpha = sky.a;
        ctx.drawImage(sky.img, (w - sw) / 2, horizon + 20 - SKY_ROW * s, sw, sky.img.naturalHeight * s);
        ctx.globalAlpha = 1;
      }

      // Moon sprite (R3.1), keeping its shape at any aspect ratio.
      const moon = this.img('moon');
      if (moon) {
        const mh = Math.min(horizon * 0.85, w * 0.22), mw = mh * moon.naturalWidth / moon.naturalHeight;
        ctx.drawImage(moon, w * 0.8 - mw / 2, horizon * 0.06, mw, mh);
      } else {
        ctx.fillStyle = '#fff6d8'; ctx.shadowColor = '#fff6d8'; ctx.shadowBlur = 30;
        ctx.beginPath(); ctx.arc(w * 0.8, horizon * 0.35, Math.min(w, h) * 0.05, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }

      // Two slow mist sprites (R3.2: at most 2% of screen width per second; none with reduced motion).
      const mist = this.img('mist');
      if (mist) {
        const speeds = this.reducedMotion ? [0, 0] : [0.012 * w, 0.007 * w];
        [[0.34, 0.25, 0], [0.24, 0.55, 0.55]].forEach(([size, yf, phase], i) => {
          const mw = w * size, mh = mw * mist.naturalHeight / mist.naturalWidth;
          const span = w + mw;
          const x = ((t * speeds[i] + phase * span) % span) - mw;
          ctx.globalAlpha = 0.45;
          ctx.drawImage(mist, x, horizon * yf - mh / 2, mw, mh);
        });
        ctx.globalAlpha = 1;
      }

      // Two layers of soft hills.
      const hills = (col, base, amp, f) => {
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, horizon + 1);
        for (let x = 0; x <= w; x += 16) ctx.lineTo(x, horizon - base - amp * Math.sin(x * f + 1) - amp * 0.5 * Math.sin(x * f * 2.7));
        ctx.lineTo(w, horizon + 1); ctx.fill();
      };
      // Drawn hills until the horizon pictures arrive; they fade out as the pictures fade in.
      const bandA = Math.min(this._bg('horizonFar').a, this._bg('horizonNear').a);
      if (bandA < 1) {
        ctx.globalAlpha = 1 - bandA;
        hills('#2a1260', 26, 14, 0.011);
        hills('#1d0c4c', 10, 8, 0.019);
        ctx.globalAlpha = 1;
      }
      this._band('horizonFar', 639);  // art rows 386-639
      this._band('horizonNear', 661); // art rows 23-661
    }

    _artGround() {
      const { ctx, w, h, horizon } = this;
      const g = ctx.createLinearGradient(0, horizon, 0, h);
      g.addColorStop(0, '#3b2078'); g.addColorStop(1, '#150a3a');
      ctx.fillStyle = g; ctx.fillRect(0, horizon, w, h - horizon);
      // Meadow picture (12/1). Its flat ground line is about row GROUND_ROW (where the cobble path
      // vanishes); the art above that row is plants poking up at the sides. That row sits on the horizon,
      // and one even scale (no stretching) fills the ground, so the cobble path runs under the lanes.
      // The sides of the picture are cropped on landscape screens.
      const gr = this._bg('ground');
      if (gr.img) {
        const GROUND_ROW = 400;
        const iw = gr.img.naturalWidth, ih = gr.img.naturalHeight;
        const s = Math.max((h - horizon) / (ih - GROUND_ROW), w / iw);
        ctx.globalAlpha = gr.a;
        ctx.drawImage(gr.img, (w - iw * s) / 2, horizon - GROUND_ROW * s, iw * s, ih * s);
        ctx.globalAlpha = 1;
      }
    }

    // The z at which the track meets the bottom edge of the screen.
    _zBottom() {
      const s = (this.h + 12 - this.horizon) / (this.cartY - this.horizon);
      return (1 / s - 1) / 0.16;
    }

    // Same lane positions and scrolling as Build 01, recoloured to the art (D1).
    // The track runs all the way to the bottom of the screen.
    _artTrack(ride) {
      const { ctx } = this;
      const zb = this._zBottom();
      const P = (lane, z) => this.proj(lane, z, zb);
      const lanePoly = (lane, half, z0, z1) => {
        const n = P(lane, z0), f = P(lane, z1);
        const nh = n.spacing * n.scale * half, fh = f.spacing * f.scale * half;
        ctx.beginPath(); ctx.moveTo(n.x - nh, n.y); ctx.lineTo(n.x + nh, n.y); ctx.lineTo(f.x + fh, f.y); ctx.lineTo(f.x - fh, f.y); ctx.closePath();
      };
      // Dec 2 (Director: "fix the tracks to match the art work"): with the track picture loaded, each lane is
      // drawn from the art itself and the drawn ties and rails below are skipped.
      // Plan part E3: the flat three-lane tile, once loaded; until then the older single-lane picture.
      const tile = this.useLayout ? this.img('trackTile') : null;
      if (tile) { this._trackFromTile(ride, tile, zb); return; }
      const trackArt = this.img('trackArt');
      if (trackArt) { this._trackFromArt(ride, trackArt, zb); this._laneLabels(); return; }
      // Bed under each lane. Once the meadow picture is in, the bed turns mostly see-through so its
      // cobble path shows between the rails (the lanes stay readable).
      ctx.globalAlpha = 1 - 0.6 * this._bg('ground').a;
      for (let lane = 0; lane < ST.LANE_COUNT; lane++) {
        lanePoly(lane, 0.46, zb, FAR_Z);
        ctx.fillStyle = '#2e1f5e'; ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Soft gold highlight on the current lane.
      const a = P(ride.laneVis - 0.5, zb), b = P(ride.laneVis + 0.5, zb);
      const fa = P(ride.laneVis - 0.5, FAR_Z), fb = P(ride.laneVis + 0.5, FAR_Z);
      ctx.fillStyle = 'rgba(255,216,121,0.12)';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(fb.x, fb.y); ctx.lineTo(fa.x, fa.y); ctx.fill();

      const tieGap = 2;
      const offset = ride.distance % tieGap;
      for (let lane = 0; lane < ST.LANE_COUNT; lane++) {
        // Wooden ties, far to near.
        for (let z = FAR_Z - offset; z > zb; z -= tieGap) {
          const p = P(lane, z);
          const half = p.spacing * p.scale * 0.39, th = Math.max(1.5, 7 * p.scale);
          ctx.fillStyle = '#a8673f';
          ctx.fillRect(p.x - half, p.y - th / 2, half * 2, th);
          ctx.fillStyle = 'rgba(255,214,160,0.35)';
          ctx.fillRect(p.x - half, p.y - th / 2, half * 2, Math.max(1, th * 0.3));
        }
        // Lavender rails with a light edge.
        const n = P(lane, zb), f = P(lane, FAR_Z);
        for (const side of [-1, 1]) {
          const nx = n.x + side * n.spacing * n.scale * 0.34, fx = f.x + side * f.spacing * f.scale * 0.34;
          ctx.strokeStyle = '#8f78d8'; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(nx, n.y); ctx.lineTo(fx, f.y); ctx.stroke();
          ctx.strokeStyle = '#e6dcff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(nx, n.y); ctx.lineTo(fx, f.y); ctx.stroke();
        }
      }
      this._laneLabels();
    }

    // Plan part C1 (Dec 3): the LEFT / MIDDLE / RIGHT lane labels are removed everywhere.
    _laneLabels() { /* intentionally empty */ }

    // Plan part E3: all three lanes from assets/track/track-3lane-tile.jpg (2048 x 2048, flat, seamless top to
    // bottom). In the tile the lanes sit at 16%, 50% and 84% of its width (one lane = 34.2% of the width) and
    // one repeat holds 16 ties. Every two screen rows take the matching one-pixel row of the tile, centred on the
    // middle lane at that distance (so it follows the bend) and as wide as the lanes are there. Near the cart
    // that is about one tile pixel per screen pixel across, so it no longer looks stretched. Far away, where the
    // ties would shimmer, it fades into the plain bed colour.
    _trackFromTile(ride, img, zb) {
      const { ctx, horizon, cartY, h } = this;
      const IW = img.naturalWidth, IH = img.naturalHeight;
      const TILE_LANES = 1 / 0.342;                       // tile width in lane spacings (about 2.92)
      const TILE_Z = 16 * (this.layout.tieZ || 0.7);      // world units per repeat of the tile
      const STEP = 2;
      const span = cartY - horizon;
      const J = this._junction(ride, TILE_Z / IH);       // the junction tile just before a tunnel, if any
      for (let y = h; y > horizon + 1; y -= STEP) {
        const s = (y - horizon) / span;
        const z = (1 / s - 1) / 0.16;
        if (z > FAR_Z) break;
        const p = this.proj(1, z, zb);
        const ww = TILE_LANES * p.spacing * p.scale;
        const far = clamp01((z - 10) / 15);              // 0 near, 1 from about z = 25
        if (far < 1) {
          ctx.globalAlpha = 1 - far;
          if (J && z >= J.z0 && z < J.z1) {
            // Junction rows: the top of the picture is the far end, where the lane branches off.
            const jr = Math.min(J.img.naturalHeight - 1, Math.floor((1 - (z - J.z0) / (J.z1 - J.z0)) * J.img.naturalHeight));
            ctx.drawImage(J.img, 0, jr, J.img.naturalWidth, 1, p.x - ww / 2, y - STEP, ww, STEP + 1);
          } else {
            const v = ((((z + ride.distance) / TILE_Z) % 1) + 1) % 1;
            const row = Math.min(IH - 1, Math.floor(v * IH));
            ctx.drawImage(img, 0, row, IW, 1, p.x - ww / 2, y - STEP, ww, STEP + 1);
          }
        }
        if (far > 0) { ctx.globalAlpha = far; ctx.fillStyle = '#3e3270'; ctx.fillRect(p.x - ww / 2, y - STEP, ww, STEP + 1); }
      }
      ctx.globalAlpha = 1;
      // Gold highlight under the current lane, so the player can see where they are (follows the bend).
      const zs = [];
      for (let i = 0; i <= 16; i++) zs.push(zb + (FAR_Z - zb) * (i / 16) * (i / 16));
      ctx.fillStyle = 'rgba(255,216,121,0.10)';
      ctx.beginPath();
      zs.forEach((z, i) => { const q = this.proj(ride.laneVis - 0.5, z, zb); if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); });
      for (let i = zs.length - 1; i >= 0; i--) { const q = this.proj(ride.laneVis + 0.5, zs[i], zb); ctx.lineTo(q.x, q.y); }
      ctx.fill();
    }

    // Director, Dec 3: where a tunnel arch stands in the left or right lane, the junction tile (that lane
    // branching off toward the arch) ends right at the arch, so the tunnel lane visibly splits off. It keeps
    // sliding past the cart after the arch has gone. Middle-lane arches have no junction picture, so none.
    // zPerPx: world units per tile pixel, so the junction has the same scale as the track tile.
    // Returns { img, z0, z1 } or null.
    _junction(ride, zPerPx) {
      const a = ride.arch;
      if (a) this._lastArch = { lane: a.lane, z: a.z, d: ride.distance };
      const last = this._lastArch;
      if (!last) return null;
      const z1 = a ? a.z : last.z - (ride.distance - last.d);
      const img = last.lane === 2 ? this.img('junctionRight') : last.lane === 0 ? this.img('junctionLeft') : null;
      if (!img) return null;
      const len = img.naturalHeight * zPerPx;
      if (z1 < -len - 5) { this._lastArch = null; return null; } // well past the cart
      return { img, z0: z1 - len, z1 };
    }

    // The three lanes drawn from the track picture (track-straight-large.png).
    // Rows 180-230 of that picture are exactly one tie and its stones, nearly the same width top to bottom.
    // That stretch repeats along each lane: every screen row takes the matching one-pixel row of it, scaled to
    // the lane's width at that distance, so the ties scroll past at the cart's speed. Far away, where the ties
    // would shimmer, the rows fade into the plain bed colour.
    _trackFromArt(ride, img, zb) {
      const { ctx, horizon, cartY, h } = this;
      const SRC_X = 16, SRC_W = 307, SRC_TOP = 180, SRC_ROWS = 50;
      const PERIOD = 2.4;     // world units per repeat (one tie), close to the drawn track's spacing
      const WIDTH = 0.98;     // picture width in lane spacings, so the flowery edges of next lanes just touch
      const STEP = 2;         // screen rows per slice
      const span = cartY - horizon;
      // Gold highlight under the current lane, so the player can see where they are.
      const a = this.proj(ride.laneVis - 0.5, zb, zb), b = this.proj(ride.laneVis + 0.5, zb, zb);
      const fa = this.proj(ride.laneVis - 0.5, FAR_Z), fb = this.proj(ride.laneVis + 0.5, FAR_Z);
      for (let y = h; y > horizon + 1; y -= STEP) {
        const s = (y - horizon) / span;
        const z = (1 / s - 1) / 0.16;
        if (z > FAR_Z) break;
        const v = (((z + ride.distance) % PERIOD) + PERIOD) % PERIOD / PERIOD;
        const row = SRC_TOP + Math.min(SRC_ROWS - 1, Math.floor(v * SRC_ROWS));
        const far = clamp01((z - 30) / 30);          // 0 near, 1 at the horizon
        for (let lane = 0; lane < ST.LANE_COUNT; lane++) {
          const p = this.proj(lane, z, zb);
          const ww = p.spacing * p.scale * WIDTH;
          ctx.globalAlpha = 1 - far;
          ctx.drawImage(img, SRC_X, row, SRC_W, 1, p.x - ww / 2, y - STEP, ww, STEP + 1);
          if (far > 0) { ctx.globalAlpha = far; ctx.fillStyle = '#3a2470'; ctx.fillRect(p.x - ww / 2, y - STEP, ww, STEP + 1); }
        }
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,216,121,0.13)';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(fb.x, fb.y); ctx.lineTo(fa.x, fa.y); ctx.fill();
    }

    // Side scenery and the alternate route, far to near (R4, R5.9).
    _scenery(ride) {
      const S = this.scenery;
      if (!S) { this._sidePosts(ride); return; }
      const mainA = 1 - Math.max(ride.caveBlend, ride.altBlend);
      const altA = ride.altBlend;
      const items = [];
      // Scenery moves past the cart with the track (Director, Dec 1: "the scenery needs to move").
      const collect = (list, alpha) => {
        if (alpha <= 0.01) return;
        for (const it of list) {
          const z = ((it.z0 - ride.distance) % S.period + S.period) % S.period;
          if (z > FAR_Z || z < -0.8) continue;
          items.push({ it, z, alpha });
        }
      };
      collect(S.main, mainA);
      collect(S.alt, altA);
      items.sort((a, b) => b.z - a.z);
      const { ctx } = this;
      for (const { it, z, alpha } of items) {
        const p = this.proj(it.lane, z);
        const fade = alpha * clamp01((FAR_Z - z) / 12);
        const im = this.img(it.key) || this.img(SCENERY_FALLBACK[it.key]);
        if (!im) { if (it.key === 'lamp') this._placeholderPost(p, fade); continue; }
        // Plan part E2: height from the scale sheet (config.js layout.sizes); items not on it keep their own.
        const sheet = this.useLayout ? (this.layout.sizes || {}) : {};
        const lanes = sheet[SIZE_GROUP[it.key]] != null ? sheet[SIZE_GROUP[it.key]] : it.h;
        const hh = lanes * p.spacing * p.scale, ww = hh * im.naturalWidth / im.naturalHeight;
        ctx.globalAlpha = fade;
        // `lane` is the inner edge: left items end there, right items start there.
        drawImg(ctx, im, it.flip ? p.x : p.x - ww, p.y + 2 * p.scale, ww, hh, it.flip);
      }
      ctx.globalAlpha = 1;
    }

    // Tunnel arch approaching in one lane (R5.1, D2).
    _arch(ride) {
      const a = ride.arch;
      if (!a) return;
      const im = this.img('entrance');
      if (!im) { this._placeholderArch(ride); return; }
      const { ctx } = this;
      const p = this.proj(a.lane, a.z);
      // Dec 2 (Director, with reference frames 01, 03, 04 from Claude's build): the tunnel must grow
      // GRADUALLY as the cart approaches. Plain perspective keeps it tiny until the last moment and then it
      // jumps to a huge close-up (frame 02, "not correct"). So its size follows the approach evenly instead:
      // about a tenth of the screen wide when it appears, growing by the same proportion every second,
      // to 1.3 lanes wide at the cart (spec D2).
      // Dec 4 (Director: "scale each layer by its depth like the track ties"): with the layout rebuild on, the arch
      // is 1.3 lanes wide in the world and drawn through the same perspective as the ties (layout.archDepthScale).
      const L = this.layout;
      let ww;
      if (this.useLayout && L.archDepthScale !== false) ww = (L.archLanes || 1.3) * p.spacing * p.scale;
      else {
        const k = clamp01(1 - a.z / 70);
        const startW = 0.1 * this.w, endW = 1.3 * p.spacing;
        ww = startW * Math.pow(endW / startW, k);
      }
      const hh = ww * im.naturalHeight / im.naturalWidth;
      ctx.globalAlpha = clamp01((70 - a.z) / 5);
      ctx.drawImage(im, p.x - ww / 2, p.y + 4 * p.scale - hh, ww, hh);
      ctx.globalAlpha = 1;
    }

    // The arch as the cart passes it (about 0.6 s). Cave: it grows around the cart and fades as the
    // cave fades in, so you see yourself go through. Waterfall route: it slides off to the side.
    // Drawn behind the cart, so the cart always stays visible.
    _archPass(ride) {
      const ap = ride.archPass;
      if (!ap) return;
      const im = this.img('entrance');
      if (!im) return;
      const { ctx, w } = this;
      const k = clamp01(ap.age / ((ST.RIDE_TUNING && ST.RIDE_TUNING.ARCH_PASS_SEC) || 0.6));
      if (this.useLayout && this.layout.archDepthScale !== false) {
        // Dec 4: the arch keeps coming toward the camera at the cart's speed, in the same perspective, so it grows
        // past the screen edges (cave: you ride through it) or slides off to its side (waterfall route).
        const z = -ap.age * ride.currentSpeed;
        const q = this.proj(ap.lane, z, -5.2);
        const aw = (this.layout.archLanes || 1.3) * q.spacing * q.scale, ah = aw * im.naturalHeight / im.naturalWidth;
        ctx.globalAlpha = 1 - smooth(k, 0.55, 1);
        ctx.drawImage(im, q.x - aw / 2, q.y + 4 * q.scale - ah, aw, ah);
        ctx.globalAlpha = 1;
        return;
      }
      const ease = k * k;
      const base = this.proj(ap.lane, 0);
      const startW = 1.3 * base.spacing;
      let ww, cx, alpha;
      if (ap.route === 'cave') {
        // Dec 2: a gentle last step (to about the screen's width) that fades quickly into the cave,
        // instead of a huge close-up of the portal (reference frame 02, "not correct").
        ww = startW + (w * 1.1 - startW) * ease;
        cx = base.x + (this.proj(ride.laneVis, 0).x - base.x) * k;
        alpha = 1 - smooth(k, 0.1, 0.6);
      } else {
        ww = startW * (1 + 0.6 * ease);
        const cart = this.proj(ride.laneVis, 0).x;
        const dir = base.x >= cart ? 1 : -1;
        cx = base.x + dir * w * 0.6 * ease;        // slides out of view on its side
        alpha = 1 - smooth(k, 0.2, 0.9);
      }
      const hh = ww * im.naturalHeight / im.naturalWidth;
      const bottom = this.cartY + 4 + (this.h - this.cartY) * 1.2 * ease;
      ctx.globalAlpha = alpha;
      ctx.drawImage(im, cx - ww / 2, bottom - hh, ww, hh);
      ctx.globalAlpha = 1;
    }

    // Cave interior (R5.5-R5.7). Never darker than #1a1040; drawn under the lanes, cart and lantern.
    _cave(ride) {
      const cb = ride.caveBlend;
      if (cb <= 0.01) return;
      const { ctx, w, h, horizon } = this;
      const prog = ride.routeProgress;

      ctx.globalAlpha = cb;
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#241552'); bg.addColorStop(0.5, '#1f1448'); bg.addColorStop(1, '#1a1040');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      // Director, Dec 3 evening: no flat navy between the rock pillars. A dimmed back wall of the same rock
      // (the mid cave-wall picture, repeated) fills the view behind them. No new art needed.
      this._caveBackWall(cb);
      // Way-out glow that grows toward the end of the cave.
      const r = w * (0.06 + 0.5 * prog * prog);
      const eg = ctx.createRadialGradient(w / 2, horizon, 1, w / 2, horizon, r);
      eg.addColorStop(0, `rgba(255,240,215,${0.3 + 0.5 * prog})`);
      eg.addColorStop(0.5, `rgba(190,150,255,${0.15 + 0.3 * prog})`);
      eg.addColorStop(1, 'rgba(120,80,220,0)');
      ctx.fillStyle = eg; ctx.fillRect(0, 0, w, h);

      const exit = this.img('exit');
      if (exit) {
        const ew = w * (0.1 + 0.8 * smooth(prog, 0.2, 1)), eh = ew * exit.naturalHeight / exit.naturalWidth;
        ctx.globalAlpha = cb * (0.5 + 0.5 * prog);
        ctx.drawImage(exit, w / 2 - ew / 2, horizon - eh * 0.55, ew, eh);
      }

      if (this.assets && this.assets.ready('tunnel')) this._caveSegments(ride, cb);

      const ceil = this.img('ceiling');
      if (ceil) {
        const chh = w * ceil.naturalHeight / ceil.naturalWidth;
        ctx.globalAlpha = cb * 0.85;
        ctx.drawImage(ceil, -10, -chh * 0.15, w + 20, chh);
      }
      ctx.globalAlpha = 1;
    }

    // The cave's back wall: the mid wall picture repeated over the whole view, darkened, behind the pillars.
    // Drawn with alpha cb (the cave fade). Missing picture: the plain gradient stays.
    _caveBackWall(cb) {
      const im = this.img('wallLMid');
      if (!im || !this.ctx.createPattern) return;
      const { ctx, w, h } = this;
      if (!this._rock || this._rock.img !== im || this._rock.h !== h) {
        const pat = ctx.createPattern(im, 'repeat');
        const s = (h * 0.55) / im.naturalHeight; // one repeat about half the screen tall
        if (pat && pat.setTransform && window.DOMMatrix) pat.setTransform(new DOMMatrix().scale(s, s));
        this._rock = { img: im, h, pat };
      }
      if (!this._rock.pat) return;
      ctx.save();
      ctx.globalAlpha = cb * 0.85;
      ctx.fillStyle = this._rock.pat;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = cb * 0.45;               // darken it, so the pillars in front still read as nearer
      ctx.fillStyle = '#1a1040';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Dec 4: solid rock from each screen edge in to the track's outer edge, from the far end down to the bottom of
    // the screen, under the wall pictures, so the walls always meet the track (no purple strip at the bottom
    // corners). Same rock pattern as the back wall, a little lighter so it reads as the near floor of the wall.
    _caveSkirt(cb, edgeL, edgeR) {
      const { ctx, w, h } = this;
      const zb = this._zBottom();
      const zs = [];
      for (let i = 0; i <= 20; i++) zs.push(zb + (FAR_Z - zb) * (i / 20) * (i / 20));
      const side = (lane, x0) => {
        ctx.beginPath();
        ctx.moveTo(x0, h);
        zs.forEach((z) => { const q = this.proj(lane, z, zb); ctx.lineTo(q.x, Math.min(h, q.y)); });
        ctx.lineTo(x0, this.horizon);
        ctx.closePath();
      };
      ctx.save();
      for (const [lane, x0] of [[edgeL, 0], [edgeR, w]]) {
        side(lane, x0);
        ctx.globalAlpha = cb;
        ctx.fillStyle = (this._rock && this._rock.pat) || '#2a1858';
        ctx.fill();
        ctx.globalAlpha = cb * 0.3;
        ctx.fillStyle = '#1a1040';
        ctx.fill();
      }
      ctx.restore();
    }

    // Wall segments every SEG units, far to near. Far/mid/near sprites overlap and cross-fade by depth (R5.6).
    _caveSegments(ride, cb) {
      const { ctx } = this;
      const off = ride.distance % SEG;
      const sets = [
        ['Far', (z) => (z > 70 ? (FAR_Z - z) / 10 : z > 44 ? 1 : z > 36 ? (z - 36) / 8 : 0)],
        ['Mid', (z) => (z > 44 ? 0 : z > 36 ? (44 - z) / 8 : z > 22 ? 1 : z > 14 ? (z - 14) / 8 : 0)],
        ['Near', (z) => (z > 22 ? 0 : z > 14 ? (22 - z) / 8 : 1)],
      ];
      const arch = this.img('arch'), gl = this.img('groundL'), gr = this.img('groundR');
      const crystal = this.img('crystal'), bracket = this.img('bracket');
      // Dec 4 (Director: the walls did not meet the track, and the nearest rocks were cut off): with the layout
      // rebuild on, the walls keep full strength all the way to the bottom of the screen and keep growing with
      // depth, like the track ties, so the nearest pillars pass off the screen edges instead of fading out. The
      // inner edge of the walls sits on the track's outer edge (the tile is 2.92 lanes wide).
      const near = this.useLayout;
      // (perspective breaks down at z = -6.25, so the nearest wall stops at -5, where it is 5x its size at the cart)
      const minZ = near ? Math.max(-5, Math.min(CAVE_MIN_Z, this._zBottom() - SEG)) : CAVE_MIN_Z;
      const edgeL = near ? -0.48 : -0.6, edgeR = near ? 2.48 : 2.6;
      const P = (lane, z) => this.proj(lane, z, minZ);
      if (near) this._caveSkirt(cb, edgeL, edgeR);
      // Dec 3 evening: near the cart the segments spread far apart on screen, so an extra pair of near walls
      // stands halfway between each pair there (half steps), closing the gaps between the pillars.
      for (let z = FAR_Z - off, n = 0; z > minZ; z -= SEG / 2, n++) {
        const halfStep = n % 2 === 1;
        if (halfStep && z > 22) continue;
        const idx = Math.round((ride.distance + z) / SEG); // stable per segment, for alternating details
        const pl = P(edgeL, z), pr = P(edgeR, z);
        const sp = pl.spacing * pl.scale;
        const wallH = 2.7 * sp, base = pl.y + 3 * pl.scale;
        if (near && base - wallH > this.h) continue; // wholly below the screen: already passed
        // Far segments fade in at the horizon. Before the rebuild, segments passing the cart faded out.
        const fz = clamp01((FAR_Z - z) / 10) * (near ? 1 : clamp01((z - CAVE_MIN_Z) / 2.5));
        if (halfStep) {
          const L = this.img('wallLNear'), R = this.img('wallRNear');
          if (L && R) {
            ctx.globalAlpha = cb * fz;
            const lw = wallH * L.naturalWidth / L.naturalHeight, rw = wallH * R.naturalWidth / R.naturalHeight;
            ctx.drawImage(L, pl.x - lw, base - wallH, lw, wallH);
            ctx.drawImage(R, pr.x, base - wallH, rw, wallH);
          }
          continue;
        }

        // Ground edges at the wall base.
        if (gl && gr) {
          const gw = 1.6 * sp, gh = gw * gl.naturalHeight / gl.naturalWidth;
          ctx.globalAlpha = cb * fz;
          ctx.drawImage(gl, P(edgeL + 0.1, z).x - gw, base - gh, gw, gh);
          ctx.drawImage(gr, P(edgeR - 0.1, z).x, base - gh, gw, gh);
        }
        // Wall pairs, cross-faded.
        for (const [name, weight] of sets) {
          const wt = clamp01(weight(z));
          if (wt <= 0) continue;
          const L = this.img('wallL' + name), R = this.img('wallR' + name);
          if (!L || !R) continue;
          ctx.globalAlpha = cb * fz * wt;
          const lw = wallH * L.naturalWidth / L.naturalHeight, rw = wallH * R.naturalWidth / R.naturalHeight;
          ctx.drawImage(L, pl.x - lw, base - wallH, lw, wallH);
          ctx.drawImage(R, pr.x, base - wallH, rw, wallH);
        }
        // Small details: crystals on even segments, lantern brackets on odd ones.
        ctx.globalAlpha = cb * fz;
        if (idx % 2 === 0 && crystal) {
          const cw = 0.5 * sp, chh = cw * crystal.naturalHeight / crystal.naturalWidth;
          ctx.drawImage(crystal, pl.x - cw * 0.9, base - chh, cw, chh);
          drawImg(ctx, crystal, pr.x - cw * 0.1, base, cw, chh, true);
        } else if (bracket) {
          const bw = 0.32 * sp, bh = bw * bracket.naturalHeight / bracket.naturalWidth;
          ctx.drawImage(bracket, pl.x - bw * 0.6, base - wallH * 0.62, bw, bh);
          drawImg(ctx, bracket, pr.x - bw * 0.4, base - wallH * 0.62 + bh, bw, bh, true);
        }
        // Overhead arch spanning all three lanes, above wall height.
        if (arch) {
          const x0 = P(edgeL - 0.2, z).x, x1 = P(edgeR + 0.2, z).x;
          const aw = x1 - x0, ah = aw * arch.naturalHeight / arch.naturalWidth;
          ctx.globalAlpha = cb * fz * 0.95;
          ctx.drawImage(arch, x0, base - wallH - ah * 0.45, aw, ah);
        }
      }
      ctx.globalAlpha = 1;
    }

    // ===================== Side view (plan part E5) =====================
    // Director, Dec 3 11:29 pm: when the cart takes the waterfall route instead of a tunnel, the view turns to the
    // side for the middle of that route (config.js sideView). Layers, back to front, all sized from the screen
    // HEIGHT and never stretched: the moon sky (fixed) -> the far waterfalls (slow) -> the fence-and-waterfall strip
    // and tall waterfalls (middle) -> the rail strip, tiled -> the cart with Cat Girl on its rail -> pickups.
    // The whole scene fades in and out with ride.sideBlend over the forward view.
    _sideView(ride, t) {
      const sv = (ST.CONFIG && ST.CONFIG.sideView) || {};
      const { ctx, w, h } = this;
      const a = ride.sideBlend;
      const sky = this.img('sideSky'), pano = this.img('sidePanorama'), fence = this.img('sideFence');
      const fall = this.img('sideFall'), track = this.img('sideTrack'), cart = this.img('sideCart');
      if (!track || !cart) return;
      const trackTop = h * (sv.trackTop || 0.78), trackH = h * (sv.trackH || 0.12);
      const pxPerUnit = h * 0.09; // screen pixels per world unit along the rail at the cart's distance
      const d = ride.distance * pxPerUnit;
      ctx.save();
      ctx.globalAlpha = a;
      // 1. Sky, fixed, covering the screen.
      if (sky) {
        const s = Math.max(w / sky.naturalWidth, h / sky.naturalHeight);
        ctx.drawImage(sky, (w - sky.naturalWidth * s) / 2, (h - sky.naturalHeight * s) / 2, sky.naturalWidth * s, sky.naturalHeight * s);
      } else { ctx.fillStyle = '#1a1050'; ctx.fillRect(0, 0, w, h); }
      // 2. Far waterfalls, slow (a tenth of the rail's speed), tiled; bottom just under the track top.
      if (pano) this._sideTile(pano, d * 0.1, h * (sv.panoramaH || 0.72), trackTop + trackH * 0.3);
      // 3. Middle: tall waterfalls now and then (about every two screens), then the fence strip, at half speed.
      if (fall) {
        const fh = h * 0.6, fw = fh * fall.naturalWidth / fall.naturalHeight;
        const gap = Math.max(w * 2, fw * 3), off = (d * 0.5) % gap;
        for (let x = -off + w * 0.7; x < w + fw; x += gap) ctx.drawImage(fall, x - fw / 2, trackTop + trackH * 0.2 - fh, fw, fh);
      }
      if (fence) this._sideTile(fence, d * 0.5, h * (sv.fenceH || 0.22), trackTop + trackH * 0.25);
      // 4. The rail strip, tiled at the cart's speed (1800 x 320, seamless left to right).
      this._sideTile(track, d, trackH, trackTop + trackH);
      // Below the rail strip: dark ground, so no bare sky shows under the track.
      ctx.fillStyle = '#1e1736';
      ctx.fillRect(0, Math.floor(trackTop + trackH) - 1, w, h - (trackTop + trackH) + 2);
      // 5. The cart with Cat Girl, facing right, wheels on the rail (the rail's top is about 4% down the strip).
      const ch = h * (sv.cartH || 0.34), cw = ch * cart.naturalWidth / cart.naturalHeight;
      const cx = w * (sv.cartX || 0.3), wob = this.reducedMotion ? 0 : Math.sin(ride.distance * 3) * h * 0.002;
      ctx.drawImage(cart, cx - cw / 2, trackTop + trackH * 0.06 - ch + wob, cw, ch);
      // 6. Pickups float ahead of the cart along the rail, at Cat Girl's height; reaching the cart collects them.
      const front = cx + cw * 0.35;
      for (const p of ride.pickups) {
        if (p.z < -1 || p.z > 40) continue;
        const x = front + p.z * pxPerUnit;
        if (x > w + 60) continue;
        const look = PICKUP_LOOK[p.type === 'gem' ? p.color : p.type] || PICKUP_LOOK.lantern;
        const im = p.type === 'lantern' ? (this.img('lan_' + (p.kind || 'lit')) || this.img('lan_lit')) : this.img(look.sprite);
        const ph = h * 0.08, y = trackTop - ch * 0.55 + Math.sin(t * 4 + p.z) * h * 0.006;
        glow(ctx, x, y, ph * 0.9, p.type === 'lantern' ? (LANTERN_GLOW[p.kind] || look.glow) : look.glow);
        if (im) { const pw = ph * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, x - pw / 2, y - ph / 2, pw, ph); }
        else if (p.type === 'key') drawKey(ctx, x, y, ph * 0.3, t);
        else drawGem(ctx, x, y, ph * 0.4, look.fill || '#ffd879');
      }
      ctx.restore();
    }

    // One picture tiled left to right at height hh with its bottom at yBottom, scrolled by `scroll` px.
    // Keeps the picture's shape (never stretched).
    _sideTile(im, scroll, hh, yBottom) {
      const tw = hh * im.naturalWidth / im.naturalHeight;
      if (!(tw > 1)) return;
      let x = -(((scroll % tw) + tw) % tw);
      for (; x < this.w; x += tw) this.ctx.drawImage(im, Math.floor(x), yBottom - hh, Math.ceil(tw) + 1, hh);
    }

    // Cave foreground rock at the screen corners only, never over a lane (R5.8).
    _caveForeground(ride) {
      const cb = ride.caveBlend;
      if (cb <= 0.01) return;
      // Dec 4: with the layout rebuild the nearest walls themselves pass off the screen edges, so the fixed corner
      // rocks (which were squeezed and cut off by the edge) are no longer drawn.
      if (this.useLayout) return;
      const L = this.img('fgLeft'), R = this.img('fgRight');
      if (!L || !R) return;
      const { ctx, w, h } = this;
      const room = this.proj(-0.55, 0).x; // space between the screen edge and the outer lane
      const fw = Math.max(0, Math.min(0.15 * w, room));
      if (fw < 8) return;
      ctx.globalAlpha = cb * 0.9;
      const lh = fw * L.naturalHeight / L.naturalWidth, rh = fw * R.naturalHeight / R.naturalWidth;
      ctx.drawImage(L, 0, h - lh, fw, lh);
      ctx.drawImage(R, w - fw, h - rh, fw, rh);
      ctx.globalAlpha = 1;
    }

    // Cart and passenger slot (R10). Uses the placeholder cart until the rear-view art is named in the manifest.
    _cartSlot(ride) {
      const body = this.img('cartBody');
      if (!body) { this._cart(ride); return; }
      const { ctx } = this;
      const p = this.proj(ride.laneVis, 0);
      const cw = (this.useLayout ? ((this.layout.sizes && this.layout.sizes.cart) || 0.9) : 1.1) * p.spacing; // plan part E2
      const ch = cw * body.naturalHeight / body.naturalWidth;
      const bottom = this.cartY + this._wobble(ride) + ch * 0.08;
      const offs = (ST.MANIFEST && ST.MANIFEST.cart.passengerOffsets) || [];
      // Passengers first, so the cart's high back covers their lower bodies.
      this._riders = [];
      offs.forEach((o, i) => {
        const im = this.img('passenger' + i);
        if (!im) return;
        const pw = o.w * cw, ph = pw * im.naturalHeight / im.naturalWidth;
        const x = p.x + o.x * cw - pw / 2, y = bottom - o.y * ch - ph;
        ctx.drawImage(im, x, y, pw, ph);
        // Only the part above the seat-back (about 0.86 of the cart's height up) is redrawn on top later.
        this._riders.push({ im, x, y, pw, ph, clipBottom: bottom - 0.86 * ch });
      });
      ctx.drawImage(body, p.x - cw / 2, bottom - ch, cw, ch);
    }

    // Cat Girl's head and shoulders (the part above the seat-back) again, over any pickup arriving in her lane.
    _passengerOnTop() {
      const { ctx } = this;
      for (const r of this._riders || []) {
        const h = r.clipBottom - r.y;
        if (h <= 0) continue;
        ctx.save();
        ctx.beginPath(); ctx.rect(r.x - 2, r.y - 2, r.pw + 4, h + 2); ctx.clip();
        ctx.drawImage(r.im, r.x, r.y, r.pw, r.ph);
        ctx.restore();
      }
      this._riders = [];
    }
  }

  ST.Renderer = Renderer;
})(window.SpiritTown = window.SpiritTown || {});
