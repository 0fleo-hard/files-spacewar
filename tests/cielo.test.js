'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const juego = html.split('\n').filter(l => l.length < 20000).join('\n');

test('ningún punto se dibuja cuadrado: todos llevan textura redonda', () => {
  const ps = juego.match(/new THREE\.PointsMaterial\(\{[^}]*\}/g); assert.ok(ps.length >= 4);
  for (const p of ps) assert.match(p, /map:GLOW/, p);
});
test('las estrellas no crecen sin límite al pasar junto a la cámara', () => assert.match(juego, /gl_PointSize=min\(gl_PointSize,\d+\.\)/));
test('cada estela va de la estrella hacia atrás y no crea objetos en cada cuadro', () => {
  const b = juego.split('/* ESTELAS:inicio */')[1]?.split('/* ESTELAS:fin */')[0]; assert.ok(b);
  let tic, geo; class G { constructor() { this.attributes = {}; geo = this; } setAttribute(k, v) { this.attributes[k] = v; } }
  const THREE = { BufferGeometry: G, BufferAttribute: class { constructor(a) { this.array = a; } }, LineBasicMaterial: class {}, LineSegments: class {}, AdditiveBlending: 2 };
  const SP = new Float32Array(1500).fill(1), SB = new Float32Array(360).fill(2);
  new Function('THREE', 'SP', 'SB', 'sc', 'LOTES', b)(THREE, SP, SB, { add() {} }, { push(f) { tic = f; } });
  const a = geo.attributes.position.array; SB[2] = -50; tic();
  assert.equal(geo.attributes.position.array, a); assert.equal(geo.attributes.position.needsUpdate, true);
  assert.deepEqual([a[0], a[1], a[2]], [2, 2, -50]); assert.deepEqual([a[3], a[4]], [2, 2]); assert.ok(a[5] < -50 && a[5] > -60);
  assert.ok(a.every(Number.isFinite)); const c = geo.attributes.color.array; assert.ok(c[0] > 0); assert.deepEqual([c[3], c[4], c[5]], [0, 0, 0]);
});
test('un enemigo recién llegado se distingue: la bruma no lo deja negro', () => {
  const [, c, a, b] = juego.match(/sc\.fog=new THREE\.Fog\((0x[0-9a-f]{6}),(\d+),(\d+)\)/), lejos = 18 + 110;
  assert.ok((lejos - a) / (b - a) < .5, 'conserva más de la mitad de su color'); assert.ok([16, 8, 0].every(d => (c >> d & 255) >= 0x40), 'la bruma no es negra');
});
test('el humo es suave en el centro, sin discos casi opacos', () => {
  const hs = [...juego.matchAll(/addColorStop\(0, ?'rgba\((\d+),(\d+),(\d+),([\d.]+)\)'\)/g)].filter(m => +m[1] < 80); assert.equal(hs.length, 2);
  for (const m of hs) assert.ok(+m[4] <= .6);
});
