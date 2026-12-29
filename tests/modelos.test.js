'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
/* JUEGO=desktop/app prueba la versión de escritorio */
const raiz = path.join(__dirname, '..', process.env.JUEGO || '');
const THREE = require('../three.min.js');
const lee = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const html = lee('index.html');
/* sin las líneas gigantes (Three.js y el fondo incrustado) */
const codigo = html.split('\n').filter(l => l.length < 5000).join('\n');

test('sin nombres ni imágenes de modelos ajenos', () => {
  for (const [n, t] of [['index.html', codigo], ['README.md', lee('README.md')]])
    for (const p of [/x-wing/i, /\bTIE\b/, /'tie'/, /y-?wing/i, /snowspeeder/i, /star destroyer/i, /halc[oó]n/i, /falcon/i, /\bR2\b/, /ENEMY_ASSET/])
      assert.doesNotMatch(t, p, n);
});
test('los números de enemigas y jefes no cambian', () => {
  const nums = v => JSON.parse(codigo.match(new RegExp('const ' + v + '=(\\[\\[.*?\\]\\]);'))[1].replace(/'/g, '"')).map(a => a.slice(1));
  assert.deepEqual(nums('T'), [[1.3, 20], [1.8, 40], [2.4, 60], [3.4, 100]]);
  assert.deepEqual(nums('BOSS'), [[5, 400], [4.5, 600], [6, 800], [7, 1000]]);
});

const bloque = html.split('/* MODELOS:inicio */')[1]?.split('/* MODELOS:fin */')[0];
const api = bloque && new Function('THREE', 'Q', bloque + ';return {mkFoe,mkShip,SH_G,SH_M}')(THREE, Math.PI / 2);
const ANCHO = { avispa: 3.5, raya: 4.5, tenaza: 4.7, martillo: 8, vortice: 9.2, cangrejo: 8, catedral: 9.2, corona: 9.2 };
const mallas = g => { const r = []; g.traverse(o => o.isMesh && r.push(o)); return r; };

test('existe el bloque MODELOS', () => assert.ok(api));
for (const [t, w] of Object.entries(ANCHO)) test('modelo ' + t, () => {
  const g = api.mkFoe(t), m = mallas(g), x = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()).x;
  assert.ok(Math.abs(x / w - 1) <= .15, 'ancho ' + x.toFixed(2));
  assert.ok(m.length >= 2 && m.length <= 8, 'mallas ' + m.length);
  for (const o of m) {
    assert.ok(api.SH_G.has(o.geometry) && api.SH_M.has(o.material), 'recurso sin compartir');
    assert.ok([...o.geometry.attributes.position.array].every(Number.isFinite));
  }
  assert.equal(mallas(api.mkFoe(t))[0].geometry, m[0].geometry, 'geometría en caché');
  g.traverse(o => assert.ok(!o.isSprite));
});
test('vencejo: pocas mallas y tamaño parecido al anterior', () => {
  const g = api.mkShip(), x = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()).x;
  assert.ok(mallas(g).length <= 9, 'mallas ' + mallas(g).length);
  assert.ok(x > 5.8 && x < 7.2, 'ancho ' + x.toFixed(2));
});
