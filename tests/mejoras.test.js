'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8');
const codigo = html.split('/* REGLAS:inicio */')[1].split('/* REGLAS:fin */')[0] + html.match(/^function pupUpdate\(dt\)\{.*$/m)[0];

/* recoge una mejora con la nave quieta encima y deja pasar dos segundos */
function recoge(tipo, o = {}, x = 0) {
  const s = { x: 0, y: 0, shots: 1, hp: 40, laser: false, laserT: 0, shield: 0, av: {}, mej: { casco: 0, alas: 0, canones: 0, motores: 0, escudo: 0, cabina: 0 }, ...o }, r = { s, sonidos: 0, quitadas: 0 };
  const pups = [{ tipo, x, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 8, m: { position: { set() {} } } }];
  const f = new Function('pups', 's', 'suena', 'dsp', 'sc', 'DMG_emit', codigo + ';return pupUpdate')(pups, s, () => r.sonidos++, () => r.quitadas++, { remove() {} }, () => {});
  r.pasa = seg => { for (let i = 0; i < seg * 60; i++) f(1 / 60); r.quedan = pups.length; return r; };
  return r.pasa(2);
}
test('una mejora de disparo da un disparo, y suena una vez', () => {
  const r = recoge('shots'); assert.equal(r.s.shots, 2); assert.equal(r.sonidos, 1); assert.equal(r.quitadas, 1); assert.equal(r.quedan, 0);
});
test('la vida sube 25 puntos, sin pasar de 100', () => {
  assert.equal(recoge('heal').s.hp, 65); assert.equal(recoge('heal', { hp: 90 }).s.hp, 100);
});
test('láser y escudo se activan', () => {
  assert.equal(recoge('laser').s.laserT, 8); assert.equal(recoge('shield').s.shield, 1);
});
test('no se pasa de 7 disparos', () => assert.equal(recoge('shots', { shots: 7 }).s.shots, 7));
test('una mejora lejana no se recoge y desaparece a los 8 segundos', () => {
  const r = recoge('shots', {}, 5); assert.equal(r.quedan, 1); r.pasa(7); assert.equal(r.quedan, 0); assert.equal(r.s.shots, 1); assert.equal(r.quitadas, 1);
});
