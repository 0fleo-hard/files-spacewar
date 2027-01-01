const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '.', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const linea = t => html.split('\n').find(l => l.startsWith(t));

test('el rayo sale y llega justo a sus dos extremos, y se quiebra en medio', () => {
  const quebrada = new Function(linea('function quebrada(') + 'return quebrada')();
  let i = 0; const q = quebrada(12, () => (i++ * .37) % 1);
  assert.equal(q.length, 12); assert.equal(q[0], 0); assert.equal(q[11], 0); assert.ok(q.some(v => Math.abs(v) > .05));
});

test('la imagen final se abandona solo con la calidad ya baja y de forma sostenida', () => {
  const crea = new Function('calidad', 'POS', linea('function midePos(') + 'return midePos');
  const mide = (calidad, ms, n) => { const P = { on: true, t: 0, n: 0 }, f = crea(calidad, P); for (let i = 0; i < n; i++) f(ms); return P.on; };
  assert.equal(mide('baja', 60, 90), false); assert.equal(mide('baja', 60, 50), true); assert.equal(mide('baja', 17, 300), true); assert.equal(mide('alta', 60, 300), true);
});

test('al acabar se puede volver al menú de inicio, y el final habla del universo', () => {
  assert.match(html, /id="menuBtn">Menú de inicio</); assert.match(html, /reset\(\);if\(m\)abrePortada\(\)/);
  assert.match(html, /Universo conquistado/); assert.doesNotMatch(html, /Planeta conquistado/i);
});

test('el taller tiene tres plantillas y seis partes; las que no existen aún dicen «Por definir»', () => {
  for (const c of ['tA', 'tB', 'tC']) assert.ok(html.includes('#pa.' + c + '{'));
  const b = html.slice(html.indexOf('const PIEZAS=['), html.indexOf('const PLANTILLAS'));
  assert.equal(b.match(/id:'/g).length, 6); assert.equal(b.match(/v:\(\)/g).length, 3); assert.match(html, /'Por definir'/);
});
