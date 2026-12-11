// Notes per level for every song in beatmaps-data.js, and the average gap between Easy notes.
// Writes tests/tier-counts.txt. Run: node tests/tier-counts.js
'use strict';
const fs = require('fs');
const path = require('path');
global.window = {};
require(path.join(__dirname, '..', 'src', 'game', 'beatmaps-data.js'));
const B = global.window.SpiritTown.BEATMAPS;
const lines = [];
for (const [key, s] of Object.entries(B)) {
  const easy = s.notes.filter((n) => n[1] === 0).length;
  const med = s.notes.filter((n) => n[1] <= 1).length;
  const beats = s.duration * s.bpm / 60;
  lines.push(`${key.padEnd(30)} ${String(s.duration).padStart(7)}s  bpm ${s.bpm}  easy ${String(easy).padStart(4)}  medium ${String(med).padStart(4)}  hard ${String(s.notes.length).padStart(4)}  ` +
    `easy gap ${(s.duration / Math.max(1, easy)).toFixed(2)}s  easy per beat ${(easy / beats).toFixed(2)}`);
}
fs.writeFileSync(path.join(__dirname, 'tier-counts.txt'), lines.join('\n') + '\nEND\n');
