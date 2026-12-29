'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const THREE = require('../three.min.js');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8');
const trozo = n => html.split(`/* ${n}:inicio */`)[1]?.split(`/* ${n}:fin */`)[0];
assert.ok(trozo('IMPACTOS'), 'index.html no tiene el bloque IMPACTOS');

function mundo(reducido) {
  const sc = new THREE.Scene(), giro = { z: { p: 0, v: 0 }, y: { p: 0, v: 0 }, x: { p: 0, v: 0 } };
  const s = { x: 0, y: 0, hp: 100, foes: [] };
  const api = new Function('THREE', 'Q', 'sc', 's', 'giro', 'GLOW', 'DMG_SMOKE_T', 'FUEGO_T', 'burst', 'menosMov', 'calidad',
    trozo('MODELOS') + trozo('IMPACTOS') + ';return {mkFoe,golpe,golpeNave,ondaEscudo,estallar,impactos,IMP}')(
    THREE, Math.PI / 2, sc, s, giro, new THREE.Texture(), new THREE.Texture(), new THREE.Texture(), () => {}, { matches: !!reducido }, 'alta');
  return { sc, s, giro, ...api };
}
function foe(w, t, boss) {
  const m = new THREE.Group(), tilt = new THREE.Group(), mod = w.mkFoe(t);
  tilt.add(mod); m.add(tilt); m.position.set(3, 2, -20);
  return { m, tilt, mod, t, boss, r: 2, x: 3, y: 2, z: -20, hp: 40, max: 60, gz: { p: 0, v: 0 }, gy: { p: 0, v: 0 } };
}
const corre = (w, seg) => { for (let i = 0; i < seg * 60; i++) w.impactos(1 / 60); };

test('es solo visual: no toca vida ni posición', () => {
  const w = mundo(), f = foe(w, 'raya');
  const antes = JSON.stringify([f.x, f.y, f.z, f.hp, f.r, w.s.hp, w.s.x, w.s.y]);
  w.golpe(f, 3.5, 2); w.estallar(f); w.golpeNave(1, 0); w.ondaEscudo(); corre(w, 1);
  assert.equal(JSON.stringify([f.x, f.y, f.z, f.hp, f.r, w.s.hp, w.s.x, w.s.y]), antes);
});
test('muchas explosiones no hacen crecer la escena y todo se apaga', () => {
  const w = mundo(), n = w.sc.children.length;
  for (let i = 0; i < 300; i++) { w.estallar(foe(w, 'martillo')); w.golpe(foe(w, 'avispa'), 3, 2); w.impactos(1 / 60); }
  assert.equal(w.sc.children.length, n);
  assert.ok(w.IMP.vivos() > 0);
  corre(w, 4);
  assert.equal(w.IMP.vivos(), 0); assert.equal(w.sc.children.length, n);
});
test('el jefe estalla en cadena y sus restos desaparecen', () => {
  const w = mundo(), n = w.sc.children.length;
  w.estallar(foe(w, 'catedral', true)); corre(w, .5);
  assert.equal(w.sc.children.length, n + 1);
  corre(w, 4); assert.equal(w.sc.children.length, n);
});
test('destello: tres por segundo como máximo, y ninguno con movimiento reducido', () => {
  for (const [red, max] of [[false, 3], [true, 0]]) {
    const w = mundo(red), f = foe(w, 'martillo'), orig = f.mod.children.map(o => o.material); let n = 0, antes = false;
    for (let i = 0; i < 60; i++) {
      w.golpe(f, 3, 2); const ya = f.mod.children[0].material !== orig[0];
      if (ya && !antes) n++; w.impactos(1 / 60); antes = f.mod.children[0].material !== orig[0];
    }
    assert.ok(n <= max, String(n)); if (!red) assert.ok(n >= 1);
    corre(w, 1); assert.deepEqual(f.mod.children.map(o => o.material), orig);
  }
});
test('la nave se sacude hacia el lado contrario al golpe', () => {
  const w = mundo(); w.golpeNave(1, 0); assert.ok(w.giro.z.v > 0);
  const v = mundo(); v.golpeNave(-1, 0); assert.ok(v.giro.z.v < 0);
});
test('sin temblor de cámara con movimiento reducido', () => {
  const w = mundo(true); w.golpeNave(1, 0); w.estallar(foe(w, 'corona', true)); assert.equal(w.IMP.temblor, 0);
});
