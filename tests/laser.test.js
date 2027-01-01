'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const THREE = require('../three.min.js');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const bloque = html.split('/* PLASMA:inicio */')[1].split('/* PLASMA:fin */')[0];
let pix; const doc = { createElement: () => ({ getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData: i => { pix = i.data; } }) }) };
const api = new Function('THREE', 'document', 'LOTES', bloque + ';return {plasma,ENERGIA_T,enT}')(THREE, doc, []);

test('la textura de energía tiene vetas marcadas y encaja al repetirse', () => {
  const v = (i, j) => pix[(((j + 128) % 128) * 64 + (i + 64) % 64) * 4]; let min = 255, max = 0, dentro = 0, borde = 0;
  for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) { min = Math.min(min, v(i, j)); max = Math.max(max, v(i, j)); const d = Math.max(Math.abs(v(i, j) - v(i + 1, j)), Math.abs(v(i, j) - v(i, j + 1))); if (i === 63 || j === 127) borde = Math.max(borde, d); else dentro = Math.max(dentro, d); }
  assert.ok(min < 60 && max > 220, min + '-' + max); assert.ok(borde <= dentro + 5, 'costura ' + borde + ' frente a ' + dentro);
});
test('el efecto se inserta en el material y no usa nombres del motor', () => {
  const m = api.plasma(new THREE.MeshBasicMaterial(), 1, 3), l = THREE.ShaderLib.basic, sh = { uniforms: {}, vertexShader: l.vertexShader, fragmentShader: l.fragmentShader }; m.onBeforeCompile(sh);
  assert.match(sh.fragmentShader, /texture2D\(enMapa/); assert.match(sh.vertexShader, /enV=-mvPosition/); assert.equal(sh.uniforms.enT, api.enT, 'todos comparten el mismo reloj');
});
test('todos los láseres llevan textura y el daño no cambia', () => {
  assert.match(html, /plasma\(mBeam,1/); assert.match(html, /capa\(plasma\(/); assert.match(html, /plasma\(m, 0/);
  assert.match(html, /f\.hp-=60\*dt/); assert.match(html, /else\{s\.hp-=blindaje\(5\);/); assert.match(html, /g\.hp-=10;/);
});
test('los disparos se estiran al volar sin crecer sin límite', () => {
  const e = new Function(html.match(/const estira=.*;/)[0] + 'return estira')(), m = { userData: {}, position: { z: -1.8 } };
  const a = e(m); m.position.z = -8; const b = e(m); m.position.z = -120; const c = e(m); assert.ok(a < b && b < c && c <= 3.5);
});
