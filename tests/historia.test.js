'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const bloque = html.split('/* HISTORIA:inicio */')[1]?.split('/* HISTORIA:fin */')[0];
const juego = (o = {}) => ({ t: 0, lv: 1, level: 0, landing: null, over: false, ...o });
const monta = () => new Function(bloque + ';return {RAZAS,FRASE,relato,final}')();
/* todas las frases que salen desde el momento actual, avanzando el reloj del juego */
const lee = (m, s) => { const v = []; for (let i = 0; i < 400; i++) { const r = m.relato(s); if (r && v.at(-1) !== r.titulo + ' | ' + r.texto) v.push(r.titulo + ' | ' + r.texto); s.t += .05; } return v; };

test('cuatro razas con nombre y jefe, una por nivel', () => {
  const { RAZAS } = monta(), n = html.match(/const BOSS=(\[\[.*?\]\]);/)[1].match(/'\w+'/g).length;
  assert.equal(RAZAS.length, n); assert.equal(new Set(RAZAS.map(r => r.nombre)).size, n);
  for (const r of RAZAS) for (const k of ['nombre', 'lema', 'jefe', 'cargo']) assert.ok(r[k], k);
});
test('la primera partida empieza con la introducción y la primera raza; al reintentar, solo la raza', () => {
  const m = monta(), a = lee(m, juego()); assert.equal(a.length, 3);
  assert.match(a[0], /Año 3126 \| La humanidad ya no explora: conquista\./); assert.ok(a[2].startsWith(m.RAZAS[0].nombre));
  const b = lee(m, juego()); assert.equal(b.length, 1); assert.ok(b[0].startsWith(m.RAZAS[0].nombre));
});
test('al caer cada jefe se dice qué raza ha sido exterminada, cuántas quedan y cuál viene', () => {
  const m = monta(), s = juego(); lee(m, s);
  for (const lv of [2, 3, 4]) {
    s.lv = lv; s.level = 0; const f = lee(m, s); assert.equal(f.length, 2);
    assert.ok(f[0].startsWith(m.RAZAS[lv - 2].nombre + ', exterminados')); assert.match(f[0], lv === 4 ? /Queda 1 raza\b/ : new RegExp('Quedan ' + (5 - lv) + ' razas'));
    assert.ok(f[1].startsWith(m.RAZAS[lv - 1].nombre));
  }
  s.landing = 0; assert.match(lee(m, s)[0], /, exterminados \| Este universo es nuestro\./);
});
test('el jefe se presenta por su nombre y las oleadas no interrumpen', () => {
  const m = monta(), s = juego(); lee(m, s); s.level = 5; assert.deepEqual(lee(m, s), []);
  s.level = 10; const f = lee(m, s); assert.equal(f.length, 1); assert.ok(f[0].startsWith(m.RAZAS[0].jefe)); assert.match(html, /'Jefe: '\+RAZAS\[s\.lv-1\]\.jefe/);
});
test('los textos aparecen y se van con suavidad, y se detienen con la pausa', () => {
  const m = monta(), s = juego(); assert.ok(m.relato(s).luz < .1); s.t = m.FRASE / 2; assert.equal(m.relato(s).luz, 1);
  assert.deepEqual(m.relato(s), m.relato(s)); s.t = m.FRASE - .02; assert.ok(m.relato(s).luz < .1); s.over = true; assert.equal(m.relato(s), null);
});
test('los finales cuentan la conquista o la resistencia', () => {
  const m = monta(), g = m.final(true, 4), p = m.final(false, 2);
  assert.match(g, /Universo conquistado/); assert.match(g, /Siguiente universo…/); assert.match(p, /Nave destruida/); assert.match(p, /Han resistido… por ahora/); assert.ok(p.includes(m.RAZAS[1].nombre));
});
test('el texto va abajo, sin caja y sin tapar los toques', () => {
  const css = html.match(/^#hist\{.*$/m)[0]; assert.match(css, /bottom:/); assert.doesNotMatch(css, /background|pointer-events:auto|top:/); assert.match(html, /<div id="hist" aria-live="polite"><\/div>/);
});
test('el final de victoria queda abierto a otras razas', () => {
  const g = monta().final(true, 4), p = monta().final(false, 4);
  assert.match(g, /¿Qué habrá más\sallá de la materia… más\sallá del espacio-tiempo\?/); assert.match(g, /¿Definitivamente seremos nosotros\?/); assert.match(g, /¡EN MARCHA!/); assert.doesNotMatch(p, /EN MARCHA/);
});
test('se puede añadir una raza sin tocar los textos ni el final de la partida', () => {
  const m = new Function(bloque + ";RAZAS.push({nombre:'Los Nuevos',lema:'x',jefe:'y',cargo:'z'});return {RAZAS,FRASE,relato,final}")();
  assert.match(lee(m, juego())[1], /Cinco razas lo defienden/); assert.match(m.final(true, 5), /Cinco razas menos/);
  assert.match(html, /if\(s\.lv>=BOSS\.length\)\{s\.landing=0;return\}/);
});
test('la Historia del menú cuenta el canon y nombra a cada raza y a su jefe', () => {
  const { RAZAS, c } = new Function(bloque + ';return {RAZAS,c:cronica()}')(); assert.match(c, /año 3126/); assert.match(c, /cuatro razas que lo llaman hogar/);
  for (const r of RAZAS) { assert.ok(c.includes('<h3>' + r.nombre + '</h3>')); assert.ok(c.includes(r.jefe.replace(/^El /, '')), r.jefe); } assert.doesNotMatch(c, /undefined/);
});
