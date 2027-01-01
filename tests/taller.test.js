'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const reglas = html.split('/* REGLAS:inicio */')[1].split('/* REGLAS:fin */')[0];
const PARTES = ['casco', 'alas', 'canones', 'motores', 'escudo', 'cabina'];
function monta(o = {}) {
  const s = { hp: 100, shield: 0, chat: 0, av: {}, hab: {}, usos: {}, rec: {}, act: null, over: false, landing: null, ...o, mat: { al: 0, ur: 0, ...o.mat }, mej: { ...Object.fromEntries(PARTES.map(p => [p, 0])), ...o.mej } };
  return Object.assign(new Function('s', reglas + ';return{danoChoque,blindaje,velocidad,cadencia,duracion,golpesEscudo,averia,hayQueReparar,repara,mejora,REPARAR,MEJORAR,HABS,optimiza,costeHab,cargaHab,listaHab,usaHab,avanzaHab,colocaHoyos,HOYO}')(s), { s });
}
const cerca = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' no es ' + b);

test('sin averías ni mejoras, la nave es la de siempre', () => {
  const t = monta(); cerca(t.danoChoque(), 20); cerca(t.blindaje(5), 5); cerca(t.velocidad(), 17); cerca(t.cadencia(), .2); cerca(t.duracion(8), 8); assert.equal(t.golpesEscudo(), 1);
});
test('cada avería empeora su parte', () => {
  const t = monta({ av: { alas: true, motores: true, canones: true, cabina: true } });
  cerca(t.danoChoque(), 30); cerca(t.velocidad(), 17 * .85); cerca(1 / t.cadencia(), 4); cerca(t.duracion(8), 4);
});
test('tres niveles mejoran cada parte', () => {
  const t = monta({ mej: Object.fromEntries(PARTES.map(p => [p, 3])) });
  cerca(t.danoChoque(), 8 * .7); cerca(t.blindaje(5), 3.5); cerca(t.velocidad(), 17 * 1.24); cerca(1 / t.cadencia(), 6.5); cerca(t.duracion(8), 14); assert.equal(t.golpesEscudo(), 4);
});
test('reparar cobra, arregla y no cobra si no hace falta o no alcanza', () => {
  const t = monta({ chat: 70, hp: 90, av: { alas: true } });
  assert.equal(t.repara('casco'), true); assert.deepEqual([t.s.hp, t.s.chat], [100, 50]); assert.equal(t.repara('casco'), false);
  assert.equal(t.repara('alas'), true); assert.deepEqual([t.s.av.alas, t.s.chat], [false, 35]); assert.equal(t.repara('motores'), false);
  assert.equal(t.repara('escudo'), true); assert.deepEqual([t.s.shield, t.s.chat], [1, 15]); t.s.shield = 0; assert.equal(t.repara('escudo'), false); assert.equal(t.s.chat, 15);
});
test('mejorar cuesta 50, 100 y 150 más aluminio y uranio, y se para en el nivel 3', () => {
  const t = monta({ chat: 310, mat: { al: 20, ur: 5 } }); for (const q of [260, 160, 10]) { assert.equal(t.mejora('alas'), true); assert.equal(t.s.chat, q); }
  assert.deepEqual(t.s.mat, { al: 0, ur: 0 }); t.s.chat = 999; assert.equal(t.mejora('alas'), false); assert.deepEqual([t.s.mej.alas, t.s.chat], [3, 999]);
});
test('chocar avería partes distintas, hasta cuatro', () => {
  const t = monta(), q = new Set(); for (let i = 0; i < 4; i++) q.add(t.averia()); assert.equal(q.size, 4); assert.equal(t.averia(), null);
});
test('el escudo gasta un golpe cada vez y el enemigo que choca con él se destruye', () => {
  assert.equal(html.match(/s\.shield--/g).length, 2); assert.match(html, /s\.shield--;if\(!f\.boss\)f\.hp=0/); assert.doesNotMatch(html, /s\.shield=(false|true)/);
});
test('una partida nueva empieza sin chatarra, averías ni mejoras', () => {
  assert.match(html, /shield:0,chat:0,av:\{\},mej:\{casco:0,alas:0,canones:0,motores:0,escudo:0,cabina:0\}/);
});

