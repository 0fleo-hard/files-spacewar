'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const raiz = path.join(__dirname, '..', process.env.JUEGO || '');
const THREE = require('../three.min.js');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8').replace(/\r\n/g, '\n'); // Windows guarda CRLF

/* dibujo por lotes, con un renderizador de mentira */
const ini = html.indexOf('const LOTES=[]'), fin = html.indexOf('return m}\n', html.indexOf('function loteMallas(')) + 9;
const monta = () => new Function('THREE', 'const sc=new THREE.Scene(),R={render(){}};' + html.slice(ini, fin) + ';return {sc,R,loteBrillos,loteMallas}')(THREE);

test('partículas: solo se dibujan las visibles y con sus valores', () => {
  const { sc, R, loteBrillos } = monta(), l = loteBrillos(3, null, true), m = sc.children[0];
  const a = l.nueva(0xffffff), b = l.nueva(0xff0000);
  R.render(sc); assert.equal(m.visible, false);
  b.visible = true; b.position.set(1, 2, 3); b.scale.setScalar(4); b.material.opacity = .5;
  R.render(sc);
  assert.equal(m.visible, true); assert.equal(m.geometry.instanceCount, 1);
  assert.deepEqual([...m.geometry.attributes.sitio.array.slice(0, 4)], [1, 2, 3, 4]);
  assert.deepEqual([...m.geometry.attributes.tinte.array.slice(0, 4)], [1, 0, 0, .5]);
  b.visible = false; R.render(sc); assert.equal(m.visible, false); assert.ok(!a.visible);
});
test('mallas repetidas: una orden de dibujo y nunca más piezas que sitio', () => {
  const { sc, R, loteMallas } = monta(); let n = 2;
  const m = loteMallas(3, new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), pon => { for (let i = 0; i < n; i++) pon(new THREE.Matrix4().makeTranslation(i, 0, 0), 0xffffff); });
  R.render(sc); assert.equal(sc.children.length, 1); assert.equal(m.count, 2); assert.equal(m.instanceMatrix.array[16 + 12], 1);
  n = 9; R.render(sc); assert.equal(m.count, 3);
  n = 0; R.render(sc); assert.equal(m.visible, false);
});
test('las naves de fondo son más ligeras y del mismo tamaño', () => {
  const bloque = html.split('/* MODELOS:inicio */')[1].split('/* MODELOS:fin */')[0];
  const f = new Function('THREE', 'Q', bloque + ';return {de:(k,x)=>{fino=x;const g=k==="n"?mkShip():mkFoe("avispa");fino=true;return g}}')(THREE, Math.PI / 2);
  for (const k of ['n', 'a']) {
    const mide = g => { let v = 0; g.traverse(o => o.isMesh && (v += o.geometry.attributes.position.count)); return [v, new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3())]; };
    const [v1, t1] = mide(f.de(k, true)), [v2, t2] = mide(f.de(k, false));
    assert.ok(v2 < v1 * .6, v2 + ' de ' + v1);
    for (const e of 'xyz') assert.ok(Math.abs(t2[e] / t1[e] - 1) < .05, k + e);
  }
});
