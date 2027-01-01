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

test('el modelo detallado no bloquea ni rompe la pausa si falta o falla', () => {
  const b = html.slice(html.indexOf('/* se monta a trozos'), html.indexOf('/* MODELO3D:fin */'));
  const crea = new Function('NODRIZA', 'BALIZAS', 'FAROLAS', 'NAVE_S', 'setTimeout', 'console', b + 'return{DETALLE,ponDetalle,cambiaNave}');
  const vieja = { visible: true }, casco = { visible: true }; let arranca;
  const t = crea({ children: [vieja] }, {}, [], [casco], f => { arranca = f; }, console);
  assert.equal(typeof arranca, 'function');
  t.ponDetalle(); t.cambiaNave(true); assert.equal(vieja.visible, true); assert.equal(casco.visible, true);
  t.DETALLE.base = { visible: false }; t.DETALLE.nave = { visible: false };
  t.ponDetalle(); t.cambiaNave(true); assert.deepEqual([vieja.visible, casco.visible, t.DETALLE.base.visible, t.DETALLE.nave.visible], [false, false, true, true]);
  t.cambiaNave(false); assert.deepEqual([casco.visible, t.DETALLE.nave.visible], [true, false]);
  assert.match(b, /montaTaller\(\)\.catch/);
});
