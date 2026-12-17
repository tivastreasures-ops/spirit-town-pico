// Summarises a Board Lab recording. Usage: node tests/board-summary.js <file.json> > tests/board-summary.txt
'use strict';
const fs = require('fs');
const d = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const rows = d.rows || [];
const out = [];
out.push('recordedAt ' + d.recordedAt);
out.push('device ' + JSON.stringify(d.device));
out.push('sensorId ' + JSON.stringify(d.sensorId));
out.push('calibration ' + JSON.stringify(d.calibration));
out.push('rows ' + rows.length + (rows.length ? ', ' + (rows.length / rows[rows.length - 1].t).toFixed(1) + ' per s' : ''));
out.push('log:'); (d.log || []).forEach((l) => out.push('  ' + l));
const phases = [['still', 0, 3], ['left', 3, 6], ['right', 6, 9], ['toes', 9, 12], ['heels', 12, 15]];
for (const [name, a, b] of phases) {
  // Skip the first second of each phase (reaction time).
  const r = rows.filter((x) => x.t >= a + 1 && x.t < b);
  if (!r.length) { out.push(name + ': no rows'); continue; }
  const avg = (f) => r.reduce((s, x) => s + f(x), 0) / r.length;
  const min = (f) => Math.min(...r.map(f)), max = (f) => Math.max(...r.map(f));
  out.push(`${name.padEnd(5)} n=${r.length} total ${avg((x) => x.total).toFixed(1)} kg  x avg ${avg((x) => x.x).toFixed(3)} [${min((x) => x.x).toFixed(2)}, ${max((x) => x.x).toFixed(2)}]  y avg ${avg((x) => x.y).toFixed(3)} [${min((x) => x.y).toFixed(2)}, ${max((x) => x.y).toFixed(2)}]  corners kg ${[0, 1, 2, 3].map((s) => avg((x) => x.kg[s]).toFixed(1)).join('/')}`);
}
// Noise while still: spread of x and y.
const still = rows.filter((x) => x.t >= 1 && x.t < 3);
if (still.length) {
  const sd = (f) => { const m = still.reduce((s, x) => s + f(x), 0) / still.length; return Math.sqrt(still.reduce((s, x) => s + (f(x) - m) ** 2, 0) / still.length); };
  out.push(`still noise: x sd ${sd((x) => x.x).toFixed(4)}, y sd ${sd((x) => x.y).toFixed(4)}`);
}
const gaps = rows.slice(1).map((x, i) => x.t - rows[i].t);
if (gaps.length) out.push(`largest gap between readings: ${(Math.max(...gaps) * 1000).toFixed(0)} ms`);
out.push('button pressed in ' + rows.filter((x) => x.button).length + ' rows');
console.log(out.join('\n'));