test('sin aluminio o uranio no se mejora ni se optimiza, y no se cobra nada', () => {
  const t = monta({ chat: 500, mat: { al: 9, ur: 50 }, mej: { alas: 1 } }); assert.equal(t.mejora('alas'), false); assert.equal(t.optimiza(t.HABS[0]), false); assert.deepEqual([t.s.chat, t.s.mat], [500, { al: 9, ur: 50 }]);
});
const RICO = { chat: 9999, mat: { al: 999, ur: 999 } };
test('cada lanzamiento cobra y, sin recursos, no sale ni cobra', () => {
  const t = monta({ chat: 200, mat: { al: 15, ur: 2 } }), [z, x, c] = t.HABS; assert.deepEqual(t.HABS.map(h => h.code), ['KeyZ', 'KeyX', 'KeyC']);
  assert.equal(t.usaHab(c), false); assert.deepEqual([t.s.chat, t.s.mat, t.s.act], [200, { al: 15, ur: 2 }, null]); assert.ok(Math.abs(t.cargaHab(t.costeHab(c)) - 2 / 3) < 1e-9);
  assert.equal(t.listaHab(z), true); assert.equal(t.usaHab(z), true); assert.deepEqual([t.s.chat, t.s.mat], [100, { al: 0, ur: 2 }]); Object.assign(t.s, structuredClone(RICO)); assert.equal(t.usaHab(x), false, 'una a la vez');
});
test('repetir encarece un 25 %, optimizar abarata un 25 % y el nivel nuevo devuelve el precio', () => {
  const t = monta(structuredClone(RICO)), z = t.HABS[0]; assert.deepEqual(t.costeHab(z), { ch: 100, al: 15 }); t.usaHab(z); assert.deepEqual(t.costeHab(z), { ch: 125, al: 19 });
  t.s.usos = {}; assert.equal(t.optimiza(z), true); assert.equal(t.optimiza(z), false); assert.deepEqual(t.costeHab(z), { ch: 75, al: 12 }); assert.match(html, /s\.lv\+\+;s\.usos=\{\}/);
});
test('un poder nuevo con un recurso nuevo funciona sin tocar las reglas', () => {
  const t = monta({ chat: 50, mat: { plasma: 7 } }), h = { id: 'nueva', k: 'V', coste: { plasma: 6 } }; assert.equal(t.usaHab(h), true); assert.equal(t.s.mat.plasma, 1); t.s.act = null; assert.equal(t.usaHab(h), false);
});
test('Z lanza tres descargas separadas 2 segundos y luego se recarga', () => {
  const t = monta(structuredClone(RICO)), cuando = []; t.usaHab(t.HABS[0]);
  for (let i = 1; i <= 600; i++) for (let n = t.avanzaHab(.01); n > 0; n--) cuando.push(i / 100);
  assert.equal(cuando.length, 3); cerca(cuando[0], .01); assert.ok(Math.abs(cuando[1] - 2) < .02 && Math.abs(cuando[2] - 4) < .02, cuando.join());
  assert.equal(t.s.act, null); assert.equal(t.usaHab(t.HABS[0]), false); for (let i = 0; i < 300; i++) t.avanzaHab(.1); assert.equal(t.usaHab(t.HABS[0]), true);
});
test('X dura 4,5 segundos y su radio es el doble que el del rayo azul', () => {
  const t = monta(structuredClone(RICO)); t.usaHab(t.HABS[1]); let d = 0; while (t.s.act && d < 9) { t.avanzaHab(.01); d += .01; } assert.ok(Math.abs(d - 4.5) < .03);
  const bw = new Function(html.match(/^const bw=.*$/m)[0] + 'return bw')(), radio = new Function('bw', html.match(/^const radioOscuro=.*$/m)[0] + 'return radioOscuro')(bw);
  let azul = 0, negro = 0; for (let e = 0; e < 4.5; e += .005) { azul = Math.max(azul, bw(e) / 2); negro = Math.max(negro, radio(e)); } assert.ok(Math.abs(negro / azul - 2) < .02, negro / azul + ' veces');
});

