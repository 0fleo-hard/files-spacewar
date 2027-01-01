'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const reglas = html.split('/* REGLAS:inicio */')[1].split('/* REGLAS:fin */')[0];
const PARTES = ['casco', 'alas', 'canones', 'motores', 'escudo', 'cabina'];
function monta(o = {}) {
  const s = { hp: 100, shield: 0, chat: 0, av: {}, ...o, mej: { ...Object.fromEntries(PARTES.map(p => [p, 0])), ...o.mej } };
  return Object.assign(new Function('s', reglas + ';return{danoChoque,blindaje,velocidad,cadencia,duracion,golpesEscudo,averia,hayQueReparar,repara,mejora,REPARAR,MEJORAR}')(s), { s });
}
const cerca = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' no es ' + b);

test('sin averías ni mejoras, la nave es la de siempre', () => {
  const t = monta(); cerca(t.danoChoque(), 20); cerca(t.blindaje(5), 5); cerca(t.velocidad(), 17); cerca(t.cadencia(), .2); cerca(t.duracion(8), 8); assert.equal(t.golpesEscudo(), 1);
});
test('cada avería empeora su parte', () => {
  const t = monta({ av: { alas: true, motores: true, canones: true, cabina: true } });
  cerca(t.danoChoque(), 30); cerca(t.velocidad(), 17 * .85); cerca(1 / t.cadencia(), 4); cerca(t.duracion(8), 4);
});
test('tres niveles mejoran cada parte', () => {
  const t = monta({ mej: Object.fromEntries(PARTES.map(p => [p, 3])) });
  cerca(t.danoChoque(), 8 * .7); cerca(t.blindaje(5), 3.5); cerca(t.velocidad(), 17 * 1.24); cerca(1 / t.cadencia(), 6.5); cerca(t.duracion(8), 14); assert.equal(t.golpesEscudo(), 4);
});
test('reparar cobra, arregla y no cobra si no hace falta o no alcanza', () => {
  const t = monta({ chat: 70, hp: 90, av: { alas: true } });
  assert.equal(t.repara('casco'), true); assert.deepEqual([t.s.hp, t.s.chat], [100, 50]); assert.equal(t.repara('casco'), false);
  assert.equal(t.repara('alas'), true); assert.deepEqual([t.s.av.alas, t.s.chat], [false, 35]); assert.equal(t.repara('motores'), false);
  assert.equal(t.repara('escudo'), true); assert.deepEqual([t.s.shield, t.s.chat], [1, 15]); t.s.shield = 0; assert.equal(t.repara('escudo'), false); assert.equal(t.s.chat, 15);
});
test('mejorar cuesta 50, 100 y 150, y se para en el nivel 3', () => {
  const t = monta({ chat: 310 }); for (const q of [260, 160, 10]) { assert.equal(t.mejora('alas'), true); assert.equal(t.s.chat, q); }
  t.s.chat = 999; assert.equal(t.mejora('alas'), false); assert.deepEqual([t.s.mej.alas, t.s.chat], [3, 999]);
});
test('chocar avería partes distintas, hasta cuatro', () => {
  const t = monta(), q = new Set(); for (let i = 0; i < 4; i++) q.add(t.averia()); assert.equal(q.size, 4); assert.equal(t.averia(), null);
});
test('el escudo gasta un golpe cada vez y el enemigo que choca con él se destruye', () => {
  assert.equal(html.match(/s\.shield--/g).length, 2); assert.match(html, /s\.shield--;if\(!f\.boss\)f\.hp=0/); assert.doesNotMatch(html, /s\.shield=(false|true)/);
});
test('una partida nueva empieza sin chatarra, averías ni mejoras', () => {
  assert.match(html, /shield:0,chat:0,av:\{\},mej:\{casco:0,alas:0,canones:0,motores:0,escudo:0,cabina:0\}/);
});
