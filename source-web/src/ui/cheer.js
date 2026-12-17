/*
 * Ghost Girl cheering in the lower-left corner during the cart ride (Director, Dec 3).
 * A small sprite with a speech bubble. Each line stays about 3 seconds, then fades.
 *   Ride start:            conductor-welcome, "Grab the lanterns as they glide by!"
 *   First lantern:         conductor-excited, "First light! Keep rolling."
 *   Every 5th lantern (5, 10, 15 ...): conductor-excited, the next line of CHEERS in turn.
 * Placement is in styles.css (#cheer): left edge, clear of the lanes; on touch screens, above LEFT and RIGHT.
 */
(function (ST) {
  'use strict';

  const SPRITES = {
    welcome: 'assets/temp/spirit-town-sprites/ghost-girl-conductor/conductor-welcome.png',
    excited: 'assets/temp/spirit-town-sprites/ghost-girl-conductor/conductor-excited.png',
  };
  const WELCOME = 'Grab the lanterns as they glide by!';
  const FIRST = 'First light! Keep rolling.';
  const CHEERS = ['Lovely catch!', 'The spirits are pleased!', 'Glowing! Keep going!', 'What a view tonight!', 'Smooth riding!'];
  const SHOW_MS = 3000;

  // Pure: what Ghost Girl says after the ride's n-th lantern, or null for nothing.
  // `turn` counts the 5th-lantern cheers already given, so the lines go round in order.
  function lineFor(n, turn) {
    if (n === 1) return { sprite: 'excited', text: FIRST };
    if (n > 1 && n % 5 === 0) return { sprite: 'excited', text: CHEERS[turn % CHEERS.length] };
    return null;
  }

  // The on-screen part. `el` is the #cheer element (img + .bubble inside).
  function Cheer(el) {
    this.el = el;
    this.img = el ? el.querySelector('img') : null;
    this.bubble = el ? el.querySelector('.bubble') : null;
    this.count = 0;
    this.turn = 0;
    this.timer = null;
    // A sprite that fails to load is hidden; the bubble still shows.
    if (this.img) this.img.addEventListener('error', () => { this.img.style.display = 'none'; });
    // Fetch both pictures up front so the first line shows straight away.
    Object.values(SPRITES).forEach((src) => { const im = new Image(); im.src = src; });
  }

  Cheer.prototype.say = function (sprite, text) {
    if (!this.el) return;
    if (this.img && this.img.getAttribute('src') !== SPRITES[sprite]) this.img.src = SPRITES[sprite];
    this.bubble.textContent = text;
    this.el.classList.remove('hidden');
    this.el.classList.add('on');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.el.classList.remove('on'), SHOW_MS);
  };

  // A new cart ride: reset the count and say hello.
  Cheer.prototype.start = function () { this.count = 0; this.turn = 0; this.say('welcome', WELCOME); };

  // A lantern was grabbed in the cart ride.
  Cheer.prototype.lantern = function () {
    this.count++;
    const line = lineFor(this.count, this.turn);
    if (!line) return;
    if (this.count > 1) this.turn++;
    this.say(line.sprite, line.text);
  };

  // Leaving the ride: hide at once.
  Cheer.prototype.stop = function () {
    if (!this.el) return;
    clearTimeout(this.timer);
    this.el.classList.remove('on');
  };

  ST.Cheer = Cheer;
  ST.Cheer.lineFor = lineFor;
  ST.Cheer.LINES = { WELCOME, FIRST, CHEERS };
})(window.SpiritTown = window.SpiritTown || {});