test('los efectos de habilidades y explosiones se preparan al cargar, no en su primer uso', () => {
  assert.match(html, /v=\[RELAM\.m,OSCURA\.g,HOYOS\.g,PORTAL,HIPER,DESTELLO,frM,laM,brP,burb\]/); assert.match(html, /ensaya\(\);await cede\(\);ensayaHab\(\);/); assert.match(html, /if\(m!==onda\)dsp\(m\)/); assert.match(html, /m\.isInstancedMesh&&!m\.visible&&!v\.includes\(m\)/, 'los disparos también');
});

test('C abre hasta 6 agujeros separados, cerca de los enemigos, y dura 4,5 segundos', () => {
  const t = monta(structuredClone(RICO)), foes = Array.from({ length: 12 }, (_, i) => ({ hp: 9, r: 1.5, vz: 20, x: -11 + (i % 4) * 7, y: (i % 3) * 3, z: -20 - i * 6 }));
  const h = t.colocaHoyos(foes); assert.equal(h.length, 6);
  for (const o of h) { assert.ok(foes.some(f => Math.hypot(f.x - o.x, f.y - o.y, f.z - o.z) < t.HOYO.radio), 'alcanza a un enemigo'); assert.ok(h.every(p => p === o || Math.hypot(p.x - o.x, p.y - o.y, p.z - o.z) > t.HOYO.radio)); }
  assert.equal(t.colocaHoyos([]).length, 3, 'sin enemigos se abren delante');
  t.usaHab(t.HABS[2]); let d = 0; while (t.s.act && d < 9) { t.avanzaHab(.01); d += .01; } assert.ok(Math.abs(d - 4.5) < .03); assert.equal(t.s.rec.agujeros, 12); assert.deepEqual(t.HABS.map(h => h.espera), [8, 4, 12]);
  assert.ok(t.HOYO.dano * 4.5 < 1, 'daño leve: un enemigo entero sobrevive a un agujero');
});

test('cada recurso tiene su icono y su ranura, del tamaño de las de habilidades', () => {
  const r = html.match(/const RECURSOS=\{.*\};/)[0]; assert.equal(r.match(/ic:'</g).length, r.match(/da:/g).length);
  const t = s => html.match(new RegExp(s + '\\{position:relative;box-sizing:border-box;(width:\\d+px;height:\\d+px)'))[1]; assert.equal(t('#rcs div'), t('#hab button')); assert.match(html, /Object\.entries\(RECURSOS\)\.map\(\(\[k,r\]\)=>'<div id="r_/);
});

test('las instrucciones solo están en el menú de inicio', () => {
  assert.doesNotMatch(html, /#hp\b|id="hp"/); assert.match(html, /#pa:not\(\.inicio\) #paI\{display:none\}/); assert.match(html, /id="paMus">[^<]*<\/button><\/div><\/div>\s*<div id="paI">/);
  assert.equal(html.includes('<kbd>Espacio</kbd> disparar'), !html.includes('const fire=true;'), 'dice cómo se dispara en esta versión');
});

test('en el móvil los recursos se ven en la pausa, con iconos, y no en la partida', () => {
  assert.match(html, /@media \(pointer:coarse\)\{#rcs\{display:none\}/); assert.match(html, /\$\('paCh'\)\.innerHTML=Object\.entries\(RECURSOS\)/); assert.doesNotMatch(html, /'Chatarra '\+miles/);
});

test('los costes del taller van con iconos y marcan lo que falta', () => {
  const s = { chat: 120, mat: { al: 5 } }, c = new Function('tengo', 'RECURSOS', html.match(/^const cuesta=.*$/m)[0] + 'return cuesta')(k => k === 'ch' ? s.chat : s.mat[k], { ch: { ic: 'A' }, al: { ic: 'B' } })({ ch: 100, al: 10 });
  assert.equal((c.match(/<svg/g)).length, 2); assert.match(c, /class="ch"/); assert.match(c, /class="al falta"/); assert.doesNotMatch(c, /·/);
});
