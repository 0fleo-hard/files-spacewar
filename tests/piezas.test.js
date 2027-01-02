'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '.', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const bloque = html.split('/* VESTIR:inicio */')[1].split('/* VESTIR:fin */')[0], IDS = ['casco', 'alas', 'canones', 'motores', 'escudo', 'cabina'];

/* un Three.js mínimo: lo justo para montar, fundir y quitar piezas */
class Grupo { constructor() { this.children = []; this.position = { x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); } }; this.scale = { v: 1, setScalar(v) { this.v = v; } }; }
  add(...o) { this.children.push(...o); } remove(o) { this.children = this.children.filter(x => x !== o); } clone() { const g = new Grupo(); g.children = this.children; return g; } }
class Geo { constructor() { this.attributes = {}; } setAttribute(n, a) { this.attributes[n] = a; } setIndex(i) { this.index = i; } computeBoundingSphere() {} dispose() { this.fuera = true; } }
class Atr { constructor(array, n) { this.array = array; this.count = array.length / n; } }
const THREE = { Group: Grupo, BufferGeometry: Geo, BufferAttribute: Atr, Mesh: class { constructor(g, m) { this.geometry = g; this.material = m; } } };
const geo = () => { const g = new Geo(); g.setAttribute('position', new Atr(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3)); g.setAttribute('normal', new Atr(new Float32Array(9), 3)); g.setAttribute('uv', new Atr(new Float32Array(6), 2)); g.setIndex(new Atr(new Uint16Array([0, 1, 2]), 1)); return g; };
function monta(o = {}) {
  const partes = [0, 1, 2, 3].map(v => Object.fromEntries(IDS.map(id => [id, (['alas', 'motores', 'canones'].includes(id) ? [1, -1] : [1]).map(() => { const g = new Grupo(); g.add({ geometry: geo(), material: id + v }); return g; })])));
  const color = () => ({ c: null, setHex(c) { this.c = c; } });
  const e = { s: { mej: Object.fromEntries(IDS.map(i => [i, 0])) }, TAL: { on: true, sel: 0 }, ship: new Grupo(), fotos: 0,
    DETALLE: { partes, todas: true, ancla: [[3, 0, -1], [2, -.4, .1], [2.3, 0, -1]], lomo: [[0, 0], [.1, 0], [.1, 0]], ...o },
    PIEZAS: IDS.map(id => ({ id, p: [0, 0, 0] })), flames: [new Grupo(), new Grupo()], glows: [{ position: {}, material: { color: color() } }], FLAMAS: [{ uniforms: { ca: { value: color() }, cb: { value: color() }, cc: { value: color() } } }], burb: { material: { uniforms: { c: { value: color() } } } } };
  const q = { set() { return q; }, applyMatrix4() { return q; } };
  Object.assign(e, new Function('THREE', 'DETALLE', 'TAL', 's', 'ship', 'PIEZAS', 'flames', 'glows', 'FLAMAS', 'burb', 'BURB_C', 'sueltaFoto', 'menosMov', 'cl', 'TQ', 'brasa', 'azar', bloque + 'return{vestir,cambiaPiezas,acabaCambio,capas,VISTE}')(
    THREE, e.DETALLE, e.TAL, e.s, e.ship, e.PIEZAS, e.flames, e.glows, e.FLAMAS, e.burb, [10, 11, 12, 13], () => e.fotos++, { matches: !!o.quieto }, (v, a, b) => Math.max(a, Math.min(b, v)), q, () => {}, () => 0));
  e.puestas = () => e.VISTE.malla.children.map(m => m.material).sort();
  return e;
}

test('cada mejora del taller cambia lo que se ve: reforzada, negra y roja', () => {
  const n = monta(); n.vestir(); assert.deepEqual(n.puestas(), IDS.map(i => i + 0).sort());
  for (const id of IDS) {
    const vistas = [n.puestas().join()];
    for (let i = 1; i <= 3; i++) { n.s.mej[id] = i; n.vestir(); vistas.push(n.puestas().join()); }
    assert.equal(new Set(vistas).size, 4, id);
  }
  assert.deepEqual(n.puestas(), IDS.map(i => i + 2).sort()); assert.equal(n.ship.children.length, 1);
});

