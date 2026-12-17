/*
 * Story chapters (Director, Dec 3 evening). Replaces the three still storybook pages.
 * Each chapter is a video clip with the Princess narration already mixed in, played once per save:
 *   opening   story-1-2.mp4  fresh start, before Ghost Girl's tutorial          (pages 1 and 2)
 *   gathering story-3.mp4    right after the first cart ride ends                 (page 3)
 *   hallway   story-4.mp4    right before the first Rhythm Ride, cut straight in  (page 4)
 *   home      story-5.mp4    after the First Visitor arrives, first unlock only   (page 5)
 * Captions: the narration line, word for word (assets/voice/README.md), on the gold story plate along the
 * bottom, from the narration's start (assets/storybook/README.md).
 * If a clip is missing, fails, or cannot start WITH sound, a "Tap to begin" card asks for a tap first (that tap
 * lets the browser play sound). If it still cannot play, the still page and its narration mp3 play instead.
 * The clip is never played muted, and no music plays under it. "Skip ›" appears after 1 s; Esc also skips.
 */
(function (ST) {
  'use strict';

  const SB = 'assets/storybook/', VO = 'assets/voice/';
  const LINES = {
    1: 'At 2:14 in the morning, Cat Girl could not sleep. Her Honey Bunny was gone from her pillow. Then a soft shimmer drifted past her window. It was Ghost Girl, smiling in the moonlight\u2026 and looking just a little bit sorry.',
    2: '"I borrowed Honey Bunny," Ghost Girl confessed. "The lamp lights of Spirit Town are disappearing, and he glows when the light is near. But now he\'s lost too." So Cat Girl pulled on her boots.',
    3: 'They rode beneath the moon, gathering dropped gems, keys and lantern pieces. But the trail of light led somewhere else\u2026',
    4: '\u2026to an old house at the edge of town. Far down its haunted hallway, something small was glowing. Honey Bunny! But the floorboards only let you pass if you keep the beat.',
    5: 'The lights of Spirit Town came home, and so did Honey Bunny. And Cat Girl finally fell asleep.',
  };
  // captions: [seconds into the clip when the narration starts, line number]
  const CHAPTERS = {
    opening: { clip: SB + 'story-1-2.mp4', captions: [[1.5, 1], [21.8, 2]],
      pages: [{ img: SB + 'page-1.jpg', voice: VO + 'princess-1-bedroom.mp3', line: 1 }, { img: SB + 'page-2.jpg', voice: VO + 'princess-2-street.mp3', line: 2 }] },
    gathering: { clip: SB + 'story-3.mp4', captions: [[2.1, 3]],
      pages: [{ img: SB + 'page-3.jpg', voice: VO + 'princess-3-gathering.mp3', line: 3 }] },
    hallway: { clip: SB + 'story-4.mp4', captions: [[1.5, 4]],
      pages: [{ img: SB + 'page-4-hallway.jpg', voice: VO + 'princess-4-hallway.mp3', line: 4 }] },
    home: { clip: SB + 'story-5.mp4', captions: [[3.4, 5]],
      pages: [{ img: SB + 'page-5-home.jpg', voice: VO + 'princess-5-home.mp3', line: 5 }] },
  };
  const ORDER = ['opening', 'gathering', 'hallway', 'home'];
  // Director's play test, Dec 3 8 pm: for the MVP the story plays with pictures and narration only, no caption
  // plate. The lines and timings stay here so captions can come back by setting this to true.
  const SHOW_CAPTIONS = false;
  const FLAG = (id) => 'spiritTown.story.' + id;

  // Pure: which caption shows at clip time t (null before the first narration starts).
  function captionAt(chapter, t) {
    let line = null;
    for (const [at, n] of chapter.captions) if (t >= at) line = n;
    return line == null ? null : LINES[line];
  }

  function makeSeen(storage) {
    const mem = {};
    const get = (k) => { try { return (storage && storage.getItem(k)) || mem[k] || null; } catch (_) { return mem[k] || null; } };
    const set = (k) => { mem[k] = 'yes'; try { if (storage) storage.setItem(k, 'yes'); } catch (_) { /* this visit only */ } };
    const del = (k) => { delete mem[k]; try { if (storage) storage.removeItem(k); } catch (_) { /* ignore */ } };
    return {
      has: (id) => get(FLAG(id)) === 'yes',
      mark: (id) => set(FLAG(id)),
      clear: () => ORDER.forEach((id) => del(FLAG(id))), // Settings > Clear saved items
    };
  }

  // The on-screen part. els: { screen, video, img, caption, skip, tap }
  function StoryPlayer(els) {
    this.e = els;
    this.done = null;
    this.timers = [];
    this.voice = null;
    this.onKey = (ev) => {
      if (ev.code === 'Escape') { ev.preventDefault(); this.finish(); }
      else if ((ev.code === 'Space' || ev.code === 'Enter') && this.tapWaiting) { ev.preventDefault(); this.tapWaiting(); }
    };
    els.skip.addEventListener('click', (ev) => { ev.stopPropagation(); this.finish(); });
    els.video.addEventListener('timeupdate', () => this._caption());
    els.video.addEventListener('ended', () => { if (this.mode === 'clip') this.finish(); });
    els.video.addEventListener('error', () => { if (this.mode === 'clip') this._stills(); });
  }

  // Play one chapter, then run done(). The caller decides whether it has been seen.
  StoryPlayer.prototype.play = function (id, done) {
    this._reset();
    this.ch = CHAPTERS[id];
    this.done = done;
    if (!this.ch) { this.finish(); return; }
    window.addEventListener('keydown', this.onKey, true);
    this.timers.push(setTimeout(() => this.e.skip.classList.add('on'), 1000)); // "Skip ›" after 1 s
    this._clip(false);
  };

  // Try the clip with sound. If the browser refuses, ask for a tap once; after that, the stills.
  StoryPlayer.prototype._clip = function (afterTap) {
    const v = this.e.video;
    this.mode = 'clip';
    this._show('video');
    v.muted = false;
    v.src = this.ch.clip;
    v.currentTime = 0;
    this._caption();
    let p;
    try { p = v.play(); } catch (_) { p = Promise.reject(); }
    Promise.resolve(p).catch((err) => {
      if (this.mode !== 'clip') return;
      // NotAllowedError = the browser wants a tap before sound; anything else (missing file, can't decode) = stills.
      const blocked = err && err.name === 'NotAllowedError';
      if (blocked && !afterTap) this._askTap(() => this._clip(true));
      else this._stills();
    });
  };

  StoryPlayer.prototype._askTap = function (then) {
    this.mode = 'tap';
    this._show('tap');
    const go = (ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); this.tapWaiting = null; this.e.tap.removeEventListener('click', go); then(); };
    this.tapWaiting = go;
    this.e.tap.addEventListener('click', go);
  };

  // Fallback: each still page with its narration mp3 and caption, then the next. A tap moves on early.
  StoryPlayer.prototype._stills = function () {
    this.mode = 'stills';
    try { this.e.video.pause(); this.e.video.removeAttribute('src'); this.e.video.load(); } catch (_) { /* ignore */ }
    this._page(0);
  };

  StoryPlayer.prototype._page = function (i) {
    const pages = this.ch.pages;
    if (i >= pages.length) { this.finish(); return; }
    const pg = pages[i];
    this._show('img');
    this.e.img.src = pg.img;
    this.e.caption.textContent = SHOW_CAPTIONS ? LINES[pg.line] : '';
    this.e.caption.classList.toggle('on', SHOW_CAPTIONS);
    this._stopVoice();
    const next = () => { if (this.mode === 'stills' && this.pageNo === i) { this.pageNo = -1; this._page(i + 1); } };
    this.pageNo = i;
    this.e.screen.onclick = (ev) => { if (ev.target !== this.e.skip) next(); };
    try {
      const a = new Audio(pg.voice);
      this.voice = a;
      a.addEventListener('ended', () => this.timers.push(setTimeout(next, 900)));
      a.addEventListener('error', () => this.timers.push(setTimeout(next, 9000)));
      const pp = a.play();
      if (pp && pp.catch) pp.catch(() => this._askTap(() => {
        this.mode = 'stills';
        this._show('img');
        this.e.caption.classList.toggle('on', SHOW_CAPTIONS);
        a.play().catch(() => this.timers.push(setTimeout(next, 9000)));
      }));
    } catch (_) { this.timers.push(setTimeout(next, 9000)); }
  };

  StoryPlayer.prototype._caption = function () {
    if (this.mode !== 'clip') return;
    const text = SHOW_CAPTIONS ? captionAt(this.ch, this.e.video.currentTime || 0) : null;
    this.e.caption.textContent = text || '';
    this.e.caption.classList.toggle('on', !!text);
  };

  // Which layer shows: 'video', 'img' or 'tap'.
  StoryPlayer.prototype._show = function (which) {
    this.e.video.classList.toggle('hidden', which !== 'video');
    this.e.img.classList.toggle('hidden', which !== 'img');
    this.e.tap.classList.toggle('hidden', which !== 'tap');
    if (which === 'tap') this.e.caption.classList.remove('on');
  };

  StoryPlayer.prototype._stopVoice = function () { if (this.voice) { try { this.voice.pause(); } catch (_) { /* ignore */ } this.voice = null; } };

  StoryPlayer.prototype._reset = function () {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    this._stopVoice();
    this.mode = null;
    this.tapWaiting = null;
    this.pageNo = -1;
    this.e.screen.onclick = null;
    this.e.skip.classList.remove('on');
    this.e.caption.classList.remove('on');
    window.removeEventListener('keydown', this.onKey, true);
    try { this.e.video.pause(); } catch (_) { /* ignore */ }
  };

  // Review screenshots only (?storyshot=<chapter>, tools/story-shots.ps1): hold the clip on its first frame with
  // its first caption shown on the plate (in play the caption waits for the narration); still=true shows the
  // first fallback page instead. Nothing plays and nothing is marked as seen.
  StoryPlayer.prototype.review = function (id, still) {
    this._reset();
    this.ch = CHAPTERS[id];
    if (!this.ch) return;
    this.e.skip.classList.add('on');
    if (still) {
      this.mode = 'review';
      const pg = this.ch.pages[0];
      this._show('img');
      this.e.img.src = pg.img;
      this.e.caption.textContent = LINES[pg.line];
      this.e.caption.classList.add('on');
      return;
    }
    const v = this.e.video;
    this._show('video');
    v.muted = true;            // review only: a screenshot never plays sound
    v.preload = 'auto';
    v.src = this.ch.clip;
    this.mode = 'review';      // no live caption updates, no fallback to the stills
    this.e.caption.textContent = SHOW_CAPTIONS ? LINES[this.ch.captions[0][1]] : '';
    this.e.caption.classList.toggle('on', SHOW_CAPTIONS);
    v.addEventListener('loadeddata', () => { try { v.currentTime = 0.05; } catch (_) { /* ignore */ } }, { once: true });
  };

  StoryPlayer.prototype.stop = function () { this._reset(); this.done = null; };

  StoryPlayer.prototype.finish = function () {
    const done = this.done;
    this.done = null;
    this._reset();
    if (done) done();
  };

  ST.Story = { CHAPTERS, ORDER, LINES, SHOW_CAPTIONS, captionAt, makeSeen, StoryPlayer };
})(window.SpiritTown = window.SpiritTown || {});
