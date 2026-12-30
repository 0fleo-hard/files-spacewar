'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const lee = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('el README da las dos descargas directas al principio', () => {
  const t = lee('README.md'), base = 'https://github.com/0fleo-hard/files-spacewar/releases/latest/download/Guerra-Espacial-3D-';
  for (const f of ['Windows.exe', 'Android.apk']) assert.ok(t.indexOf(base + f) > 0 && t.indexOf(base + f) < 1200, f);
});
test('ningún README del juego pide a los jugadores que lo empaqueten', () => {
  for (const f of ['README.md', 'desktop/app/README.md']) assert.doesNotMatch(lee(f), /npm |npx |electron|capacitor|win-unpacked|empaquetad/i, f);
});
