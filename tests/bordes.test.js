'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const bordes = html.split('/* BORDES:inicio */')[1].split('/* BORDES:fin */')[0], graficos = html.split('/* GRAFICOS:inicio */')[1].split('/* GRAFICOS:fin */')[0];
const medidor = html.slice(html.indexOf('let medT=0'), html.indexOf("ponGrafico(graf);$('paGr')"));
const UHD = 'ANGLE (Intel, Intel(R) UHD Graphics 600 Direct3D11 vs_5_0 ps_5_0, D3D11)', RTX = 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)';
const almacen = (d = {}) => ({ d, getItem: k => k in d ? d[k] : null, setItem(k, v) { d[k] = String(v); }, removeItem(k) { delete d[k]; } });

/* abre el juego con una tarjeta y unos datos guardados */
function abre(alm = almacen(), gpu = RTX, dpr = 1, [ancho, alto] = [1366, 768]) {
  const reparto = [];
  const doc = { createElement: () => ({ getContext: () => gpu ? { getExtension: () => ({ loseContext() {} }), getParameter: () => gpu } : null }) };
  const boton = { textContent: '', title: '' }, sombra = { autoUpdate: false }, mapa = { dispose() { this.fuera = true; } };
  const dl = { shadow: { map: mapa, mapSize: { x: 1024, set(x) { this.x = x; } } } }, POS = { on: false }, PIELES = [{ value: { image: {}, anisotropy: 4 } }];
  const R = { shadowMap: sombra, capabilities: { getMaxAnisotropy: () => 16 }, setPixelRatio(v) { this.pr = v; } };
  const j = new Function('localStorage', 'document', 'dl', 'POS', 'PIELES', 'R', '$', 'devicePixelRatio', 'innerWidth', 'innerHeight', 'reparte', 'let extras=true;' + bordes + graficos + medidor + ';ponGrafico(graf);return{medir,eligeGrafico,GRAF,ver:()=>({graf,elegido,suaves,calidad,extras,escala})}')(alm, doc, dl, POS, PIELES, R, () => boton, dpr, ancho, alto, g => reparto.push(g));
  return Object.assign(j, { reparto, boton, sombra, dl, POS, PIELES, R, alm, tramo(ms, n = 1) { while (n--) for (let t = 0; t < 3000; t += ms) j.medir(ms); } });
}

