'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const lee = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('todos los paquetes dicen lo mismo que LICENSE', () => {
  assert.match(lee('LICENSE'), /2026-2027 0fleo-hard\. Todos los derechos reservados\.\s+Ingeniera: Vane-MCC, con un 5 % de los derechos/); assert.match(lee('README.md'), /\(LICENSE\)/);
  for (const f of ['desktop/package.json', 'android/package.json']) assert.equal(JSON.parse(lee(f)).license, 'UNLICENSED', f);
});
test('los avisos de terceros están completos y viajan con el programa', () => {
  const t = lee('LICENCIAS.md'); assert.match(t, /Copyright © 2010-2021 three\.js authors/); assert.match(t, /The above copyright notice and this permission notice shall be included/);
  assert.doesNotMatch(t, /sin confirmar|no se sabe/i);
  for (const n of ['ambientCG', 'NASA', 'Electron', 'Capacitor', 'fondo-espacio.webp']) assert.ok(t.includes(n), n);
  const van = JSON.parse(lee('desktop/package.json')).build.extraFiles.map(x => x.from); assert.deepEqual(van, ['../LICENSE', '../LICENCIAS.md']);
  assert.match(lee('android/preparar.js'), /'LICENSE', 'LICENCIAS\.md'/); assert.match(lee('index.html'), /SPDX-License-Identifier: MIT/);
});
test('el fondo es el mismo en todas partes y el horizonte va al 65 %', () => {
  const b = fs.readFileSync(path.join(__dirname, '..', 'fondo-espacio.webp')); assert.ok(b.length < 357434);
  assert.ok(!b.includes('ALPH'), 'sin zonas transparentes: en el juego salen negras');
  assert.ok(b.equals(fs.readFileSync(path.join(__dirname, '..', 'desktop/app/fondo-espacio.webp'))));
  for (const f of ['index.html', 'desktop/app/index.html', 'mejoras.js']) assert.ok(lee(f).includes("FONDO_ESPACIO='data:image/webp;base64," + b.toString('base64')), f);
  for (const f of ['index.html', 'desktop/app/index.html']) { assert.match(lee(f), /const HORIZ=\.65,/); assert.match(lee(f), /v=cl\(HORIZ-\(HORIZ-\.5\)\*2\*hh\/H,/); }
});
