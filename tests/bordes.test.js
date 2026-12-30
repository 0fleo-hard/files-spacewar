'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8');
const bloque = html.split('/* BORDES:inicio */')[1]?.split('/* BORDES:fin */')[0];
const DIA = 864e5;
const almacen = (d = {}) => ({ d, getItem: k => k in d ? d[k] : null, setItem(k, v) { d[k] = String(v); } });
const monta = (alm, ahora = 100 * DIA) => new Function('localStorage', 'Date', bloque + ';return {suaves,vigilaBordes}')(alm, { now: () => ahora });

test('existe el bloque BORDES y el dibujo lo usa', () => {
  assert.ok(bloque); assert.ok(html.includes('antialias:suaves'));
});
test('un equipo normal conserva los bordes suaves', () => {
  const a = almacen(), v = monta(a); assert.equal(v.suaves, true);
  for (let i = 0; i < 50; i++) v.vigilaBordes(i % 2 ? 40 : 17); // tirones sueltos
  assert.equal(monta(a).suaves, true);
});
test('si sigue lento ya en calidad baja, la próxima vez se abre sin suavizado', () => {
  const a = almacen(), v = monta(a);
  v.vigilaBordes(80); v.vigilaBordes(80); assert.equal(monta(a).suaves, true, 'aún no: el cambio de calidad acaba de ocurrir');
  v.vigilaBordes(80); assert.equal(monta(a).suaves, false);
});
test('a los 30 días se vuelve a probar', () => {
  const a = almacen(), v = monta(a); for (let i = 0; i < 3; i++) v.vigilaBordes(80);
  assert.equal(monta(a, 129 * DIA).suaves, false); assert.equal(monta(a, 131 * DIA).suaves, true);
});
test('sin poder guardar datos, el juego sigue funcionando', () => {
  const roto = { getItem() { throw Error('no'); }, setItem() { throw Error('no'); } }, v = monta(roto);
  assert.equal(v.suaves, true); for (let i = 0; i < 5; i++) v.vigilaBordes(80);
});
