'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const juego = html.split('\n').filter(l => l.length < 20000).join('\n');

test('ningún punto se dibuja cuadrado: todos llevan textura redonda', () => {
  const ps = juego.match(/new THREE\.PointsMaterial\(\{[^}]*\}/g); assert.ok(ps.length >= 4);
  for (const p of ps) assert.match(p, /map:(GLOW|PUNTO)/, p);
});
test('las estrellas no crecen sin límite al pasar junto a la cámara', () => assert.ok(+juego.match(/gl_PointSize=min\(gl_PointSize,(\d+)\.\)/)[1] <= 4));
test('las partículas del entorno son pequeñas y redondas: ni rayitas, ni cubos', () => {
  assert.doesNotMatch(juego, /ESTELAS:/);
  const restos = juego.slice(juego.indexOf('const debris=['), juego.indexOf('function updateDebris')); assert.match(restos, /SPH\(1,8,6\)/); assert.doesNotMatch(restos, /BX\(/);
  const [, a, b] = restos.match(/size=([\d.]+)\+Math\.random\(\)\*([\d.]+)/); assert.ok(+a + +b <= .2, 'radio máximo');
  assert.match(juego, /frM=new THREE\.InstancedMesh\(new THREE\.SphereGeometry\(/);
});
test('un enemigo recién llegado se distingue: la bruma no lo deja negro', () => {
  const [, c, a, b] = juego.match(/sc\.fog=new THREE\.Fog\((0x[0-9a-f]{6}),(\d+),(\d+)\)/), lejos = 18 + 110;
  assert.ok((lejos - a) / (b - a) < .5, 'conserva más de la mitad de su color'); assert.ok([16, 8, 0].every(d => (c >> d & 255) >= 0x40), 'la bruma no es negra');
});
test('el humo es suave en el centro, sin discos casi opacos', () => {
  const hs = [...juego.matchAll(/addColorStop\(0, ?'rgba\((\d+),(\d+),(\d+),([\d.]+)\)'\)/g)].filter(m => +m[1] < 80); assert.equal(hs.length, 2);
  for (const m of hs) assert.ok(+m[4] <= .6);
});
