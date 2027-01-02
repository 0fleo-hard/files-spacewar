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
/* Electron 44 y posteriores ya no funcionan en Windows de 32 bits: el instalador y el README tienen que decir lo mismo */
test('el programa de Windows lleva un motor con soporte y solo promete 64 bits', () => {
  const p = JSON.parse(lee('desktop/package.json')); assert.ok(+p.devDependencies.electron.match(/\d+/)[0] >= 45);
  assert.deepEqual(p.build.win.target[0].arch, ['x64']); assert.match(lee('README.md'), /Windows 10 o posterior, de 64 bits/);
});
test('ningún README del juego pide a los jugadores que lo empaqueten', () => {
  for (const f of ['README.md', 'desktop/app/README.md']) assert.doesNotMatch(lee(f), /npm |npx |electron|capacitor|win-unpacked|empaquetad/i, f);
});
