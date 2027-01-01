'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const THREE = require('../three.min.js');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const bloque = html.split('/* MODELOS:inicio */')[1].split('/* MODELOS:fin */')[0];
const api = new Function('THREE', 'Q', bloque + ';return {mkFoe,mkShip,M,acabado,ocluir,partir}')(THREE, Math.PI / 2);
const mallas = g => { const r = []; g.traverse(o => o.isMesh && r.push(o)); return r; };

test('el tiempo nunca va hacia atrás, aunque el juego tarde en abrir', () => {
  const [, e] = html.match(/const (real=.*?);last=n;/), dt = (n, last) => new Function('n', 'last', 'cl', 'const ' + e + ';return dt')(n, last, (v, a, b) => Math.min(b, Math.max(a, v)));
  assert.equal(dt(1000, 5000), 0); assert.ok(Math.abs(dt(1016, 1000) - .016) < 1e-9); assert.equal(dt(9000, 1000), .05);
});
test('cada material PBR se comporta distinto: pintura, metal, cristal y luces', () => {
  const pintura = api.acabado(0xe6ebf0, 0), oscuro = api.acabado(0x243040, 0), cristal = api.acabado(0x0f3252, 0x0a3a66), luz = api.acabado(0x42cfff, 0x1689d8);
  assert.ok(oscuro.metalness > pintura.metalness + .2); assert.ok(cristal.roughness < .2); assert.ok(luz.metalness <= .1);
  for (const m of [pintura, oscuro, cristal, luz]) assert.ok(m.metalness >= 0 && m.metalness <= 1 && m.roughness > 0 && m.roughness <= 1);
});
test('oclusión ambiental: los huecos se oscurecen y las caras abiertas no', () => {
  /* una caja apoyada sobre una placa grande */
  const g = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(4, .3, 4)), b = new THREE.Mesh(new THREE.BoxGeometry(1, 1.2, 1)); b.position.y = .75; g.add(a, b); g.updateMatrixWorld(true);
  const geos = mallas(g).map(o => api.partir(o.geometry.toNonIndexed().applyMatrix4(o.matrixWorld), .3)), oc = api.ocluir(geos), p = geos[0].attributes.position, n = geos[0].attributes.normal;
  let cerca = 0, nc = 0, lejos = 0, nl = 0;
  for (let i = 0; i < p.count; i++) if (n.getY(i) > .9) { const d = Math.max(Math.abs(p.getX(i)), Math.abs(p.getZ(i))); if (d > .5 && d < .8) { cerca += oc[0][i]; nc++; } else if (d > 1.7) { lejos += oc[0][i]; nl++; } }
  assert.ok(nc && nl && cerca / nc > .2, 'junto a la caja ' + cerca / nc); assert.ok(lejos / nl < .08, 'al aire ' + lejos / nl);
});
test('partir triángulos conserva la superficie', () => {
  const area = g => { const p = g.attributes.position, v = [0, 1, 2].map(() => new THREE.Vector3()); let s = 0; for (let i = 0; i < p.count; i += 3) { v.forEach((q, k) => q.fromBufferAttribute(p, i + k)); s += v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).length() / 2; } return s; };
  const g = new THREE.BoxGeometry(3, 1, 2).toNonIndexed(), h = api.partir(g, .4); assert.ok(h.attributes.position.count > g.attributes.position.count); assert.ok(Math.abs(area(g) - area(h)) < 1e-4);
});
test('todas las naves llevan oclusión, con tamaño razonable y preparadas en poco tiempo', () => {
  const t0 = Date.now(); let max = 0;
  for (const g of [api.mkShip(), ...['avispa', 'raya', 'tenaza', 'martillo', 'vortice', 'cangrejo', 'catedral', 'corona'].map(api.mkFoe)]) {
    let v = 0, sombra = 0; for (const o of mallas(g)) { const a = o.geometry.attributes.oclu; assert.equal(a.count, o.geometry.attributes.position.count); for (const x of a.array) { assert.ok(x >= 0 && x <= 1); if (x > .15) sombra++; } v += a.count; }
    assert.ok(sombra > 0); max = Math.max(max, v);
  }
  assert.ok(max < 30000, 'vértices ' + max); assert.ok(Date.now() - t0 < 6000, 'tarda ' + (Date.now() - t0));
});
test('la escena tiene menos naranja', () => {
  const calidez = h => ((h >> 16 & 255) - (h & 255)) / 255;
  assert.ok(calidez(+html.match(/const dl=new THREE\.DirectionalLight\((0x[0-9a-f]{6})/)[1]) < .25); assert.match(html, /nar\*\.\d+/);
});

test('cada familia de naves lleva su metal, y las luces y cristales no', () => {
  const de = g => mallas(g).map(o => o.material.userData.piel).filter(p => p != null), p = t => [...new Set(de(api.mkFoe(t)))];
  assert.deepEqual([...new Set(de(api.mkShip()))], [0]);
  for (const t of ['avispa', 'raya', 'tenaza', 'cangrejo']) assert.deepEqual(p(t), [1], t);
  for (const t of ['martillo', 'vortice', 'catedral', 'corona']) assert.deepEqual(p(t), [2], t);
  for (const o of mallas(api.mkFoe('avispa'))) if (o.material.emissive.getHex()) assert.equal(o.material.userData.piel, null);
});
test('las texturas van dentro del juego, pesan poco y consta su licencia', () => {
  const l = JSON.parse(html.match(/window\.PIELES=(\[.*?\]);/)[1]); assert.equal(l.length, 3);
  for (const u of l) assert.match(u.slice(0, 30), /^data:image\/webp;base64,/); assert.ok(l.join('').length < 400e3, 'peso ' + l.join('').length);
  const lic = fs.readFileSync(path.join(__dirname, '..', 'LICENCIAS.md'), 'utf8'); for (const n of ['Metal009', 'MetalPlates006', 'Metal038', 'CC0']) assert.ok(lic.includes(n));
});
test('el código añadido a los materiales no usa nombres reservados por el motor', () => {
  const d = html.slice(html.indexOf('const detalle='), html.indexOf('/* c color, e luz propia')); assert.ok(d.length > 200);
  for (const [n] of THREE.ShaderChunk.cube_uv_reflection_fragment.matchAll(/(?<=#define )\w+/g)) assert.doesNotMatch(d, new RegExp('\\b' + n + '\\b'), n);
});
