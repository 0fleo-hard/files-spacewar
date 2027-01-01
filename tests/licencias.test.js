'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const lee = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('todos los paquetes dicen lo mismo que LICENSE', () => {
  assert.match(lee('LICENSE'), /Todos los derechos reservados/); assert.match(lee('README.md'), /\(LICENSE\)/);
  for (const f of ['desktop/package.json', 'android/package.json']) assert.equal(JSON.parse(lee(f)).license, 'UNLICENSED', f);
});
test('los avisos de terceros están completos y viajan con el programa', () => {
  const t = lee('LICENCIAS.md'); assert.match(t, /Copyright © 2010-2021 three\.js authors/); assert.match(t, /The above copyright notice and this permission notice shall be included/);
  for (const n of ['ambientCG', 'NASA', 'Electron', 'Capacitor', 'fondo-espacio.webp']) assert.ok(t.includes(n), n);
  const van = JSON.parse(lee('desktop/package.json')).build.extraFiles.map(x => x.from); assert.deepEqual(van, ['../LICENSE', '../LICENCIAS.md']);
  assert.match(lee('android/preparar.js'), /'LICENSE', 'LICENCIAS\.md'/); assert.match(lee('index.html'), /SPDX-License-Identifier: MIT/);
});
