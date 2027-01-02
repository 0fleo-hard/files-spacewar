'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const bordes = html.split('/* BORDES:inicio */')[1].split('/* BORDES:fin */')[0], graficos = html.split('/* GRAFICOS:inicio */')[1].split('/* GRAFICOS:fin */')[0];
const medidor = html.slice(html.indexOf('let medT=0'), html.indexOf("ponGrafico(graf);$('paGr')"));
const UHD = 'ANGLE (Intel, Intel(R) UHD Graphics 600 Direct3D11 vs_5_0 ps_5_0, D3D11)', RTX = 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)';
const almacen = (d = {}) => ({ d, getItem: k => k in d ? d[k] : null, setItem(k, v) { d[k] = String(v); }, removeItem(k) { delete d[k]; } });

/* abre el juego con una tarjeta y unos datos guardados */
function abre(alm = almacen(), gpu = RTX, dpr = 1) {
  const doc = { createElement: () => ({ getContext: () => gpu ? { getExtension: () => ({ loseContext() {} }), getParameter: () => gpu } : null }) };
  const boton = { textContent: '', title: '' }, sombra = { autoUpdate: false }, mapa = { dispose() { this.fuera = true; } };
  const dl = { shadow: { map: mapa, mapSize: { x: 1024, set(x) { this.x = x; } } } }, POS = { on: false }, PIELES = [{ value: { image: {}, anisotropy: 4 } }];
  const R = { shadowMap: sombra, capabilities: { getMaxAnisotropy: () => 16 }, setPixelRatio(v) { this.pr = v; } };
  const j = new Function('localStorage', 'document', 'dl', 'POS', 'PIELES', 'R', '$', 'devicePixelRatio', 'let extras=true;' + bordes + graficos + medidor + ';ponGrafico(graf);return{medir,eligeGrafico,ver:()=>({graf,elegido,suaves,calidad,extras,escala})}')(alm, doc, dl, POS, PIELES, R, () => boton, dpr);
  return Object.assign(j, { boton, sombra, dl, POS, PIELES, R, alm, tramo(ms, n = 1) { while (n--) for (let t = 0; t < 3000; t += ms) j.medir(ms); } });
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
test('Ultra lo lleva todo activo y nunca baja, aunque vaya lento', () => {
  const j = abre(almacen({ graficos: 'ultra' }), UHD), ve = () => [j.ver().suaves, j.ver().calidad, j.ver().extras, j.POS.on, j.sombra.autoUpdate, j.dl.shadow.mapSize.x, j.PIELES[0].value.anisotropy, j.R.pr];
  const todo = [true, 'alta', true, true, true, 2048, 16, 1.5]; assert.deepEqual(ve(), todo); j.tramo(200, 20); assert.deepEqual(ve(), todo);
  assert.equal(abre(almacen({ graficos: 'ultra' }), RTX, 3).R.pr, 2, 'sin pasarse en pantallas muy densas');
});
test('Bajo conserva sombras y destellos, y quita los bordes de la gráfica', () => {
  const j = abre(undefined, UHD), v = j.ver(); assert.deepEqual([v.suaves, v.calidad, v.extras, v.escala, j.POS.on], [false, 'baja', true, 1, true]);
  assert.match(html, /posQ\.material=suaves\?mSuma:mBordes/); assert.match(html, /if\(!extras\)apagaSombras\(\);/); assert.match(html, /uLuz\.value=1;/);
});
test('si Bajo va lento baja primero la nitidez, luego las sombras y al final el destello', () => {
  const j = abre(undefined, UHD), e = []; for (let i = 0; i < 3; i++) { j.tramo(40); e.push(j.ver().escala); } assert.deepEqual(e, [.9, .8, .7]); assert.equal(j.ver().extras, true);
  j.tramo(40); assert.equal(j.ver().extras, false); j.tramo(40); assert.equal(j.POS.on, true); j.tramo(60); assert.equal(j.POS.on, false);
});
test('con fluidez recupera nitidez, pero no vuelve al paso que ya fue lento', () => {
  const j = abre(undefined, UHD); j.tramo(40, 2); assert.equal(j.ver().escala, .8); j.tramo(17, 30); assert.equal(j.ver().escala, .8);
});
test('Medio automático pasa a Bajo si no puede; elegido a mano, no', () => {
  const a = abre(); a.tramo(40); assert.equal(a.ver().escala, .85); a.tramo(40); assert.equal(a.ver().graf, 'bajo');
  const b = abre(a.alm); assert.deepEqual([b.ver().graf, b.ver().elegido, b.ver().suaves], ['bajo', false, false], 'la próxima vez ya abre ligero');
  const m = abre(almacen({ graficos: 'medio' })); m.tramo(40, 9); assert.equal(m.ver().graf, 'medio');
});
test('un tirón suelto o volver de otra ventana no baja nada', () => {
  const j = abre(); for (let i = 0; i < 900; i++) j.medir(i % 90 ? 17 : 900); for (let i = 0; i < 20; i++) j.medir(60000); assert.deepEqual([j.ver().graf, j.ver().escala], ['medio', 1]);
});
test('cambiar entre niveles rehace el mapa de sombras solo si cambia de tamaño', () => {
  const j = abre(), m = j.dl.shadow.map; assert.ok(!m.fuera); j.eligeGrafico(); assert.ok(m.fuera); assert.equal(j.dl.shadow.map, null);
});
test('sin poder guardar datos, el juego sigue funcionando', () => {
  const no = () => { throw Error('no'); }, j = abre({ getItem: no, setItem: no, removeItem: no }); j.tramo(40, 4); j.eligeGrafico(); assert.ok(j.ver().graf);
});
test('el botón está en el menú y se llega con las flechas', () => {
  assert.match(html, /<button type="button" id="paGr">/); assert.match(html, /\['paGr','paFx','paMus'\]\)\.filter/); assert.match(html, /antialias:suaves/);
});