test('la primera vez elige según la tarjeta: Bajo en una integrada modesta, Medio en las demás', () => {
  assert.equal(abre(undefined, UHD).ver().graf, 'bajo'); assert.equal(abre(undefined, RTX).ver().graf, 'medio');
  assert.equal(abre(undefined, 'Adreno (TM) 506').ver().graf, 'bajo'); assert.equal(abre(undefined, 'Adreno (TM) 740').ver().graf, 'medio');
  assert.equal(abre(undefined, null).ver().graf, 'medio', 'sin datos de la tarjeta también abre');
});
test('el botón recorre Bajo, Medio y Ultra, y lo recuerda', () => {
  const j = abre(undefined, UHD); assert.equal(j.boton.textContent, 'Gráficos: Bajo'); j.eligeGrafico(); assert.equal(j.boton.textContent, 'Gráficos: Medio');
  j.eligeGrafico(); assert.equal(j.boton.textContent, 'Gráficos: Ultra'); assert.equal(abre(j.alm, UHD).ver().graf, 'ultra'); j.eligeGrafico(); assert.equal(j.ver().graf, 'bajo');
});
const estado = j => [j.ver().suaves, j.ver().calidad, j.ver().extras, j.POS.on, j.sombra.autoUpdate, j.dl.shadow.mapSize.x, j.PIELES[0].value.anisotropy, j.R.pr];
test('Bajo es el ajuste probado en la UHD 600: todos los efectos a 1,5 de nitidez, sin los bordes de la gráfica', () => {
  const j = abre(undefined, UHD), g = j.GRAF.bajo; assert.deepEqual(estado(j), [false, 'alta', true, true, true, 2048, 16, 1.5]);
  for (const k of ['cantidad', 'restos', 'fino', 'rayos', 'halo']) assert.ok(g[k] > 0, k);
  assert.match(html, /posQ\.material=suaves\?mSuma:mBordes/); assert.match(html, /if\(!extras\)apagaSombras\(\);/); assert.match(html, /uLuz\.value=1;/);
});
test('lo guardado con los niveles de antes no cuenta: aquel Ultra es el Bajo de ahora', () => { assert.equal(abre(almacen({ graficos: 'ultra' }), UHD).ver().graf, 'bajo'); });
test('cada nivel pide bastante más que el anterior', () => {
  const { bajo, medio, ultra } = abre().GRAF; for (const k of ['cantidad', 'restos', 'fino', 'rayos', 'halo', 'pixeles']) assert.ok(bajo[k] < medio[k] && medio[k] < ultra[k], k);
  for (const d of [1, 1.25, 2, 3]) assert.ok(bajo.nitidez(d) <= medio.nitidez(d) && medio.nitidez(d) < ultra.nitidez(d)); assert.ok(ultra.mapa > bajo.mapa);
});
test('Ultra lo lleva todo activo y nunca baja, aunque vaya lento', () => {
  const j = abre(almacen({ 'nivel-graficos': 'ultra' }), UHD), todo = [true, 'alta', true, true, true, 4096, 16, 2]; assert.deepEqual(estado(j), todo); j.tramo(200, 20); assert.deepEqual(estado(j), todo);
  assert.equal(j.reparto.at(-1), j.GRAF.ultra);
});
test('en pantallas enormes no dibuja más píxeles de la cuenta', () => {
  for (const g of ['bajo', 'medio', 'ultra']) for (const p of [[1366, 768], [1920, 1080], [3840, 2160], [7680, 4320]]) { const j = abre(almacen({ 'nivel-graficos': g }), RTX, 2, p); assert.ok(p[0] * p[1] * j.R.pr ** 2 <= j.GRAF[g].pixeles * 1.001, g + p); }
});
test('si Bajo va muy lento baja la nitidez, luego las partículas, las sombras y al final el destello', () => {
  const j = abre(undefined, UHD), e = []; j.tramo(33, 5); assert.equal(j.ver().escala, 1, 'a 30 imágenes por segundo no toca nada');
  j.tramo(70, 2); j.tramo(33); j.tramo(70, 2); j.tramo(33); assert.equal(j.ver().escala, 1, 'los tirones del principio no cuentan');
  for (let i = 0; i < 2; i++) { j.tramo(70, 3); e.push(j.ver().escala); } assert.deepEqual(e, [.85, .7]); assert.equal(j.ver().calidad, 'alta');
  j.tramo(70, 3); assert.deepEqual([j.ver().calidad, j.ver().extras], ['baja', true]); j.tramo(70, 3); assert.deepEqual([j.ver().extras, j.POS.on], [false, true]); j.tramo(70, 3); assert.equal(j.POS.on, false);
});
test('partículas, estrellas y restos siguen al nivel sin salirse de su reserva', () => {
  const MAS = { v: 1 }, tope = new Function('MAS', html.slice(html.indexOf('tope3=('), html.indexOf(',hueco=(')).replace('tope3=', 'return ') )(MAS);
  for (const [n, base] of [[960, 320], [270, 90], [288, 96], [180, 60], [1800, 600]]) for (const v of [1, 1.5, 2.2, 3]) { MAS.v = v; assert.ok(Math.round(base * v) <= n); assert.equal(tope({ length: n }, base), Math.round(base * v)); }
  const g = html.slice(html.indexOf('function reparte(g)')).split('\n').slice(0, 5).join(''); for (const x of ['MAS.v', 'MAS.restos', 'FINO.value', 'brG.', 'sg.', 'sg2.', 'RESTOS.polvo']) assert.ok(g.includes(x), x);
});
test('con fluidez recupera nitidez, y al paso que ya fue lento solo vuelve tras un minuto', () => {
  const j = abre(undefined, UHD); j.tramo(70, 3); assert.equal(j.ver().escala, .85); j.tramo(33.3, 19); assert.equal(j.ver().escala, .85); j.tramo(33.3, 2); assert.equal(j.ver().escala, 1);
  const k = abre(undefined, UHD); k.tramo(70, 6); assert.equal(k.ver().escala, .7); k.tramo(33.3, 19); assert.equal(k.ver().escala, .7);
  assert.match(html, /!portada&&\(DETALLE\.base\|\|DETALLE\.fallo\)\)medir\(n-last\)/, 'la carga no cuenta');
});
test('Medio automático pasa a Bajo si no puede; elegido a mano, no', () => {
  const a = abre(); a.tramo(40); assert.equal(a.ver().escala, .85); a.tramo(40); assert.equal(a.ver().graf, 'bajo');
  const b = abre(a.alm); assert.deepEqual([b.ver().graf, b.ver().elegido, b.ver().suaves], ['bajo', false, false], 'la próxima vez ya abre ligero');
  const m = abre(almacen({ 'nivel-graficos': 'medio' })); m.tramo(40, 9); assert.equal(m.ver().graf, 'medio');
});
test('Bajo va fijo a 30 imágenes por segundo en cualquier pantalla; Medio y Ultra, sin tope', () => {
  const linea = html.match(/const fps=GRAF\[graf\]\.fps;if\(fps&&(n-last<1000\/fps-4)\)\{requestAnimationFrame\(frame\);return\}/); assert.ok(linea);
  const salta = new Function('n', 'last', 'fps', 'return ' + linea[1]), { bajo, medio, ultra } = abre().GRAF; assert.deepEqual([bajo.fps, medio.fps, ultra.fps], [30, undefined, undefined]);
  for (const hz of [60, 75, 120, 144]) { let last = 0, c = 0; for (let i = 1; i <= hz * 10; i++) { const n = i * 1000 / hz; if (!salta(n, last, bajo.fps)) { last = n; c++; } } assert.ok(c >= 245 && c <= 375, hz + ' Hz: ' + c / 10); }
});
test('un tirón suelto o volver de otra ventana no baja nada', () => {
  const j = abre(); for (let i = 0; i < 900; i++) j.medir(i % 90 ? 17 : 900); for (let i = 0; i < 20; i++) j.medir(60000); assert.deepEqual([j.ver().graf, j.ver().escala], ['medio', 1]);
});
test('cambiar entre niveles rehace el mapa de sombras solo si cambia de tamaño', () => {
  const j = abre(undefined, UHD), m = j.dl.shadow.map = { dispose() { this.fuera = true; } }; j.eligeGrafico(); assert.ok(!m.fuera); j.eligeGrafico(); assert.ok(m.fuera); assert.equal(j.dl.shadow.map, null);
});
test('sin poder guardar datos, el juego sigue funcionando', () => {
  const no = () => { throw Error('no'); }, j = abre({ getItem: no, setItem: no, removeItem: no }); j.tramo(40, 4); j.eligeGrafico(); assert.ok(j.ver().graf);
});
test('el botón está en el menú y se llega con las flechas', () => {
  assert.match(html, /<button type="button" id="paGr">/); assert.match(html, /\['paGr','paFx','paMus'\]\)\.filter/); assert.match(html, /antialias:suaves/);
});