test('con las seis partes en el segundo nivel no queda nada de la nave original', () => {
  const n = monta(); for (const i of IDS) n.s.mej[i] = 2; n.vestir(); assert.deepEqual(n.puestas(), IDS.map(i => i + 1).sort());
});

test('el cambio animado termina con una sola nave y sin piezas sueltas', () => {
  const n = monta(); n.vestir(); n.s.mej.alas = 2; n.vestir(true);
  assert.equal(n.TAL.cambio, true); assert.ok(n.ship.children.length > 1);
  for (let i = 0; i < 40; i++) n.cambiaPiezas(.05);
  assert.equal(n.TAL.cambio, false); assert.equal(n.ship.children.length, 1); assert.ok(n.puestas().includes('alas1') && !n.puestas().includes('alas0'));
  for (const g of n.DETALLE.partes[1].alas) assert.deepEqual([g.position.x, g.scale.v], [0, 1]);
});

test('comprar dos mejoras seguidas no deja la primera a medias', () => {
  const n = monta(); n.vestir(); n.s.mej.casco = 1; n.vestir(true); n.cambiaPiezas(.2); n.s.mej.motores = 3; n.vestir(true); n.acabaCambio();
  assert.ok(n.puestas().includes('casco3') && n.puestas().includes('motores2')); assert.equal(n.ship.children.length, 1);
});

test('con movimiento reducido la pieza cambia al momento', () => {
  const n = monta({ quieto: true }); n.vestir(); n.s.mej.escudo = 3; n.vestir(true); assert.ok(!n.VISTE.cambio && n.puestas().includes('escudo2'));
  assert.equal(n.burb.material.uniforms.c.value.c, 13);
});

test('el fuego sale de la tobera puesta y los cañones cuelgan del ala puesta', () => {
  const n = monta(); n.vestir(); const z = n.flames[0].position.z; n.s.mej.motores = 2; n.s.mej.alas = 2; n.vestir();
  assert.notEqual(n.flames[0].position.z, z); assert.equal(n.PIEZAS[2].p[0], -2);
  const x = n.VISTE.malla.children.find(m => m.material === 'canones0').geometry.attributes.position.array; assert.ok(Math.abs(x[0]) === 2 && Math.abs(x[1] + .4) < 1e-6);
});

test('mientras faltan las piezas mejoradas se ve la original, y cambia cuando llegan', () => {
  const n = monta({ todas: false }); for (const i of IDS) n.s.mej[i] = 3; n.vestir(); assert.ok(n.puestas().includes('casco0'));
  n.DETALLE.todas = true; n.vestir(); assert.deepEqual(n.puestas(), IDS.map(i => i + 2).sort());
  const sin = monta({ partes: [] }); sin.vestir(); assert.equal(sin.VISTE.malla, null);
});

test('una partida guardada con mejoras espera a sus piezas; una nueva no', () => {
  const l = html.split('\n').find(x => x.startsWith('const faltaNave=')), falta = (D, m) => new Function('DETALLE', 'm', l + 'return faltaNave(m)')(D, m);
  assert.equal(falta({ nave: {}, todas: false }), false); assert.equal(falta({ nave: {}, todas: false }, { casco: 0 }), false); assert.equal(falta({ nave: {}, todas: false }, { casco: 1 }), true);
  assert.equal(falta({ nave: {}, todas: true }, { casco: 1 }), false); assert.equal(falta({ fallo: true }, { casco: 1 }), false); assert.equal(falta({}), true);
});

test('hay un retrato por parte para la nave negra y la roja, y el reinicio se viste solo', () => {
  const r = JSON.parse(html.match(/^const RETRATOS_V=(.*);$/m)[1]); for (const v of [1, 2]) assert.deepEqual(Object.keys(r[v]).sort(), [...IDS].sort());
  assert.match(html, /if\(!document\.hidden\)vestir\(\);/); assert.match(html, /if\(a==='mej'\)vestir\(true\)/);
});
