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

test('el taller usa solo el plano y tiene seis partes; las que no existen aún dicen «Por definir»', () => {
  assert.ok(html.includes('#pa.tB{')); assert.doesNotMatch(html, /#pa\.t[AC]\{|id="paS"|ponPlantilla/);
  const b = html.slice(html.indexOf('const PIEZAS=['), html.indexOf('const TAL={'));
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

test('la foto de la plataforma se suelta al moverse, al despegar y al cerrar el taller', () => {
  const b = html.slice(html.indexOf('function sueltaFoto'), html.indexOf('function haceFoto'));
  const FOTO = { clave: '', puesta: false, objs: [], m: { visible: false } }, TAL = { k: 1, dir: 0, vis: [0, 0] }, cam = { matrixWorld: { elements: [1, 2] } }; let fotos = 0;
  const capa = { n: 3, set(n) { this.n = n; } };
  const foto = new Function('FOTO', 'TAL', 'cam', 'R', 'THREE', 'calidad', 'haceFoto', b + 'return fotoTaller')(FOTO, TAL, cam, { getDrawingBufferSize: () => ({ x: 9, y: 9 }) }, { Vector2: class {} }, 'alta',
    () => { fotos++; FOTO.puesta = FOTO.m.visible = true; capa.n = 3; FOTO.objs = [{ layers: capa }]; });
  foto(9, 9); assert.equal(fotos, 0); foto(9, 9); foto(9, 9); assert.equal(fotos, 1);
  cam.matrixWorld.elements[0] = 5; foto(9, 9); assert.deepEqual([FOTO.puesta, FOTO.m.visible, capa.n], [false, false, 0]); foto(9, 9); assert.equal(fotos, 2);
  TAL.dir = -1; foto(9, 9); foto(9, 9); assert.deepEqual([FOTO.puesta, capa.n, fotos], [false, 0, 2]);
  assert.match(html, /function cierraTaller\(\)\{if\(!TAL\.on\)return;sueltaFoto\(\)/);
});
