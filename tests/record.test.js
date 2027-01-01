'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const bloque = html.split('/* RECORD:inicio */')[1]?.split('/* RECORD:fin */')[0];
const linea = n => html.match(new RegExp('^function ' + n + '\\(.*$', 'm'))[0];
const almacen = (d = {}) => ({ d, getItem: k => k in d ? d[k] : null, setItem(k, v) { d[k] = String(v); } });

/* el código real del récord, de las bajas y del final de partida */
function monta(alm = almacen(), hp = 100) {
  const ov = { style: {} }, r = { ov, alm };
  const api = new Function('localStorage', 'ov', 'suena', 'performance', '$', 'addEventListener', 'let s=null;const cierraPartida=()=>{};' + bloque + ';' + html.split('/* HISTORIA:inicio */')[1].split('/* HISTORIA:fin */')[0] + ';' + html.split('/* REGLAS:inicio */')[1].split('/* REGLAS:fin */')[0] + ';' + linea('kill') + ';' + linea('end') +
    ';return {kill,end,guardaRecord,rotuloRecord,miles,nueva(hp){guardaRecord();s={score:0,kills:0,shots:1,lv:1,hp,chat:0,av:{},mej:{cabina:0}};empiezaRecord()},s:()=>s}')(
    alm, ov, () => {}, { now: () => 0 }, () => ({ focus() {} }), (t, f) => { r[t] = f; });
  Object.assign(r, api); r.nueva(hp); r.baja = t => { r.kill({ t }); return r; };
  return r;
}
const RIVALES = { avispa: 10, raya: 20, tenaza: 30, martillo: 50, vortice: 500, cangrejo: 1000, catedral: 1500, corona: 2000 };

test('existe el bloque RECORD', () => assert.ok(bloque));
for (const [t, p] of Object.entries(RIVALES)) test(t + ' da ' + p + ' puntos y una baja', () => {
  const r = monta().baja(t); assert.equal(r.s().score, p); assert.equal(r.s().kills, 1);
});
test('todas las bajas dicen qué enemigo era', () => {
  assert.equal(html.match(/\bkill\(\)/g), null); assert.equal(html.match(/<=0\)kill\([fg]\)/g).length, 7);
});
test('las mejoras por bajas no cambian', () => {
  const r = monta(); for (let i = 0; i < 5; i++) r.baja('avispa'); assert.equal(r.s().shots, 2);
});
test('aterrizar suma según la vida; perder no', () => {
  let r = monta(almacen(), 85.4); r.end(true); assert.equal(r.s().score, 854); assert.match(r.ov.innerHTML, /Nave intacta: \+854/);
  r = monta(almacen(), 0); r.end(false); assert.equal(r.s().score, 0); assert.doesNotMatch(r.ov.innerHTML, /cord|Aterrizaje/);
});
test('primera partida: sin récord hasta terminar, y sin decir que es nuevo', () => {
  const r = monta().baja('raya'); assert.equal(r.rotuloRecord(), ''); r.end(false);
  assert.match(r.ov.innerHTML, /Récord: 20</); assert.doesNotMatch(r.ov.innerHTML, /Nuevo/);
});
test('superar el récord se anuncia y se guarda; igualarlo no', () => {
  const alm = almacen({ record: '1250' }), r = monta(alm); assert.equal(r.rotuloRecord(), 'Récord 1.250');
  r.baja('cangrejo').baja('raya').baja('raya'); for (let i = 0; i < 7; i++) r.baja('tenaza');
  assert.equal(r.s().score, 1250); assert.equal(r.rotuloRecord(), 'Récord 1.250');
  r.baja('avispa'); assert.equal(r.rotuloRecord(), '¡Nuevo récord!'); r.end(false);
  assert.match(r.ov.innerHTML, /¡Nuevo récord!/); assert.match(r.ov.innerHTML, /Récord anterior: 1\.250/); assert.equal(alm.d.record, '1260');
});
test('no superarlo lo deja como estaba', () => {
  const alm = almacen({ record: '1250' }), r = monta(alm).baja('raya'); r.end(false);
  assert.match(r.ov.innerHTML, /Récord: 1\.250/); assert.equal(alm.d.record, '1250');
});
test('cuenta al reiniciar, al pausar y al cerrar el juego', () => {
  const r = monta().baja('vortice'); r.nueva(100); assert.equal(r.alm.d.record, '500'); assert.equal(r.rotuloRecord(), 'Récord 500');
  r.baja('cangrejo'); r.pagehide(); assert.equal(r.alm.d.record, '1000');
  assert.match(html, /function pausar\(ya\)\{\n  if\(s\.over\|\|portada\)return;\n  guardaRecord\(\);/);
});
test('datos rotos o sin permiso para guardar: el juego sigue', () => {
  for (const x of ['hola', '-5', 'NaN', '', 'Infinity']) assert.equal(monta(almacen({ record: x })).rotuloRecord(), '');
  const roto = { getItem() { throw Error(); }, setItem() { throw Error(); } }, r = monta(roto).baja('raya'); r.end(false); assert.match(r.ov.innerHTML, /Récord: 20</);
});
test('los miles llevan punto', () => { const { miles } = monta(); assert.deepEqual([0, 999, 1000, 1234567].map(miles), ['0', '999', '1.000', '1.234.567']); });
