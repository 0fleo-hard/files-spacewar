'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const lee = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

/* cuando haya .apk firmado, el README llevará también Guerra-Espacial-3D-Android.apk */
test('el README da la descarga de Windows al principio y no enlaza un .apk que aún no existe', () => {
  const t = lee('README.md'), base = 'https://github.com/0fleo-hard/files-spacewar/releases/latest/download/Guerra-Espacial-3D-';
  const i = t.indexOf(base + 'Windows.exe'); assert.ok(i > 0 && i < 1200); assert.doesNotMatch(t, /download\/[^)]*\.apk/);
  assert.match(lee('.github/workflows/instalador.yml'), /Guerra-Espacial-3D-Windows\.exe/);
});
test('ningún README del juego pide a los jugadores que lo empaqueten', () => {
  for (const f of ['README.md', 'desktop/app/README.md']) assert.doesNotMatch(lee(f), /npm |npx |electron|capacitor|win-unpacked|empaquetad/i, f);
});
