'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const bloque = html.split('/* SONIDO:inicio */')[1]?.split('/* SONIDO:fin */')[0];

/* audio de mentira: cuenta las fuentes que arrancan */
function audio() {
  const r = { fuentes: 0, estado: 'running', C: null };
  const par = () => ({ value: 1, setValueAtTime(v) { assert.ok(Number.isFinite(v)); }, exponentialRampToValueAtTime(v) { assert.ok(v > 0); }, setTargetAtTime(v) { this.value = v; } });
  const nodo = () => ({ gain: par(), frequency: par(), Q: par(), connect() {}, disconnect() {}, start(t) { assert.ok(t >= 0); r.fuentes++; }, stop() {} });
  r.Clase = function () {
    r.C = this; this.currentTime = 0; this.sampleRate = 100; this.state = 'running'; this.destination = {};
    this.createBuffer = (c, n) => ({ getChannelData: () => new Float32Array(n) });
    for (const k of ['Gain', 'Oscillator', 'BiquadFilter', 'BufferSource', 'DynamicsCompressor']) this['create' + k] = nodo;
    this.resume = () => { this.state = 'running'; return Promise.resolve(); }; this.suspend = () => { this.state = 'suspended'; return Promise.resolve(); };
  };
  return r;
}
const almacen = (d = {}) => ({ d, getItem: k => k in d ? d[k] : null, setItem(k, v) { d[k] = String(v); } });
const partida = o => ({ over: false, beam: 0, hp: 100, level: 0, lv: 1, ...o });
function monta(a, alm = almacen(), s = partida()) {
  return new Function('window', 'localStorage', 's', bloque + ';return {suena,sonidoTic,ajusta,silencia,duerme,abreSonido,SON,FX,volumen:()=>AU.v.gain.value}')({ AudioContext: a && a.Clase }, alm, s);
}

test('existe el bloque SONIDO', () => assert.ok(bloque));
test('antes del primer toque no suena nada ni falla', () => {
  const a = audio(), v = monta(a); v.suena('disparo'); v.sonidoTic(); assert.equal(a.C, null);
});
test('el audio se abre al cargar, no con la primera tecla: abrirlo congela el juego un momento', () => {
  const i = html.indexOf("addEventListener(t,abreSonido);abreSonido();"); assert.ok(i > 0); assert.ok(i < html.indexOf("requestAnimationFrame(frame)"));
});
test('mientras el navegador no deje sonar, no se acumula nada', () => {
  const a = audio(), v = monta(a); v.abreSonido(); a.C.state = 'suspended'; v.suena('golpe'); v.sonidoTic(); assert.equal(a.fuentes, 0);
  v.abreSonido(); v.suena('golpe'); assert.ok(a.fuentes > 0);
});
test('sin audio en el equipo, el juego sigue', () => {
  const v = monta(null); v.abreSonido(); v.suena('disparo'); v.sonidoTic(); v.silencia(true); v.silencia(false);
});
test('todos los sonidos que pide el juego existen y suenan', () => {
  const a = audio(), v = monta(a); v.abreSonido();
  const usados = new Set([...html.matchAll(/suena\(([^)]*)\)/g)].flatMap(m => [...m[1].matchAll(/'(\w+)'/g)].map(x => x[1])));
  assert.ok(usados.size >= 12, [...usados].join());
  for (const k of usados) { const n = a.fuentes; a.C.currentTime += 5; v.suena(k); assert.ok(a.fuentes > n, k); }
});
test('un mismo sonido repetido en el mismo instante no se amontona', () => {
  const a = audio(), v = monta(a); v.abreSonido(); a.C.currentTime = 5;
  v.suena('golpe'); const n = a.fuentes; for (let i = 0; i < 50; i++) v.suena('golpe'); assert.equal(a.fuentes, n);
});
test('quitar efectos o música funciona y se recuerda', () => {
  const a = audio(), alm = almacen(), v = monta(a, alm); v.abreSonido(); a.C.currentTime = 5;
  v.ajusta('fx'); v.ajusta('mus'); const n = a.fuentes; v.suena('golpe'); v.sonidoTic(); assert.equal(a.fuentes, n);
  const w = monta(a, alm); assert.deepEqual([w.SON.fx, w.SON.mus], [false, false]);
  const roto = { getItem() { throw Error(); }, setItem() { throw Error(); } }, x = monta(a, roto); assert.equal(x.SON.fx, true); x.ajusta('fx');
});
test('la música suena en partida y calla al terminar', () => {
  const a = audio(), s = partida(), v = monta(a, almacen(), s); v.abreSonido(); v.sonidoTic(); assert.ok(a.fuentes > 10);
  s.over = true; v.sonidoTic(); const n = a.fuentes; a.C.currentTime = 60; v.sonidoTic(); assert.equal(a.fuentes, n);
  s.over = false; v.sonidoTic(); assert.ok(a.fuentes > n);
});
test('rayo, casco bajo y oleada avisan una sola vez', () => {
  const a = audio(), alm = almacen(), s = partida(), v = monta(a, alm, s); v.ajusta('mus'); v.abreSonido(); v.sonidoTic();
  for (const [k, x] of [['beam', 4.5], ['hp', 30], ['level', 1]]) {
    a.C.currentTime += 5; s[k] = x; let n = a.fuentes; v.sonidoTic(); assert.ok(a.fuentes > n, k);
    n = a.fuentes; a.C.currentTime += 5; v.sonidoTic(); assert.equal(a.fuentes, n, k + ' repetido');
  }
});
test('en pausa calla al instante, sin apagar el audio, y vuelve al seguir', () => {
  const a = audio(), v = monta(a); v.abreSonido(); a.C.currentTime = 5; v.silencia(true); assert.equal(v.volumen(), 0); assert.equal(a.C.state, 'running');
  const n = a.fuentes; v.abreSonido(); v.suena('golpe'); v.sonidoTic(); assert.equal(a.fuentes, n); assert.equal(v.volumen(), 0);
  v.silencia(false); assert.equal(v.volumen(), .7); v.sonidoTic(); assert.ok(a.fuentes > n);
});
test('si el primer toque llega en pausa, el audio nace callado', () => {
  const a = audio(), v = monta(a); v.silencia(true); v.abreSonido(); assert.equal(v.volumen(), 0);
});
test('fuera de la aplicación el audio se apaga, aunque se encienda con retraso', () => {
  const a = audio(), v = monta(a); v.abreSonido(); v.duerme(true); assert.equal(a.C.state, 'suspended');
  a.C.state = 'running'; a.C.onstatechange(); assert.equal(a.C.state, 'suspended');
  v.abreSonido(); assert.equal(a.C.state, 'suspended'); v.duerme(false); assert.equal(a.C.state, 'running');
});
