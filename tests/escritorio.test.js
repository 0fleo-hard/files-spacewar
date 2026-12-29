'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const lee = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').split(/\r?\n/);
const web = lee('index.html'), esc = lee('desktop/app/index.html');

test('escritorio es la versión web con disparo manual, y nada más', () => {
  assert.equal(esc.length, web.length, 'distinto número de líneas');
  const dif = esc.filter((l, i) => l !== web[i]).map(l => l.trim().slice(0, 200));
  assert.equal(dif.length, 2, 'líneas distintas: ' + dif.length);
  assert.match(dif[0], /Disparar: espacio/);
  assert.match(dif[1], /^const fire=keys\.Space\|\|ptr;/);
});
