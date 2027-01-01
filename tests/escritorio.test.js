'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const lee = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').split(/\r?\n/);
const web = lee('index.html'), esc = lee('desktop/app/index.html');

test('escritorio es la versión web con disparo manual, y nada más', () => {
  assert.equal(esc.length, web.length, 'distinto número de líneas');
  const dif = esc.filter((l, i) => l !== web[i]).map(l => l.trim().slice(0, 200));
  assert.equal(dif.length, 2, 'líneas distintas: ' + dif.length);
  assert.match(dif[0], /<kbd>Espacio<\/kbd> disparar/);
  assert.match(dif[1], /^const fire=keys\.Space\|\|ptr;/);
});

test('el programa de Windows incluye el juego', () => {
  const { build } = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'desktop', 'package.json'), 'utf8'));
  /* las rutas son relativas a build.directories.app */
  for (const n of ['index.html', 'main.js', 'preload.js']) {
    assert.ok(build.files.includes(n), 'falta ' + n);
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'desktop', build.directories.app, n)), 'no existe ' + n);
  }
});

test('el programa lleva su icono, en todos los tamaños de Windows', () => {
  const desk = path.join(__dirname, '..', 'desktop');
  const { build } = JSON.parse(fs.readFileSync(path.join(desk, 'package.json'), 'utf8'));
  assert.equal(build.win.icon, 'resources/icon.ico');
  const b = fs.readFileSync(path.join(desk, build.win.icon));
  assert.equal(b.readUInt32LE(0), 0x00010000, 'no es un .ico');
  const lados = [];
  for (let i = 0; i < b.readUInt16LE(4); i++) {
    const e = 6 + i * 16, lado = b[e] || 256, pos = b.readUInt32LE(e + 12);
    /* cada entrada es un PNG cuyo ancho coincide con el anunciado */
    assert.equal(b.toString('latin1', pos + 1, pos + 4), 'PNG');
    assert.equal(b.readUInt32BE(pos + 16), lado);
    lados.push(lado);
  }
  assert.deepEqual(lados, [256, 128, 64, 48, 32, 24, 16]);
});
