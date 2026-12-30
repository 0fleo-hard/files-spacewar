'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const bloque = html.split('/* PAUSA:inicio */')[1]?.split('/* PAUSA:fin */')[0];

function monta(s = { over: false }) {
  const oye = {}, el = {}, espera = [], r = { s, reinicios: 0, limpias: 0, dibujos: 0, mudo: null, frenadas: 0 };
  const $ = i => el[i] ??= { id: i, style: {}, textContent: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, focus() { r.foco = i; }, blur() {}, addEventListener(t, f) { this[t] = f; } };
  const doc = { hidden: false, activeElement: $('nada'), addEventListener(t, f) { oye[t] = f; } };
  const api = new Function('$', 'document', 'addEventListener', 's', 'reset', 'clearInput', 'silencia', 'duerme', 'ajusta', 'SON', 'R', 'sc', 'cam', 'setTimeout', 'clearTimeout', 'guardaRecord',
    bloque + ';return {pausar,continuar,ve:()=>pausado}')($, doc, (t, f) => { oye[t] = f; }, s, () => r.reinicios++, () => r.limpias++, v => { r.mudo = v; }, v => { r.dormido = v; }, k => { r.SON[k] = !r.SON[k]; },
    r.SON = { fx: true, mus: true }, { render() { r.dibujos++; } }, 0, 0, f => espera.push(f), () => { espera.length = 0; }, () => {});
  r.tecla = (code, repeat = false) => oye.keydown({ code, repeat, preventDefault: () => r.frenadas++ });
  r.tiempo = () => { const f = espera.shift(); if (f) f(); return !!f; };
  r.listo = () => { while (r.tiempo()); };
  return Object.assign(r, api, { oye, el, doc, $ });
}
test('existe el bloque PAUSA y el juego se detiene con él', () => {
  assert.ok(bloque); assert.match(html, /if\(!document\.hidden&&!pausado\)\{\n\s*upd\(dt\)/);
});
for (const k of ['KeyP', 'Escape']) test(k + ' pausa y continúa con cuenta atrás', () => {
  const p = monta(); p.tecla(k); assert.equal(p.ve(), true); assert.equal(p.mudo, true); assert.equal(p.limpias, 1); assert.equal(p.foco, 'paCont');
  p.tecla(k); assert.equal(p.ve(), true, 'espera a la cuenta atrás'); assert.equal(p.el.paN.textContent, 3);
  p.listo(); assert.equal(p.ve(), false); assert.equal(p.mudo, false);
});
test('mantener la tecla pulsada no abre y cierra sin parar', () => {
  const p = monta(); p.tecla('KeyP'); p.tecla('KeyP', true); p.listo(); assert.equal(p.ve(), true);
});
test('seguir con espacio pulsado al pausar no cierra el menú', () => {
  const p = monta(); p.tecla('KeyP'); p.tecla('Space', true); assert.equal(p.frenadas, 1);
});
test('cambiar de ventana o de aplicación pausa, y también corta la cuenta atrás', () => {
  let p = monta(); p.oye.blur(); assert.equal(p.ve(), true);
  p = monta(); p.doc.hidden = true; p.oye.visibilitychange(); assert.equal(p.ve(), true);
  p.continuar(); p.tiempo(); p.oye.blur(); p.listo(); assert.equal(p.ve(), true);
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
