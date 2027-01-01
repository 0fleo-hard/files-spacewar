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
  assert.match(html, /id="menuBtn">Menú de inicio</); assert.match(html, /reset\(\);if\(m\)\{abrePortada\(\);pintaSeguir\(\)\}/);
  assert.match(html, /Universo conquistado/); assert.doesNotMatch(html, /Planeta conquistado/i);
});

test('el taller usa solo el plano y tiene seis partes', () => {
  assert.ok(html.includes('#pa.tB{')); assert.doesNotMatch(html, /#pa\.t[AC]\{|id="paS"|ponPlantilla/);
  const b = html.slice(html.indexOf('const RETRATOS='), html.indexOf('const TAL={'));
  assert.equal(b.match(/id:'/g).length, 6); assert.equal(b.match(/[,{]d:'/g).length, 6); assert.equal(b.match(/data:image\/webp/g).length, 6);
});

test('el modelo detallado no bloquea ni rompe la pausa si falta o falla', () => {
  const b = html.slice(html.indexOf('/* se monta a trozos'), html.indexOf('/* MODELO3D:fin */'));
  const crea = new Function('NODRIZA', 'BALIZAS', 'FAROLAS', 'NAVE_S', 'setTimeout', 'console', b + 'return{DETALLE,ponDetalle,ponTren}');
  const vieja = { visible: true }, casco = { visible: true }; let arranca;
  const t = crea({ children: [vieja] }, {}, [], [casco], f => { arranca = f; }, console);
  assert.equal(typeof arranca, 'function');
  t.ponDetalle(); t.ponTren(1); assert.equal(vieja.visible, true); assert.equal(casco.visible, true);
  t.DETALLE.base = { visible: false }; t.DETALLE.tren = { scale: {}, position: {} };
  t.ponDetalle(); assert.deepEqual([vieja.visible, t.DETALLE.base.visible], [false, true]);
  t.ponTren(0); assert.equal(t.DETALLE.tren.visible, false); t.ponTren(1); assert.equal(t.DETALLE.tren.visible, true); assert.ok(Math.abs(t.DETALLE.tren.position.y + .84) < 1e-9);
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
  assert.match(html, /function cierraTaller\(\)\{if\(!TAL\.on\)return;HIPER\.visible=false;ponOrbita\(false\);sueltaFoto\(\)/);
});

test('ya no hay ondas de gota de agua en la pantalla ni en el casco', () => {
  assert.doesNotMatch(html, /ONDAS|mCompone|uMojT|[^a-zA-Z]onda\(/);
});

test('la lluvia avanza como las partículas del espacio, sin caer, y no hay relámpagos', () => {
  const b = html.slice(html.indexOf('const LLUVIA='), html.indexOf('/* focos de la nave'));
  assert.match(b, /vec3\(d\+c,mod\(sem\.z\*74\.\+\(t\*/); assert.match(b, /d=\(sem\.xy-\.5\)/); assert.doesNotMatch(html, /RAYO_C|uRayo|trueno/);
});

test('la entrada en hipervelocidad empieza y termina apagada, y el taller se ve limpio', () => {
  const linea = html.match(/^const hiperK=.*$/m)[0], cl = (v, a, b) => Math.max(a, Math.min(b, v)), suave = v => { v = cl(v, 0, 1); return v * v * (3 - 2 * v); };
  const k = new Function('suave', linea + 'return hiperK')(suave);
  assert.equal(k(0), 0); assert.ok(k(.35) > .99); assert.equal(k(.63), 0); assert.equal(k(1), 0);
});

test('la foto de la órbita se pone y se quita sin perder el fondo del juego', () => {
  const linea = html.match(/^function ponOrbita.*$/m)[0], ORBITA = { tex: null, puesta: false, mapa: null, asp: 1 }, bgP = { visible: true, material: { map: 'juego' } };
  const t = new Function('ORBITA', 'bgP', 'let bgAsp=1.33;' + linea + 'return{ponOrbita,asp:()=>bgAsp}')(ORBITA, bgP);
  t.ponOrbita(true); assert.equal(bgP.material.map, 'juego');
  ORBITA.tex = { image: { width: 3, height: 2 } }; t.ponOrbita(true); assert.equal(bgP.material.map, ORBITA.tex); assert.equal(t.asp(), 1.5);
  t.ponOrbita(true); t.ponOrbita(false); assert.equal(bgP.material.map, 'juego'); assert.equal(t.asp(), 1.33);
});
test('las imágenes de las partes no se ocultan en pantallas bajas', () => assert.doesNotMatch(html, /\.cu\{display:none/));

test('la entrada dura poco, la salida unos 2,6 segundos, y la nave posada se queda quieta', () => {
  const avance = new Function(html.match(/^const avance=.*$/m)[0] + 'return avance')();
  const dura = (dir, k) => { let t = 0; while (k >= 0 && k <= 1 && t < 20) { k += avance(dir, k, .01); t += .01; } return t; };
  assert.equal(avance(0, 1, .05), 0); assert.ok(dura(1, 0) < 2.8); const sale = dura(-1, 1); assert.ok(sale > 2.3 && sale < 2.9, 'sale en ' + sale);
});

test('la partida y la pausa usan la misma nave, y Despegar espera a que esté montada', () => {
  assert.match(html, /for\(const o of NAVE_S\)o\.visible=false/); assert.doesNotMatch(html, /cambiaNave/); assert.match(html, /function despegar\(\)\{if\(faltaNave\(\)\)/); assert.match(html, /DETALLE\.fallo=true;[^\n]*naveLista\(\)/);
});

test('al volver, la nave doma la velocidad: se balancea cada vez menos y acaba en su sitio', () => {
  const vaiven = new Function(html.match(/^const vaiven=.*$/m)[0] + 'return vaiven')(), tope = (a, b) => { let m = 0; for (let t = a; t < b; t += .02) m = Math.max(m, Math.abs(vaiven(t).x)); return m; };
  assert.ok(Math.abs(vaiven(0).x) < 1e-9 && Math.abs(vaiven(0).z) < 1e-9); assert.ok(tope(0, 1) > 2 * tope(1.2, 2.2)); assert.ok(tope(1.2, 2.2) > 2 * tope(2.4, 3.4)); assert.ok(tope(3.6, 5) < .01); assert.equal(vaiven(4).x, 0);
});

test('el cruce del portal va en orden: salto, portal, turbulencia, entrada y destello', () => {
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), suave = v => { v = cl(v, 0, 1); return v * v * (3 - 2 * v); };
  const cruce = new Function('cl', 'suave', html.match(/^const cruce=.*$/m)[0] + 'return cruce')(cl, suave), fin = +html.match(/ATERRIZAJE=(\d+)/)[1];
  for (const t of [null, 0]) assert.deepEqual(cruce(t), { v: 0, p: 0, u: 0, e: 0, d: 0 });
  const llega = (k, m) => { let t = 0; while (t < fin && cruce(t)[k] < m) t += .05; return t; };
  const orden = [llega('v', .6), llega('p', .2), llega('u', .9), llega('e', .1), llega('d', .9)];
  assert.deepEqual([...orden].sort((a, b) => a - b), orden); assert.ok(orden[4] < fin);
  assert.ok(cruce(7.4).u < .01, 'la turbulencia acaba antes de entrar'); assert.ok(cruce(fin).e === 1 && cruce(fin).d === 1);
});

test('la hipervelocidad es una sola y la usan el taller y el portal', () => {
  assert.equal(html.match(/function hipervelocidad\(/g).length, 1); assert.equal(html.match(/[^ ]hipervelocidad\(v,dt/g).length, 2); assert.doesNotMatch(html, /hiperTaller/);
});
