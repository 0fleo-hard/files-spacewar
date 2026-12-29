'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const lee = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('todos los paquetes llevan la última versión de VERSIONES.md', () => {
  const v = lee('VERSIONES.md').match(/^### (\d+\.\d+\.\d+)/m);
  assert.ok(v, 'VERSIONES.md no tiene ninguna versión');
  for (const f of ['desktop/package.json', 'desktop/app/package.json', 'android/package.json'])
    assert.equal(JSON.parse(lee(f)).version, v[1], f);
});
