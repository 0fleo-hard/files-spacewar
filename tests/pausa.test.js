'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const bloque = html.split('/* PAUSA:inicio */')[1]?.split('/* PAUSA:fin */')[0];

function monta(s = { over: false }, enMenu = false) {
  const oye = {}, el = {}, espera = [], r = { s, reinicios: 0, limpias: 0, dibujos: 0, mudo: null, frenadas: 0 };
  const $ = i => el[i] ??= { id: i, style: {}, textContent: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, focus() { r.foco = i; }, blur() {}, addEventListener(t, f) { this[t] = f; } };
  const doc = { hidden: false, activeElement: $('nada'), addEventListener(t, f) { oye[t] = f; } };
  const api = new Function('$', 'document', 'addEventListener', 's', 'reset', 'clearInput', 'silencia', 'duerme', 'ajusta', 'SON', 'R', 'sc', 'cam', 'setTimeout', 'clearTimeout', 'guardaRecord', 'cronica', 'contada', 'isBtn', 'menosMov', 'XR', 'cl', 'innerWidth', 'innerHeight', 'atracar', 'zarpar', 'cierraTaller', 'pintaTaller', 'PIEZAS', 'TAL',
    bloque + ';return {pausar,paseo,ve:()=>pausado,enPortada:()=>portada,contada:()=>contada}')($, doc, (t, f) => { oye[t] = f; }, s, () => r.reinicios++, () => r.limpias++, v => { r.mudo = v; }, v => { r.dormido = v; }, k => { r.SON[k] = !r.SON[k]; },
    r.SON = { fx: true, mus: true }, { render() { r.dibujos++; } }, 0, 0, f => espera.push(f), () => { espera.length = 0; }, () => {}, () => 'canon', true, e => !!e.boton, { matches: false }, 9, (v, a, b) => Math.max(a, Math.min(b, v)), 1280, 720,
    (f, ya) => { espera.length = 0; r.sinAnimar = ya; f(); }, f => { r.despegues = (r.despegues || 0) + 1; espera.push(f); }, () => { r.cortes = (r.cortes || 0) + 1; }, () => {}, [1, 2], { on: false });
  r.tecla = (code, repeat = false) => oye.keydown({ code, repeat, preventDefault: () => r.frenadas++ });
  r.tiempo = () => { const f = espera.shift(); if (f) f(); return !!f; };
  r.listo = () => { while (r.tiempo()); };
  if (!enMenu) { el.paCont.click(); r.mudo = null; }
  return Object.assign(r, api, { oye, el, doc, $ });
}
test('existe el bloque PAUSA y el juego se detiene con él', () => {
  assert.ok(bloque); assert.match(html, /if\(!document\.hidden&&!pausado\)\{\n\s*upd\(dt\)/);
});
for (const k of ['KeyP', 'Escape']) test(k + ' pausa y, al continuar, el control vuelve cuando acaba el despegue', () => {
  const p = monta(); p.tecla(k); assert.equal(p.ve(), true); assert.equal(p.mudo, true); assert.equal(p.limpias, 1); assert.equal(p.foco, 'paCont');
  p.tecla(k); assert.equal(p.ve(), true, 'espera al despegue'); assert.doesNotMatch(html, /id="paN"/);
  p.listo(); assert.equal(p.ve(), false); assert.equal(p.mudo, false);
});
test('mantener la tecla pulsada no abre y cierra sin parar', () => {
  const p = monta(); p.tecla('KeyP'); p.tecla('KeyP', true); p.listo(); assert.equal(p.ve(), true);
});
test('seguir con espacio pulsado al pausar no cierra el menú', () => {
  const p = monta(); p.tecla('KeyP'); p.tecla('Space', true); assert.equal(p.frenadas, 1);
});
test('cambiar de ventana o de aplicación pausa, y también corta el despegue', () => {
  let p = monta(); p.oye.blur(); assert.equal(p.ve(), true);
  p = monta(); p.doc.hidden = true; p.oye.visibilitychange(); assert.equal(p.ve(), true);
  p.tecla('KeyP'); p.oye.blur(); p.listo(); assert.equal(p.ve(), true);
});
test('con la partida terminada no hay pausa, pero sí silencio fuera de la app', () => {
  const p = monta({ over: true }); p.tecla('KeyP'); assert.equal(p.ve(), false);
  p.doc.hidden = true; p.oye.visibilitychange(); assert.equal(p.ve(), false); assert.equal(p.mudo, true); assert.equal(p.dormido, true);
  p.doc.hidden = false; p.oye.visibilitychange(); assert.equal(p.mudo, false); assert.equal(p.dormido, false);
});
test('reiniciar desde el menú empieza otra partida al momento', () => {
  const p = monta(); p.pausar(); p.el.paRe.click(); assert.equal(p.reinicios, 1); assert.equal(p.ve(), false); assert.equal(p.mudo, false);
});
test('efectos y música se cambian desde el menú', () => {
  const p = monta(); p.pausar(); p.el.paFx.click(); assert.equal(p.SON.fx, false); assert.equal(p.el.paFx.textContent, 'Efectos: no'); assert.equal(p.el.paFx.attrs['aria-pressed'], false);
  p.el.paMus.click(); assert.equal(p.el.paMus.textContent, 'Música: no');
});
test('girar el móvil en pausa vuelve a dibujar la imagen', () => {
  const p = monta(); p.oye.resize(); assert.equal(p.dibujos, 0); p.pausar(); p.oye.resize(); assert.equal(p.dibujos, 1);
});

test('el juego se abre en el menú de inicio, con el marcador oculto', () => {
  const p = monta(undefined, true); assert.equal(p.enPortada(), true); assert.equal(p.el.pa.style.display, 'flex'); assert.equal(p.el.paCont.textContent, 'Despegar'); assert.equal(p.el.hud.style.visibility, 'hidden'); assert.equal(p.foco, 'paCont');
  assert.match(html, /id="paRe">Nuevo piloto</); assert.match(html, /id="paHi">Historia</);
});
test('Despegar empieza la partida al momento, sin cuenta atrás', () => {
  const s = { over: false, t: 40 }, p = monta(s, true); p.el.paCont.click();
  assert.equal(p.enPortada(), false); assert.equal(p.ve(), false); assert.equal(p.el.pa.style.display, 'none'); assert.equal(s.t, 0); assert.equal(p.el.hud.style.visibility, '');
});
test('en el menú de inicio, P, Escape o cambiar de ventana no pausan ni empiezan nada', () => {
  const p = monta(undefined, true); p.tecla('KeyP'); p.tecla('Escape'); p.oye.blur(); assert.equal(p.ve(), false); assert.equal(p.enPortada(), true);
});
test('en la pausa el mismo menú ofrece Continuar y Nuevo piloto desde cero', () => {
  const p = monta(); p.pausar(); assert.equal(p.el.paT.textContent, 'Pausa'); assert.equal(p.el.paCont.textContent, 'Continuar');
  p.el.paRe.click(); assert.equal(p.reinicios, 1); assert.equal(p.contada(), false, 'se vuelve a contar la introducción'); assert.equal(p.ve(), false);
});
test('Historia se abre, se lee con flechas y Escape vuelve al menú sin quitar la pausa', () => {
  const p = monta(); p.pausar(); p.el.paHi.click(); assert.equal(p.el.paH.style.display, 'flex'); assert.equal(p.el.paM.style.display, 'none'); assert.equal(p.el.paHt.innerHTML, 'canon');
  p.tecla('ArrowDown'); p.tecla('ArrowDown', true); assert.equal(p.el.paHt.scrollTop, 140); p.tecla('Escape'); assert.equal(p.el.paM.style.display, 'block'); assert.equal(p.ve(), true); assert.equal(p.foco, 'paHi');
});
test('las flechas recorren los botones del menú', () => {
  const p = monta(undefined, true); p.doc.activeElement = p.el.paCont; p.tecla('ArrowDown'); assert.equal(p.foco, 'paRe'); p.tecla('ArrowUp'); assert.equal(p.foco, 'paMus');
});
test('Enter fuera de un botón despega; mantenido no', () => {
  let p = monta(undefined, true); p.tecla('Enter', true); assert.equal(p.enPortada(), true); p.tecla('Enter'); assert.equal(p.enPortada(), false);
});
test('detrás del menú la nave se mueve, pero no hay enemigos ni puntos', () => {
  const s = { over: false, t: 0, x: 0, y: 0, score: 0, hp: 100 }, p = monta(s, true); for (let i = 0; i < 600; i++) p.paseo(1 / 60);
  assert.ok(s.x > 3 && s.x < 9, 'a la derecha del menú: ' + s.x); assert.equal(s.score, 0); assert.equal(s.hp, 100); assert.match(html, /if\(portada\)return paseo\(dt\);\n\s*s\.t\+=dt;s\.buff/);
});
test('pausar aterriza en el transbordador y abre el taller; cambiar de ventana lo abre sin animación', () => {
  const p = monta(); p.tecla('KeyP'); assert.equal(p.sinAnimar, false); assert.match(p.el.pa.className, /taller tB/); p.el.paCont.click(); assert.equal(p.despegues, 1); p.listo(); assert.equal(p.ve(), false);
  p.oye.blur(); assert.equal(p.sinAnimar, true); p.el.paRe.click(); assert.equal(p.cortes, 1);
});

test('pulsar P durante el despegue vuelve al taller', () => {
  const p = monta(); p.tecla('KeyP'); p.tecla('KeyP'); p.tecla('KeyP'); p.listo(); assert.equal(p.ve(), true);
});
