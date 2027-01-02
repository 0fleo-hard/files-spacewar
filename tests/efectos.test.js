'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const THREE = require('../three.min.js');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const trozo = n => html.split(`/* ${n}:inicio */`)[1].split(`/* ${n}:fin */`)[0];
const muelle = html.slice(html.indexOf('function muelle('), html.indexOf('/* ángulos objetivo en radianes'));
const mundo = () => { const s = { x: 0, y: 0, t: 0, foes: [] }; return { s, ...new Function('THREE', 'Q', 'cl', 's', 'menosMov', muelle + trozo('MODELOS') + trozo('PINZAS') + ';return {mkFoe,codo,articular,ARTIC}')(THREE, Math.PI / 2, (v, a, b) => Math.min(b, Math.max(a, v)), s, { matches: false }) }; };
const enemigo = (w, t, x = 0) => ({ t, x, y: 0, z: -20, ph: 0, mod: w.mkFoe(t) });
const huesos = f => f.mod.children.filter(o => o.userData.h);

test('cinemática inversa: la punta llega al objetivo y el codo se dobla hacia fuera', () => {
  const { codo } = mundo();
  for (const l of [-1, 1]) for (const [x, z] of [[.3, 2], [-.5, 1.5], [1, 1.2]]) {
    const [p, q] = codo(x, z, 1.3, 1.6, l), ex = Math.sin(p) * 1.3, ez = Math.cos(p) * 1.3;
    assert.ok(Math.hypot(ex + Math.sin(q) * 1.6 - x, ez + Math.cos(q) * 1.6 - z) < 1e-6); assert.ok((ex * z - ez * x) * l > 0);
  }
  for (const v of [...codo(0, 0, 1, 1, 1), ...codo(50, 50, 1, 1.4, -1)]) assert.ok(Number.isFinite(v), 'fuera de alcance');
});
test('las pinzas siguen a la nave y las piezas no se separan', () => {
  for (const t of ['tenaza', 'cangrejo']) {
    const w = mundo(), f = enemigo(w, t), h = huesos(f); assert.equal(h.length, 4, t);
    const corre = x => { w.s.x = x; for (let i = 0; i < 240; i++) { w.s.t += 1 / 60; w.articular(f, 1 / 60); } return h.map(o => o.rotation.y); };
    const a = corre(-10), b = corre(10); assert.ok(a.some((v, i) => Math.abs(v - b[i]) > .05), t);
    for (const d of ['a-1', 'a1']) {
      const bra = h.find(o => o.userData.h.n === d), an = h.find(o => o.userData.h.n === d.replace('a', 'b'));
      const codo = new THREE.Vector3(an.userData.h.x - bra.userData.h.x, 0, an.userData.h.z - bra.userData.h.z).applyEuler(bra.rotation).add(bra.position);
      assert.ok(codo.distanceTo(an.position) < 1e-6, t + ' ' + d);
    }
  }
});
test('movimiento secundario: la cola de la raya llega tarde y luego se calma', () => {
  const w = mundo(), f = enemigo(w, 'raya'), [cola] = huesos(f); assert.ok(cola);
  for (let i = 0; i < 20; i++) { f.x += .2; w.articular(f, 1 / 60); } const mov = Math.abs(cola.rotation.y);
  for (let i = 0; i < 240; i++) w.articular(f, 1 / 60); assert.ok(mov > .1 && Math.abs(cola.rotation.y) < mov);
});
test('cada nave mueve sus propias piezas', () => {
  const w = mundo(), f = enemigo(w, 'tenaza'), g = enemigo(w, 'tenaza'); w.s.x = 10; for (let i = 0; i < 60; i++) w.articular(f, 1 / 60);
  assert.ok(huesos(g).every(o => o.rotation.y === 0));
});
test('cuerpos rígidos: chocan, conservan el impulso y no ganan energía', () => {
  const { rebote } = new Function(trozo('CUERPOS') + ';return {rebote}')();
  const a = { x: 0, y: 0, z: 0, vx: 3, vy: 0, vz: 0, gx: 0, gy: 0 }, b = { x: .3, y: .1, z: 0, vx: -1, vy: 0, vz: 0, gx: 0, gy: 0 }, m = 1, n = 4;
  const p = m * a.vx + n * b.vx, e = m * 9 + n; assert.equal(rebote(a, b, .2, .25, 1 / m, 1 / n), true);
  assert.ok(Math.abs(m * a.vx + n * b.vx - p) < 1e-9 && Math.abs(m * a.vy + n * b.vy) < 1e-9);
  assert.ok(m * (a.vx ** 2 + a.vy ** 2) + n * (b.vx ** 2 + b.vy ** 2) <= e + 1e-9); assert.ok(a.vx < b.vx);
  assert.equal(rebote(a, b, .2, .25, 1, .25), false, 'ya se separan'); assert.ok(a.gx || a.gy);
  const c = { x: 0, y: 0, z: 0, vx: 1, vy: 0, vz: 0, gx: 0, gy: 0 }, muro = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }; rebote(c, muro, 1, 1, 1, 0); assert.ok(Number.isFinite(c.vx), 'mismo punto');
});
const ajuste = () => {
  const m = html.slice(html.indexOf('let medT=0'), html.indexOf('const camaraJuego='));
  return new Function('let extras=true,calidad="alta",escala=1,suaves=true,lentas=0,avisos=0;const POS={on:true},R={setPixelRatio(){}},densidad=()=>escala,vigilaBordes=()=>{avisos++},bajarCalidad=()=>{calidad="baja"};' + m + ';return {medir,ver:()=>[extras,calidad,escala,POS.on],avisos:()=>avisos}')();
};
const tramo = (r, ms) => { for (let t = 0; t < 3000; t += ms) r.medir(ms); };
test('si va lento baja por pasos: efectos, calidad, resolución y al final el destello', () => {
  const r = ajuste(); tramo(r, 16); assert.deepEqual(r.ver(), [true, 'alta', 1, true]);
  tramo(r, 40); assert.deepEqual(r.ver(), [false, 'alta', 1, true]); tramo(r, 40); assert.deepEqual(r.ver(), [false, 'baja', 1, true]);
  tramo(r, 40); assert.equal(r.ver()[2], .85); tramo(r, 40); assert.equal(r.ver()[2], .7); assert.equal(r.avisos(), 0);
  tramo(r, 40); assert.deepEqual(r.ver(), [false, 'baja', .7, true], 'el destello aguanta'); assert.equal(r.avisos(), 1);
  tramo(r, 60); assert.equal(r.ver()[3], false);
});
test('un equipo a 3 imágenes por segundo también baja la calidad, y un tirón suelto no', () => {
  const r = ajuste(); tramo(r, 330); assert.equal(r.ver()[0], false);
  const b = ajuste(); for (let i = 0; i < 900; i++) b.medir(i % 90 ? 17 : 900); assert.deepEqual(b.ver(), [true, 'alta', 1, true]);
  const p = ajuste(); for (let i = 0; i < 20; i++) p.medir(60000); assert.deepEqual(p.ver(), [true, 'alta', 1, true], 'volver de otra ventana no es lentitud');
});
test('bajar la calidad no obliga a la gráfica a preparar los materiales otra vez', () => {
  assert.equal(html.split('dl.castShadow=').length, 2, 'solo al crear la luz'); assert.doesNotMatch(html, /foco\.visible=/); assert.doesNotMatch(html, /sc\.environment=null/);
  const f = html.slice(html.indexOf('function apagaSombras('), html.indexOf('function crearEntorno('));
  const pasos = [], sombra = { autoUpdate: true }, R = { shadowMap: sombra, getClearColor: c => c, getClearAlpha: () => 1, setRenderTarget: m => pasos.push(m ? 'mapa' : 'pantalla'), setClearColor: c => pasos.push(c), clear: () => pasos.push('limpia') };
  const luz = { shadow: { map: null } }, apaga = new Function('dl', 'R', 'THREE', f + ';return apagaSombras')(luz, R, { Color: class {} });
  apaga(); assert.equal(sombra.autoUpdate, true, 'espera a que exista el mapa');
  luz.shadow.map = {}; apaga(); apaga(); assert.equal(sombra.autoUpdate, false); assert.deepEqual(pasos.slice(0, 4), ['mapa', 0xffffff, 'limpia', 'pantalla']); assert.equal(pasos.length, 5, 'una sola vez');
});
test('el fondo tiene un único efecto, con color de cine y rayos', () => {
  assert.equal(html.split('bgP.material.onBeforeCompile=').length, 2); assert.doesNotMatch(html, /templa\(/);
  const f = html.slice(html.indexOf('bgP.material.onBeforeCompile='), html.indexOf('const bajada=')); assert.doesNotMatch(f, /cine\(/, 'el color no se recalcula en cada cuadro'); assert.match(html, /map=revelar\(tex/); assert.match(f, /uNav/); assert.match(html, /menosMov\.matches\)\?0:/);
});
