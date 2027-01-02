'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '.', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const bloque = html.split('/* NAVE_METAL:inicio */')[1].split('/* NAVE_METAL:fin */')[0];

class Color { constructor(h = 0) { this.h = h; } set(h) { this.h = h; } }
class Mat { constructor(name, o = {}) { Object.assign(this, { name, color: new Color(1), emissive: new Color(0), roughness: .1, metalness: .1, userData: {} }, o); } clone() { return new Mat(this.name, { roughness: this.roughness, metalness: this.metalness }); } }
function monta() {
  const e = { s: { hp: 100 }, TAL: { on: false }, LOTES: [], fotos: 0, texturas: 0 }, THREE = { Vector2: class { constructor(x, y) { this.x = x; this.y = y; } }, DataTexture: class { constructor(d, w, h) { Object.assign(this, { d, w, h }); } } };
  Object.assign(e, new Function('THREE', 'R', 's', 'TAL', 'LOTES', 'sueltaFoto', 'cl', 'pintaDetalle', bloque + 'return{PIEL_NAVE,DESG,pielNave,texturaDesgaste,pintaNave}')(
    THREE, { initTexture() { e.texturas++; } }, e.s, e.TAL, e.LOTES, () => e.fotos++, (v, a, b) => Math.max(a, Math.min(b, v)), sh => { sh.base = true; }));
  return e;
}
const grupo = (...ms) => { const o = ms.map(m => ({ isMesh: true, material: m })); return { o, traverse(f) { f({}); o.forEach(f); } }; };

test('la nave estrena materiales propios y la plataforma conserva los suyos', () => {
  const e = monta(), b = new Mat('Nave blanco'), x = new Mat('Ventana'), g = grupo(b, b, x), h = grupo(b); e.pielNave([g, h]);
  assert.notEqual(g.o[0].material, b); assert.equal(g.o[0].material, g.o[1].material); assert.equal(h.o[0].material, g.o[0].material, 'un solo material para todas las piezas: se funden en una malla');
  assert.equal(g.o[2].material, x); assert.deepEqual([b.color.h, b.roughness, b.userData], [1, .1, {}]); assert.equal(e.texturas, 1);
  const antes = g.o[0].material; e.pielNave([g]); assert.equal(g.o[0].material, antes, 'repetirlo no la cambia'); assert.equal(e.texturas, 1);
});
test('todos los nombres de material existen en el modelo', () => {
  const e = monta(); for (const n in e.PIEL_NAVE) { assert.ok(html.includes(`('${n}',0x`), n); const [a, b] = e.PIEL_NAVE[n].pin; assert.ok(a >= 0 && a <= 1 && b >= 0 && b <= 1, n); }
});
test('el daño del casco levanta la pintura y repararlo la devuelve; en la pausa se rehace la foto', () => {
  const e = monta(), tic = () => e.LOTES.forEach(f => f()); tic(); assert.equal(e.DESG.value, 0); e.s.hp = 40; tic(); assert.equal(e.DESG.value, .6); assert.equal(e.fotos, 0);
  e.TAL.on = true; e.s.hp = 100; tic(); assert.equal(e.DESG.value, 0); assert.equal(e.fotos, 1); tic(); assert.equal(e.fotos, 1, 'sin cambios no se rehace');
  e.s.hp = -5; tic(); assert.equal(e.DESG.value, 1); e.s.hp = 1e9; tic(); assert.equal(e.DESG.value, 0);
});
test('la textura de desgaste encaja al repetirse y tiene variedad en sus cuatro canales', () => {
  const N = 128, { d } = monta().texturaDesgaste(N), v = (x, y, c) => d[(y * N + x) * 4 + c]; assert.equal(d.length, N * N * 4);
  for (const c of [0, 1, 2, 3]) { let a = 255, b = 0; for (let i = c; i < d.length; i += 4) { a = Math.min(a, d[i]); b = Math.max(b, d[i]); } assert.ok(b - a > 90, 'canal ' + c + ': ' + (b - a)); }
  let borde = 0, dentro = 0; for (let y = 0; y < N; y++) { borde += Math.abs(v(N - 1, y, 2) - v(0, y, 2)); dentro += Math.abs(v(N / 2, y, 2) - v(N / 2 + 1, y, 2)); } assert.ok(borde < dentro * 3 + N * 3, 'sin costura');
});
test('el sombreador añade el desgaste sobre el detalle de siempre', () => {
  const sh = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <color_fragment>\n#include <metalnessmap_fragment>' }; monta().pintaNave(sh, [.6, 1]);
  assert.ok(sh.base); for (const u of ['uDes', 'uDano', 'uPin']) assert.ok(sh.uniforms[u] && sh.fragmentShader.includes(u), u); assert.match(sh.vertexShader, /vPn=position/);
  assert.match(sh.fragmentShader, /metalnessFactor=mix\(metalnessFactor,1\.,metal\)/); assert.match(html, /m\.userData\.pin\?sh=>pintaNave\(sh,m\.userData\.pin\):pintaDetalle/);
});
