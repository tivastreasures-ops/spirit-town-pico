# Tech

- Plain HTML, CSS and JavaScript with Canvas 2D. No build step, no dependencies, no backend, no login. Classic `<script>` tags (not modules), so `index.html` runs by double-click from disk.
- Static hosting (GitHub Pages) so judges can play from a public link. MIT licence for code.
- Responsive: desktop Chrome/Edge and Android Chrome in landscape. Canvas device pixel ratio capped at 2.
- Inputs: one adapter per device in `src/input/`, all returning `{speed, lane, grab}`. Keyboard and touch always work. Planned: phone tilt (needs https), Wii Balance Board (Gamepad API path first; must be proven before any claim).
- Art is loaded only from the manifest in `src/game/assets.js`. A missing file falls back to a drawn shape, never an error. `?placeholder=1` shows the plain-shapes look.
- Ride settings live in `src/game/config.js`. `null` means "not decided".
- Tests: `node tests/ride-logic.test.js` (no install). They also check the three input files are byte-for-byte unchanged.
- The Kiro shell on Janky is unreliable for long commands: write results to a file with a tag and read the file. Never report a check as passed unless it actually ran.
