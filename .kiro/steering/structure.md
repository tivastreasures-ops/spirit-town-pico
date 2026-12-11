# Structure

- `index.html`, `styles.css`: the page.
- `src/input/`: one file per input device. Game code never reads a device directly. Do not edit these without a task that says so (tests hash them).
- `src/game/`: ride logic (`ride.js`), drawing (`render.js`), settings (`config.js`), art manifest (`assets.js`), scenery placement (`scenery.js`), saved inventory (`inventory.js`), sounds (`audio.js`), seeded random (`rng.js`).
- `src/ui/`: debug readout and other screens.
- `assets/`: art. Never edit, move or rename source PNGs. `assets/references/` is reference only.
- `tests/`: logic tests and run scripts. `tools/`: review-screenshot script (headless Edge).
- `docs/`: planning records. `PROGRESS.md` gets a dated entry for each build, separating verified from not verified.
- `.kiro/specs/<build>/`: requirements, design and tasks. Never add `.kiro` to `.gitignore`.
- Keep functions small and commented in plain English.
