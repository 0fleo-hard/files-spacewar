'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const reglas = html.split('/* REGLAS:inicio */')[1].split('/* REGLAS:fin */')[0];
function monta(azar = Math.random) {
  const s = { chat: 0, mat: { al: 0, ur: 0 }, inv: [], amp: false }, M = Object.create(Math); M.random = azar;
  for (const k of ['floor', 'min', 'max', 'ceil']) M[k] = Math[k];
  return Object.assign(new Function('s', 'Math', reglas + ';return{recogeRoca,examina,extrae,procesa,tandas,amplia,tira,llevo,huecos,conVeta,cambiaMineral,CAJAS,AMPLIAR,PROCESO}')(s, M), { s });
}
test('hay 13 ranuras y la última está bloqueada', () => {
  const t = monta(); assert.equal(t.CAJAS, 13); assert.equal(t.huecos(), 12);
  for (let i = 0; i < 12; i++) assert.equal(t.recogeRoca(), true); assert.equal(t.recogeRoca(), false); assert.equal(t.s.inv.length, 12);
});
test('ampliar cobra los materiales una sola vez y añade 13 ranuras', () => {
  const t = monta(); assert.equal(t.amplia(), false); t.s.chat = t.AMPLIAR.ch + 1; t.s.mat = { al: t.AMPLIAR.al, ur: t.AMPLIAR.ur * 2 };
  assert.equal(t.amplia(), true); assert.equal(t.huecos(), 26); assert.deepEqual([t.s.chat, t.s.mat.al, t.s.mat.ur], [1, 0, t.AMPLIAR.ur]); assert.equal(t.amplia(), false);
});
test('de la roca al uranio: examinar, extraer y procesar, en ese orden', () => {
  const t = monta(() => .5); t.recogeRoca(); const r = t.s.inv[0];
  assert.equal(t.extrae(r), false, 'sin examinar no se extrae'); assert.equal(t.procesa(), 0);
  assert.equal(t.examina(r), true); assert.equal(t.examina(r), false, 'una roca se examina una vez'); const { ura, pec } = r.hay; assert.ok(ura && pec);
  assert.equal(t.extrae(r), true); assert.equal(t.extrae(r), false, 'no se extrae dos veces'); assert.deepEqual([t.llevo('roca'), t.llevo('ura'), t.llevo('pec')], [0, ura, pec]);
  const n = t.tandas(); assert.equal(t.procesa(), n * t.PROCESO.da); assert.equal(t.s.mat.ur, n * t.PROCESO.da); assert.equal(t.llevo('ura'), ura - n * t.PROCESO.ura); assert.equal(t.llevo('pec'), pec - n * t.PROCESO.pec);
});
test('las cantidades son al azar, buenas, y algunas rocas son estériles', () => {
  const t = monta(); let si = 0; const ve = new Set();
  for (let i = 0; i < 4000; i++) { const r = { t: 'roca', hay: null }; t.examina(r); if (t.conVeta(r)) { si++; ve.add(r.hay.ura); for (const k of ['ura', 'pec']) assert.ok(r.hay[k] >= 12 && r.hay[k] <= 40); } else { assert.deepEqual(r.hay, { ura: 0, pec: 0 }); assert.equal(t.extrae(r), false); } }
  assert.ok(si > 2800 && si < 3200, si); assert.equal(ve.size, 29);
  assert.ok(Math.floor(12 / t.PROCESO.ura) * t.PROCESO.da > 3, 'hasta la roca más pobre da más uranio que uno suelto');
});
test('los minerales se apilan, gastarlos libera la ranura y extraer nunca desborda', () => {
  const t = monta(() => .5); for (let i = 0; i < 12; i++) t.recogeRoca(); t.s.inv.forEach(r => t.examina(r));
  assert.equal(t.extrae(t.s.inv[0]), false, 'dos minerales no caben en el hueco de una roca'); assert.equal(t.s.inv.length, 12);
  t.tira(t.s.inv[0]); assert.equal(t.extrae(t.s.inv[0]), true); assert.equal(t.s.inv.length, 12); assert.equal(t.extrae(t.s.inv[0]), true); assert.equal(t.s.inv.length, 11);
  t.cambiaMineral('ura', -t.llevo('ura')); assert.equal(t.s.inv.some(o => o.t === 'ura'), false);
});
test('cada partida empieza con el inventario vacío y cada mineral tiene ficha e icono', () => {
  assert.match(html, /inv:\[\],amp:false,rocaT:/); for (const n of ['Uraninita', 'Pechblenda', 'Roca de asteroide']) assert.ok(html.includes("n:'" + n + "'")); assert.match(html, /\[\.\.\.Object\.keys\(RECURSOS\),'roca'\]\.map\(mkRecurso\)/);
});
test('cada material tiene su recuadro de ayuda, breve, y solo con ratón', () => {
  const b = html.split('/* FICHA:inicio */')[1].split('/* FICHA:fin */')[0], q = new Function(b.match(/const QUE_ES=\{[\s\S]*?\};/)[0] + 'return QUE_ES')();
  assert.deepEqual(Object.keys(q).sort(), ['al', 'ch', 'pec', 'roca', 'ur', 'ura']); for (const k in q) assert.ok(q[k].length > 30 && q[k].length < 100, k);
  assert.match(b, /pointerType==='mouse'/); assert.ok(html.match(/data-mt="/g).length >= 9); assert.match(html, /#mtip\{[^}]*pointer-events:none/);
});
