'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8');
const bloque = html.split('/* GIRO:inicio */')[1]?.split('/* GIRO:fin */')[0];
assert.ok(bloque, 'index.html no tiene el bloque GIRO');
const { muelle, giroJugador, giroEnemigo } = new Function(bloque + ';return {muelle,giroJugador,giroEnemigo}')();

const G = Math.PI / 180;
/* simula `seg` segundos a `fps` imágenes por segundo; devuelve la lista de ángulos */
function simula(fps, seg, objetivo) {
  const e = { p: 0, v: 0 }, r = [];
  for (let i = 0; i < Math.round(fps * seg); i++) r.push(muelle(e, objetivo, 1 / fps, 14, .6).p);
  return r;
}

test('no pasa de 50 grados', () => assert.ok(Math.max(...simula(60, 2, .79)) <= 50 * G));
test('rebote pequeño', () => {
  const pico = Math.max(...simula(60, 2, .79));
  assert.ok(pico > .79 * 1.05 && pico < .79 * 1.12, String(pico));
});
test('estable en medio segundo', () => assert.ok(simula(60, 2, .79).slice(30).every(a => Math.abs(a - .79) < .04)));
test('igual a 30, 60 y 144 imágenes por segundo', () => {
  const f = [30, 60, 144].map(n => simula(n, .5, .79).at(-1));
  assert.ok(Math.max(...f) - Math.min(...f) < 1e-6);
});
test('una pausa larga no lo dispara', () => assert.ok(Math.abs(muelle({ p: 0, v: 0 }, .79, 5, 14, .6).p - .79) < 1e-6));
test('gira hacia donde se mueve', () => {
  const d = giroJugador(17, 17, false), i = giroJugador(-17, -17, false);
  assert.ok(d.z < 0 && d.y < 0 && d.x > 0 && Math.abs(d.z) <= .79);
  assert.ok(i.z > 0 && i.y > 0 && i.x < 0);
});
test('contra el borde se endereza', () => {
  const d = giroJugador(17, 0, true);
  assert.equal(Math.abs(d.z), 0); assert.equal(Math.abs(d.y), 0);
});
test('los jefes se inclinan menos', () => {
  assert.ok(giroEnemigo(5, false).z < 0);
  assert.ok(Math.abs(giroEnemigo(5, true).z) < Math.abs(giroEnemigo(5, false).z) / 2);
});
