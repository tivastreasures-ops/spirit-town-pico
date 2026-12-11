/*
 * Storybook opening (Director's plan, Dec 3, part B). Three pages with captions drawn by the game.
 * Next page: tap, click, Space, Enter or the right arrow. Skip button or Esc: leave at once.
 * Pages change with a short fade-and-slide (CSS, #screen-story). No page-turn effect.
 */
(function (ST) {
  'use strict';

  const PAGES = [
    { src: 'assets/storybook/page-1.jpg',
      text: 'At 2:14 in the morning, Cat Girl could not sleep. Then a soft shimmer drifted past her window. It was Ghost Girl, smiling in the moonlight.' },
    { src: 'assets/storybook/page-2.jpg',
      text: "Ghost Girl led Cat Girl into Spirit Town. 'The lamp lights are disappearing,' she whispered. 'If we do not find out why, the town will stay dim and sleepy.'" },
    { src: 'assets/storybook/page-3.jpg',
      text: 'Cat Girl and Ghost Girl hurried to the railway. They rode a little cart beneath the moon, gathering dropped gems and lantern pieces.' },
  ];
  const SWAP_MS = 380; // length of the fade-out half of a page change

  function Storybook(els) {
    this.el = els.screen;
    this.page = els.page;
    this.img = els.img;
    this.caption = els.caption;
    this.skipBtn = els.skip;
    this.i = 0;
    this.busy = false;
    this.done = null;
    this.onKey = (e) => {
      if (e.code === 'Escape') { e.preventDefault(); this.finish(); }
      else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight') { e.preventDefault(); this.next(); }
    };
    this.onTap = (e) => { if (e.target !== this.skipBtn) this.next(); };
    this.skipBtn.addEventListener('click', (e) => { e.stopPropagation(); this.finish(); });
  }

  // Fetch the three pictures early (called on Start) so pages never pop in.
  Storybook.preload = function () { PAGES.forEach((p) => { const im = new Image(); im.src = p.src; }); };

  Storybook.prototype.start = function (done) {
    this.done = done;
    this.i = 0;
    this.busy = false;
    this._show(0);
    this.page.classList.remove('sb-out', 'sb-in');
    window.addEventListener('keydown', this.onKey, true);
    this.el.addEventListener('click', this.onTap);
  };

  Storybook.prototype._show = function (i) {
    this.img.src = PAGES[i].src;
    this.img.alt = 'Storybook page ' + (i + 1);
    this.caption.textContent = PAGES[i].text;
  };

  // Next page with a fade-and-slide; after the last page, finish.
  Storybook.prototype.next = function () {
    if (this.busy) return;
    if (this.i >= PAGES.length - 1) { this.finish(); return; }
    this.busy = true;
    this.page.classList.add('sb-out');
    setTimeout(() => {
      this.i++;
      this._show(this.i);
      this.page.classList.remove('sb-out');
      this.page.classList.add('sb-in');
      void this.page.offsetWidth; // let the browser place the new page before it slides in
      this.page.classList.remove('sb-in');
      this.busy = false;
    }, SWAP_MS);
  };

  Storybook.prototype.stop = function () {
    window.removeEventListener('keydown', this.onKey, true);
    this.el.removeEventListener('click', this.onTap);
  };

  Storybook.prototype.finish = function () {
    const done = this.done;
    this.done = null;
    this.stop();
    if (done) done();
  };

  ST.Storybook = Storybook;
  ST.Storybook.PAGES = PAGES;
})(window.SpiritTown = window.SpiritTown || {});
