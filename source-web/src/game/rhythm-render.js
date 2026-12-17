/*
 * Rhythm Ride drawing (Build 04), Canvas 2D on the game's canvas.
 * The haunted hallway (assets/rhythm-ride/hallway.png) fills the screen; four floorboard lanes run along its
 * floor toward the moonlit window. Gems glide down the lanes; the floorboard tiles near the bottom are the pads
 * and light up when pressed. Every picture falls back to a drawn shape if it is missing.
 */
(function (ST) {
  'use strict';

  const COLOURS = ['amber', 'teal', 'pink', 'violet'];
  const FILL = ['#f0a640', '#3fc6c0', '#ff7fc4', '#a77bff'];
  const HIT_Z = 1.2;          // depth of the glowing line where gems should be pressed
  const FAR_Z = 60;
  const SPEED = 9;            // depth units per second: boards are visible about 6 s ahead, readable ~3 s
  const BOARD_LEN = 7;        // depth of a sliding floorboard: long, like a real plank
  const KEY_LABELS = ['D / \u2190', 'F / \u2193', 'J / \u2191', 'K / \u2192'];
  const BOARD_LABELS = ['left toes', 'left heel', 'right heel', 'right toes'];
  const clamp01 = (v) => Math.min(1, Math.max(0, v));

  class RhythmRenderer {
    constructor(renderer, assets) { this.r = renderer; this.assets = assets; this.fx = []; }

    // Song time when the window close-up starts to fade in (just after the last floorboard).
    // Shared with rhythm-game.js, which plays the ending sting at this moment.
    static windowTime(session) {
      const end = session.chart.duration || 60;
      const last = session.notes.length ? session.notes[session.notes.length - 1].t : end;
      return Math.max(1, Math.min(last + 0.4, end - 2.5));
    }

    img(k) { return this.assets ? this.assets.get(k) : null; }

    // The hallway picture: the Dec 2 long hallway (window tiny and far), or the first hallway if it is missing.
    // ay is how far down the picture the floor meets the window wall (measured by eye from each picture).
    _hall() {
      const long = this.img('rrHallwayLong');
      if (long) return { img: long, ay: 0.566 };
      const old = this.img('rrHallway');
      return old ? { img: old, ay: 0.563 } : null;
    }

    // Screen geometry for this frame: vanishing point (the window) and the floor band's bottom edges.
    // walk = { zoom, swayX }: walking toward the window (Director, Dec 2: the hallway moves, the window starts
    // small, and the song ends on a close-up of the window). The zoom is around the window, so the far end stays
    // put and the walls slide outward past you.
    _layout(walk) {
      walk = walk || { zoom: 1, swayX: 0 };
      const { w, h } = this.r;
      const hall = this._hall();
      let vx = w / 2 + walk.swayX, vy = h * 0.5, cover = null;
      if (hall) {
        const bg = hall.img;
        const base = Math.max(w / bg.naturalWidth, h / bg.naturalHeight);
        const s = base * walk.zoom;
        const ax = bg.naturalWidth * 0.5, ay = bg.naturalHeight * hall.ay;
        const cx = (w - bg.naturalWidth * base) / 2 + ax * base, cy = (h - bg.naturalHeight * base) / 2 + ay * base;
        const dx = cx - ax * s + walk.swayX, dy = cy - ay * s;
        cover = { img: bg, s, dx, dy };
        vx = dx + ax * s;
        vy = dy + ay * s;   // where the floor meets the window wall
      }
      const hw = Math.min(w * 0.38, h * 0.8);
      return { w, h, vx, vy, yb: h, edges: [0, 1, 2, 3, 4].map((i) => vx - hw + i * hw / 2), cover };
    }

    // The walk at song time t.
    // zoom: grows like walking down a hall (slow at first, faster near the end), 1 to 2.5 by the last note.
    // arrive: 0 to 1 over the quiet end of the song (after the last floorboard), fading in the window close-up.
    // swayX: a tiny side-to-side sway, one per two beats (the step bob was too much, Director Dec 2).
    _walk(t, session, bpm) {
      const end = session.chart.duration || 60;
      const fadeStart = RhythmRenderer.windowTime(session);
      const p = clamp01(t / fadeStart);
      const a = clamp01((t - fadeStart) / Math.max(0.5, end - fadeStart));
      const arrive = a * a * (3 - 2 * a);                           // smooth start and finish
      const beat = (Math.max(0, t) * (bpm || 100)) / 60;
      return {
        zoom: (1 / (1 - 0.6 * p)) * (1 + 1.5 * arrive),
        arrive,
        swayX: this.reducedMotion ? 0 : Math.sin(Math.PI * beat / 2) * this.r.w * 0.0015,
      };
    }

    // The window close-up, drawn over everything below the HUD with the given strength (0..1).
    // It eases from slightly zoomed in to filling the screen, so it settles as you arrive.
    _window(ctx, L, alpha, arrive) {
      const win = this.img('rrWindow');
      if (!win || alpha <= 0) return;
      const s = Math.max(L.w / win.naturalWidth, L.h / win.naturalHeight) * (1.08 - 0.08 * arrive);
      const ww = win.naturalWidth * s, hh = win.naturalHeight * s;
      ctx.globalAlpha = alpha;
      ctx.drawImage(win, (L.w - ww) / 2, (L.h - hh) / 2, ww, hh);
      ctx.globalAlpha = 1;
    }

    // Plank joints across the floor band, sliding toward the player as they walk.
    _joints(ctx, L, t) {
      const GAP = 3;   // depth units between joints
      const off = ((Math.max(0, t) * SPEED) % GAP + GAP) % GAP;
      ctx.strokeStyle = 'rgba(20,8,40,0.35)'; ctx.lineWidth = 1.5;
      for (let z = GAP - off - 1; z < FAR_Z; z += GAP) {
        const a = this._pt(L, 0, z), b = this._pt(L, 4, z);
        ctx.globalAlpha = clamp01((FAR_Z - z) / 20) * 0.8;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Behind the Rhythm Ride menu: the long hallway, standing at its start.
    // Behind the results (arrived = true): the window close-up, where the song ended.
    drawIdle(arrived) {
      const ctx = this.r.ctx;
      const L = this._layout(arrived && !this.img('rrWindow') ? { zoom: 2.5, swayX: 0 } : null);
      this._backdrop(ctx, L);
      if (arrived && this.img('rrWindow')) this._window(ctx, L, 1, 1);
      else this._runners(ctx, L);
    }

    // Director's play test, Dec 3: which floorboard a tap at screen x (CSS pixels, from the canvas's left edge)
    // lands on. The zones are the four floorboards exactly as drawn at the glowing hit line, not quarters of the
    // screen. A tap left or right of the floor goes to the nearest outer floorboard.
    laneAtX(x) {
      const L = this.lastL || this._layout(null);
      const a = this._pt(L, 0, HIT_Z), b = this._pt(L, 4, HIT_Z);
      const lw = (b.x - a.x) / 4;
      if (!(lw > 0)) return 0;
      return Math.max(0, Math.min(3, Math.floor((x - a.x) / lw)));
    }

    // A point on lane edge e (0..4) at depth z.
    _pt(L, e, z) {
      const f = 1 / (1 + Math.max(z, -0.9) * 0.12);
      return { x: L.vx + (L.edges[e] - L.vx) * f, y: L.vy + (L.yb - L.vy) * f, f };
    }

    // session: RhythmSession; t: song time; pads: last poll; info: { title, tutorial, board, countdown }
    draw(session, t, pads, info) {
      const ctx = this.r.ctx;
      this.reducedMotion = this.r.reducedMotion;
      const walk = this._walk(t, session, info.bpm);
      const L = this._layout(walk);
      this.lastL = L; // tap zones follow exactly what is drawn this frame (laneAtX)
      // Flash the floorboard each tap registered on, hit or not, so the player sees which lane counted.
      if (pads && pads.taps) for (const lane of pads.taps) this.fx.push({ lane, text: '', age: 0, tap: true });
      this._backdrop(ctx, L);
      this._runners(ctx, L);
      this._joints(ctx, L, t);
      this._pads(ctx, L, pads, session, t);
      this._notes(ctx, L, session, t);
      this._effects(ctx, L, session);
      this._window(ctx, L, walk.arrive, walk.arrive);   // after the last board: arrive at the window
      if (walk.arrive < 0.5) this._labels(ctx, L, info);
      this._hud(ctx, L, session, t, info);
    }

    _backdrop(ctx, L) {
      if (L.cover) {
        const bg = L.cover.img;
        ctx.drawImage(bg, L.cover.dx, L.cover.dy, bg.naturalWidth * L.cover.s, bg.naturalHeight * L.cover.s);
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, L.h);
        g.addColorStop(0, '#2a1458'); g.addColorStop(0.55, '#3d2178'); g.addColorStop(1, '#1d0f3e');
        ctx.fillStyle = g; ctx.fillRect(0, 0, L.w, L.h);
      }
      // Soft darkening at the edges (the walls are busy), so gems and floorboards stay easy to read.
      const v = ctx.createRadialGradient(L.vx, L.h * 0.7, L.h * 0.2, L.vx, L.h * 0.7, Math.max(L.w, L.h) * 0.75);
      v.addColorStop(0, 'rgba(10,5,30,0)'); v.addColorStop(1, 'rgba(10,5,30,0.55)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, L.w, L.h);
    }

    // Faint coloured runners along each lane, from the pads to the window.
    _runners(ctx, L) {
      for (let i = 0; i < 4; i++) {
        const a = this._pt(L, i, -0.9), b = this._pt(L, i + 1, -0.9), c = this._pt(L, i + 1, FAR_Z), d = this._pt(L, i, FAR_Z);
        ctx.globalAlpha = 0.16; ctx.fillStyle = FILL[i];
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.fill();
      }
      ctx.globalAlpha = 0.5; ctx.strokeStyle = 'rgba(255,240,220,0.5)'; ctx.lineWidth = 1.5;
      for (let e = 0; e <= 4; e++) {
        const a = this._pt(L, e, -0.9), b = this._pt(L, e, FAR_Z);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // One floorboard tile on lane i between depths z0 (near) and z1 (far), drawn row by row in perspective.
    _tile(ctx, L, i, z0, z1, lit, alpha) {
      const img = this.img('rrTile_' + COLOURS[i] + (lit ? '_lit' : '_dim'));
      const top = this._pt(L, i, z1), bot = this._pt(L, i, z0);
      ctx.globalAlpha = alpha;
      if (img) {
        const rows = Math.max(1, Math.round(bot.y - top.y));
        for (let k = 0; k < rows; k += 2) {
          const y = top.y + k;
          const f = (y - L.vy) / (L.yb - L.vy);
          const xl = L.vx + (L.edges[i] - L.vx) * f, xr = L.vx + (L.edges[i + 1] - L.vx) * f;
          const sy = Math.floor(k / rows * img.naturalHeight);
          ctx.drawImage(img, 0, sy, img.naturalWidth, 1, xl + 1, y, xr - xl - 2, 3);
        }
      } else {
        const tr = this._pt(L, i + 1, z1), br = this._pt(L, i + 1, z0);
        ctx.fillStyle = FILL[i]; ctx.globalAlpha = alpha * (lit ? 0.9 : 0.45);
        ctx.beginPath(); ctx.moveTo(bot.x, bot.y); ctx.lineTo(br.x, br.y); ctx.lineTo(tr.x, tr.y); ctx.lineTo(top.x, top.y); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Tutorial only: the next floorboard still to press, and where it is in its count-in.
    //   cue: its corner's name is showing (cueBeats before it lights); lit: its floorboard is lit (lightBeats
    //   before the press). Returns null when nothing is coming soon (a rest) or outside the tutorial.
    _tutorialNext(session, t) {
      if (!session.chart.tutorial) return null;
      const cfg = (ST.CONFIG && ST.CONFIG.rhythmTutorial) || {};
      const spb = session.chart.spb || 0.577;
      const lightAt = (cfg.lightBeats == null ? 1 : cfg.lightBeats) * spb;
      const cueAt = lightAt + (cfg.cueBeats == null ? 1 : cfg.cueBeats) * spb;
      for (let i = session.next; i < session.notes.length; i++) {
        const n = session.notes[i];
        if (n.result) continue;
        if (n.t - t > cueAt) return { n, cue: false, lit: false, upcoming: true };
        return { n, cue: true, lit: n.t - t <= lightAt };
      }
      return null;
    }

    // The resting pads at the glowing line (dim tiles; lit while pressed, and in the tutorial while that
    // corner is the one to press).
    _pads(ctx, L, pads, session, t) {
      const tut = session ? this._tutorialNext(session, t) : null;
      for (let i = 0; i < 4; i++) {
        const flash = this.fx.find((f) => f.lane === i && f.age < 0.25);
        const target = tut && tut.lit && tut.n.lane === i;
        const lit = (pads && pads.held[i]) || !!flash || target;
        this._tile(ctx, L, i, HIT_Z - 1.6, HIT_Z + 1.6, lit, lit ? 1 : 0.55);
        if (flash) {
          // A bright outline around the pad that took the tap, fading over a quarter second.
          const p = [this._pt(L, i, HIT_Z - 1.6), this._pt(L, i + 1, HIT_Z - 1.6), this._pt(L, i + 1, HIT_Z + 1.6), this._pt(L, i, HIT_Z + 1.6)];
          ctx.globalAlpha = 1 - flash.age / 0.25;
          ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 4; ctx.shadowColor = FILL[i]; ctx.shadowBlur = 18;
          ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y); p.slice(1).forEach((q) => ctx.lineTo(q.x, q.y)); ctx.closePath(); ctx.stroke();
          ctx.shadowBlur = 0; ctx.globalAlpha = 1;
        }
      }
      // The glowing line where a gem should be pressed.
      const a = this._pt(L, 0, HIT_Z), b = this._pt(L, 4, HIT_Z);
      ctx.strokeStyle = 'rgba(255,236,170,0.9)'; ctx.lineWidth = 4; ctx.shadowColor = '#ffd879'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Glowing floorboards still to come, far to near (Director, Dec 2: the boards themselves come toward you,
    // so the colour shows which lane to press; no gems on the way in).
    _notes(ctx, L, session, t) {
      const list = [];
      const tut = this._tutorialNext(session, t);
      for (let i = session.next; i < session.notes.length; i++) {
        const n = session.notes[i];
        const z = HIT_Z + (n.t - t) * SPEED;
        if (z > FAR_Z) break;
        // Tutorial (Director, Dec 4): only the next floorboard, and only once it has lit.
        // It shows dim while its name is up, then lights a beat before the press.
        if (session.chart.tutorial && !(tut && tut.n === n && tut.cue)) continue;
        if (!n.result && z > -1) list.push({ n, z, dim: !!(tut && tut.n === n && !tut.lit) });
      }
      for (let k = list.length - 1; k >= 0; k--) {
        const { n, z, dim } = list[k];
        if (dim) { this._tile(ctx, L, n.lane, z, z + BOARD_LEN, false, 0.7); continue; }
        // A board about as long as the pad, with a soft glow around it.
        const l = this._pt(L, n.lane, z), r = this._pt(L, n.lane + 1, z);
        const x = (l.x + r.x) / 2, rad = (r.x - l.x) * 0.9;
        ctx.globalAlpha = clamp01((FAR_Z - z) / 12) * 0.6;
        const g = ctx.createRadialGradient(x, l.y, 0, x, l.y, rad);
        g.addColorStop(0, FILL[n.lane]); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, l.y, rad, 0, Math.PI * 2); ctx.fill();
        // A long plank lying along the lane (front edge reaches the glowing line on the beat), so it reads as a
        // floorboard on the floor in perspective rather than a thin strip.
        this._tile(ctx, L, n.lane, z, z + BOARD_LEN, true, clamp01((FAR_Z - z) / 12));
      }
      ctx.globalAlpha = 1;
    }

    // What a caught board gives: the gem or lantern rises from the pad; the rare star is bigger.
    _rewardImg(rw) {
      if (!rw) return null;
      if (rw.type === 'lantern') return this.img('lan_' + rw.id) || this.img('lan_lit');
      return this.img({ gold: 'gemGold', blue: 'gemBlue', pink: 'gemPink', purple: 'gemPurple', star: 'gemStar' }[rw.id]);
    }

    // Sparkles, the reward and kind words. A miss shows nothing (no penalty, no fuss).
    _effects(ctx, L, session) {
      for (const e of session.events) {
        if (e.type === 'perfect' || e.type === 'good') {
          this.fx.push({ lane: e.lane, text: e.type === 'perfect' ? 'Lovely!' : 'Nice!', reward: e.reward, age: 0 });
          if (e.bonus) this.fx.push({ lane: e.lane, text: 'Rare star gem!', reward: e.bonus, bonus: true, age: 0 });
        } else if (e.type === 'tap') this.fx.push({ lane: e.lane, text: '', age: 0 });
      }
      const dt = 1 / 60;
      for (const f of this.fx) {
        f.age += dt;
        if (!f.text) continue;
        const life = f.bonus ? 1.6 : 0.9;
        const l = this._pt(L, f.lane, HIT_Z), r = this._pt(L, f.lane + 1, HIT_Z);
        const lw = r.x - l.x;
        const x = f.bonus ? L.w / 2 : (l.x + r.x) / 2;
        const rise = f.age * (f.bonus ? 90 : 120);
        ctx.globalAlpha = clamp01(1 - f.age / life);
        ctx.strokeStyle = FILL[f.lane]; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc((l.x + r.x) / 2, l.y, lw * (0.3 + f.age), 0, Math.PI * 2); ctx.stroke();
        const im = this._rewardImg(f.reward);
        const size = lw * (f.bonus ? 0.9 : 0.5);
        const iy = (f.bonus ? L.h * 0.45 : l.y - lw * 0.4) - rise;
        if (im) { const ww = size * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, x - ww / 2, iy - size / 2, ww, size); }
        ctx.fillStyle = '#fff6d8'; ctx.font = (f.bonus ? 'bold 30px' : 'bold 20px') + ' Segoe UI, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(f.text, x, iy - size / 2 - 8);
      }
      ctx.globalAlpha = 1;
      this.fx = this.fx.filter((f) => f.age < (f.bonus ? 1.6 : 0.9));
    }

    // Key (and board corner) names under each pad.
    _labels(ctx, L, info) {
      ctx.textAlign = 'center';
      for (let i = 0; i < 4; i++) {
        const l = this._pt(L, i, HIT_Z - 1.3), r = this._pt(L, i + 1, HIT_Z - 1.3);
        const x = (l.x + r.x) / 2;
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '600 14px Segoe UI, sans-serif';
        ctx.fillText(info.board ? BOARD_LABELS[i] : KEY_LABELS[i], x, l.y - 6);
      }
    }

    _hud(ctx, L, session, t, info) {
      const { w } = L;
      // Progress along the top.
      const p = clamp01(t / session.chart.duration);
      ctx.fillStyle = 'rgba(20,26,51,0.7)'; ctx.fillRect(0, 0, w, 6);
      ctx.fillStyle = '#ffd879'; ctx.fillRect(0, 0, w * p, 6);
      ctx.textAlign = 'left'; ctx.fillStyle = '#f3ecff'; ctx.font = '600 16px Segoe UI, sans-serif';
      ctx.fillText(info.title, 14, 30);
      ctx.textAlign = 'right'; ctx.fillStyle = '#ffd879'; ctx.font = 'bold 18px Segoe UI, sans-serif';
      // Tutorial: catches only, never "of N" (Director, Dec 4: no misses count against the player).
      ctx.fillText(session.chart.tutorial ? `Caught: ${session.lit}`
        : `Caught: ${session.lit} / ${session.total}` + (session.streak >= 2 ? `  \u00b7  ${session.streak} in a row` : ''), w - 14, 30);
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff6d8';
      if (t < 0) { ctx.font = 'bold 34px Segoe UI, sans-serif'; ctx.fillText('Get ready...', w / 2, L.h * 0.3); }
      if (session.chart.tutorial) this._coach(ctx, L, session, t, info);
      else if (info.tutorial) {
        const tips = [[0, 'Glowing floorboards slide toward you. Their colour shows the lane.'],
          [6, 'Press that lane as the board reaches the glowing line: it gives you a gem or a lantern.'],
          [12, info.board ? 'On the board: press a corner (toes or heels, left or right).' : 'Keys D F J K, the arrow keys, or tap the floorboard.'],
          [18, 'Catch 10 in a row for a rare star gem. Missed one? Nothing is lost.'],
          [24, '']];
        const tip = tips.filter((x) => t >= x[0]).pop();
        if (tip && tip[1]) { ctx.font = '600 20px Segoe UI, sans-serif'; ctx.fillText(tip[1], w / 2, L.h * 0.18); }
      }
    }
  }

  // Tutorial coaching text (Director, Dec 4): the round's name, then the next corner's name one beat before its
  // floorboard lights ("left toes"), and "Rest your feet" in the gaps between moves.
  RhythmRenderer.prototype._coach = function (ctx, L, session, t, info) {
    const { w, h } = L;
    const tut = this._tutorialNext(session, t);
    ctx.textAlign = 'center';
    if (t >= 0 && !tut) return; // finished
    const n = tut ? tut.n : session.notes[0];
    ctx.fillStyle = '#ffd879'; ctx.font = '600 22px Segoe UI, sans-serif';
    ctx.fillText(n.roundName, w / 2, h * 0.14);
    ctx.font = '600 17px Segoe UI, sans-serif'; ctx.fillStyle = 'rgba(255,246,216,0.85)';
    ctx.fillText('Press the lit floorboard as it reaches the glowing line. Misses don\u2019t count.', w / 2, h * 0.14 + 26);
    if (t < 0) return;
    if (tut && tut.cue) {
      const key = info.board ? '' : '  (' + KEY_LABELS[n.lane].split(' / ')[0] + ')';
      ctx.font = 'bold 46px Segoe UI, sans-serif'; ctx.fillStyle = FILL[n.lane];
      ctx.shadowColor = 'rgba(10,5,30,0.9)'; ctx.shadowBlur = 10;
      ctx.fillText(n.cue + key, w / 2, h * 0.3);
      ctx.shadowBlur = 0;
    } else {
      ctx.font = '600 26px Segoe UI, sans-serif'; ctx.fillStyle = 'rgba(255,246,216,0.75)';
      ctx.fillText(n.firstOfRound && n.round > 0 ? 'Rest your feet. Next: ' + n.roundName : 'Rest your feet...', w / 2, h * 0.3);
    }
  };

  ST.RhythmRenderer = RhythmRenderer;
  ST.RHYTHM_VIEW = { HIT_Z, SPEED, FAR_Z };
})(window.SpiritTown = window.SpiritTown || {});
