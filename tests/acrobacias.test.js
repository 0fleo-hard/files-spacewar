'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const bloque = html.split('/* ACROBACIAS:inicio */')[1]?.split('/* ACROBACIAS:fin */')[0];
const rnd = (a, b) => a + Math.random() * (b - a);
const V = () => new Function('rnd', bloque + ';return {punto,cruz,rotar,MANIOBRAS,maniobra,avanzaManiobra,vuela,papeles,fuera,nuevoRumbo}')(rnd);
const nave = o => ({ x: 0, y: 0, z: -40, n: { x: 1, y: 0, z: 0 }, u: { x: 0, y: 0, z: 1 }, v: { x: 12, y: 0, z: 0 }, speed: 12, turnRate: 3, agarre: 9, espera: 0, cambio: 0, fases: null, hecho: 0, dead: false, rumbo: { x: 20, y: 0, z: -40 }, ...o });
const combate = o => ({ t: 0, vida: 99, z: -40, x0: 0, y0: 0, W: 45, H: 25, ...o });
const entero = p => { for (const k of ['x', 'y', 'z']) assert.ok(Number.isFinite(p[k]) && Number.isFinite(p.n[k]) && Number.isFinite(p.u[k])); };
const { punto } = bloque ? V() : {};

test('existe el bloque ACROBACIAS', () => assert.ok(bloque));
for (const [fps, dt] of [[60, 1 / 60], [20, 1 / 20]]) test('vueltas completas de 360° y rumbo invertido, a ' + fps + ' imágenes por segundo', () => {
  const m = V(), gira = (cual, eje) => { // suma lo girado de verdad y devuelve cómo acaba
    const p = nave(); m.maniobra(p, cual); let total = 0, plano = 0;
    while (p.fases) { const n = { ...p.n }, u = { ...p.u }; m.avanzaManiobra(p, dt); const ref = eje === 'alabeo' ? [u, p.u] : [n, p.n]; total += Math.acos(Math.min(1, punto(...ref))); entero(p); assert.ok(Math.abs(punto(p.n, p.u)) < 1e-6); plano = Math.max(plano, Math.abs(p.n.z)); }
    return { p, total, plano };
  };
  const vuelta = 2 * Math.PI, casi = (a, b) => assert.ok(Math.abs(a - b) < .25, a + ' / ' + b);
  casi(gira('tonel', 'alabeo').total, vuelta); casi(gira('tonelDoble', 'alabeo').total, 2 * vuelta); casi(gira('rizo').total, vuelta); casi(gira('trompo').total, vuelta);
  for (const c of ['tonel', 'rizo', 'trompo']) assert.ok(gira(c).p.n.x > .999, c + ' acaba con el mismo rumbo');
  for (const c of ['inversion', 'volteo']) assert.ok(gira(c).p.n.x < -.999, c + ' acaba mirando al lado contrario');
});
test('los rizos salen en todos los planos', () => {
  const m = V(), planos = new Set();
  for (let i = 0; i < 200; i++) { const p = nave(); m.maniobra(p, 'rizo'); while (p.fases.length > 1) m.avanzaManiobra(p, .01); planos.add(Math.floor((Math.atan2(p.u.y, p.u.z) + Math.PI) / (Math.PI / 4)) % 8); }
  assert.equal(planos.size, 8);
});
test('tras un volteo, la nave resbala y luego acelera en el rumbo nuevo', () => {
  const m = V(), p = nave(), f = combate({ quieto: true }), otro = nave({ x: -40, z: -40 }); m.maniobra(p, 'volteo');
  for (let i = 0; i < 16; i++) m.vuela(f, p, otro, 1 / 60); assert.ok(p.n.x < 0 && p.v.x > 6, 'mira atrás pero aún resbala');
  for (let i = 0; i < 60; i++) m.vuela(f, p, otro, 1 / 60); assert.ok(p.v.x < -8, 'ya persigue');
});
test('la persecución sigue: la presa maniobra, el cazador la alcanza y nadie se pierde', () => {
  const m = V(); let cerca = 0, total = 0, papeles = 0, lejos = 0; const vistas = new Set();
  for (let r = 0; r < 60; r++) { // muestra grande: con pocas persecuciones el azar la hacía fallar
    const c = nave({ x: -12 }), h = nave({ huye: true }), f = combate({ ships: [c, h] });
    for (let i = 0; i < 1200; i++) { const era = h.huye; m.vuela(f, c, h, 1 / 60); m.vuela(f, h, c, 1 / 60); m.papeles(f); if (h.huye !== era) papeles++; for (const p of f.ships) { entero(p); if (p.fases) vistas.add(p.cual); assert.ok(p.z <= -19 && p.z > -75, 'profundidad ' + p.z); if (m.fuera(f, p)) lejos++; } total++; if (Math.hypot(c.x - h.x, c.y - h.y, c.z - h.z) < 20) cerca++; assert.notEqual(c.huye || false, h.huye); }
  }
  assert.ok(lejos / total < .02, 'fuera de la pantalla ' + lejos / total);
  assert.ok(cerca / total > .7, 'cerca ' + cerca / total); assert.ok(papeles > 3); assert.equal(vistas.size, 7);
});
test('quien se queda solo, y quien agota su tiempo, se marcha', () => {
  const m = V(); for (const [o, f] of [[nave({ dead: true }), combate()], [nave({ x: 9 }), combate({ t: 100, quieto: true })]]) for (const n of [{ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }]) {
    const p = nave({ n, u: { x: 0, y: 1, z: 0 } }); let i = 0; while (!(p.salida && m.fuera(f, p)) && i++ < 1500) m.vuela(f, p, o, 1 / 60); assert.ok(i < 1500);
  }
});
test('con «reducir movimiento» no hay acrobacias', () => {
  const m = V(), c = nave({ x: -8 }), h = nave({ huye: true }), f = combate({ quieto: true, ships: [c, h] });
  for (let i = 0; i < 900; i++) { m.vuela(f, c, h, 1 / 60); m.vuela(f, h, c, 1 / 60); assert.equal(c.fases || h.fases, null); }
  assert.match(html, /quieto: menosMov\.matches/);
});
test('los disparos de fondo se dibujan todos juntos', () => {
  const s = html.slice(html.indexOf('function shoot(f, from, to) {'), html.indexOf('function damageTrail('));
  assert.doesNotMatch(s, /new THREE\.Mesh\(/); assert.match(html, /loteMallas\(96, geo\.bolt,/);
});
test('las parejas que salen de detrás de la nave la rodean, bajan hacia el planeta y siguen luchando', () => {
  const m = V(), entra = new Function('rnd', bloque + ';return entraPorDetras')(rnd); let alPlaneta = 0;
  for (let r = 0; r < 60; r++) {
    const j = { x: rnd(-9, 9), y: rnd(-5, 5) }, f = combate({ vida: 1e9 }), c = nave(), h = nave({ huye: true, rumbo: { x: 0, y: 0, z: -40 } }); f.ships = [c, h];
    entra(f, j, 18); assert.ok(c.z > 18 && h.z > 18, 'empiezan detrás de la cámara'); assert.ok(c.z > h.z, 'el cazador va detrás'); assert.ok(h.n.z < -.8 && h.n.y < 0, 'hacia delante y hacia abajo');
    let t = 0; for (; (c.entra || h.entra) && t < 600; t++) {
      const z = f.ships.map(p => p.z); m.vuela(f, c, h, 1 / 60); m.vuela(f, h, c, 1 / 60);
      f.ships.forEach((p, i) => { entero(p); if (z[i] > 0 && p.z <= 0) assert.ok(Math.abs(p.x - j.x) > 2.8, 'atraviesa la nave del jugador: ' + (p.x - j.x)); });
    }
    assert.ok(t < 300, 'llegan en menos de 5 s'); assert.ok(h.z < -18 && c.z < -18);
    for (let i = 0; i < 300; i++) { m.vuela(f, c, h, 1 / 60); m.vuela(f, h, c, 1 / 60); entero(c); assert.ok(c.z <= -19); }
    f.t = 2e9; let k = 0; while (!(h.salida && m.fuera(f, h)) && k++ < 1500) m.vuela(f, h, c, 1 / 60); assert.ok(k < 1500); if (h.z < f.z - 40) alPlaneta++;
  }
  assert.ok(alPlaneta > 50, 'se van hacia el planeta ' + alPlaneta + ' de 60');
});
test('maniobran a menudo: cerca de la mitad del tiempo', () => {
  const m = V(); let en = 0, n = 0; for (let r = 0; r < 10; r++) { const c = nave({ x: -12 }), h = nave({ huye: true }), f = combate({ ships: [c, h] }); for (let i = 0; i < 1200; i++) { m.vuela(f, c, h, 1 / 60); m.vuela(f, h, c, 1 / 60); m.papeles(f); for (const p of f.ships) { n++; if (p.fases) en++; } } }
  assert.ok(en / n > .42 && en / n < .75, 'maniobrando ' + en / n);
});
test('los giros sobre el eje van más despacio: cada vuelta tarda alrededor de un segundo', () => {
  const m = V(); for (const [c, min] of [['tonel', 1], ['tonelDoble', 1.9], ['trompo', .9]]) { const d = m.MANIOBRAS[c]().reduce((a, h) => a + h.t, 0); assert.ok(d >= min && d < min * 1.3, c + ' ' + d); }
});
test('hiperimpulso: rápido, suave, dentro de la escena y sin atravesar al jugador', () => {
  const H = new Function('rnd', bloque + ';return {vuela,hiperimpulso,fuera,empuje}')(rnd); let lejos = 0;
  for (let r = 0; r < 200; r++) {
    const junto = r % 2, l = r % 4 < 2 ? 1 : -1, f = combate({ picado: true, lado: l }), n = junto ? { x: 0, y: -.2, z: -.98 } : { x: 1, y: 0, z: 0 };
    const p = nave({ x: junto ? l * 5 : rnd(-20, 20), y: junto ? 0 : rnd(-10, 10), z: junto ? 8 : -40, n, u: { x: 0, y: 1, z: 0 }, entra: junto ? { x: l * 8, y: -10, z: -40 } : null }), o = nave({ x: 0, z: -30 });
    assert.equal(H.hiperimpulso(f, p), true); assert.equal(H.hiperimpulso(f, p), false, 'no se encadenan');
    let max = 0, antes = 0, salto = 0; const a = { ...p };
    while (p.hiper > 0) { H.vuela(f, p, o, 1 / 60); entero(p); const v = Math.hypot(p.v.x, p.v.y, p.v.z); if (antes) salto = Math.max(salto, Math.abs(v - antes)); antes = v; max = Math.max(max, v); if (junto) assert.ok(p.x * l >= 4.9); }
    assert.ok(max > 55 && salto < 12, max + ' ' + salto); assert.ok(Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z) > 12); if (H.fuera(f, p)) lejos++; assert.equal(H.empuje(p), 0);
  }
  assert.ok(lejos < 6, 'fuera ' + lejos);
});
test('el hiperimpulso solo se dispara tras un impacto crítico, y solo en las parejas que vienen de detrás', () => {
  assert.equal(html.match(/\bhiperimpulso\(/g).length, 2); // la función y su única llamada
  assert.match(html, /critico = o\.f\.picado && /); assert.match(html, /else if \(critico && hiperimpulso\(o\.f, p\)\)/);
});

test('ninguna nave atraviesa el transbordador: lo rodea sin moverse a lo largo', () => {
  const { rodea, hondura } = new Function('rnd', bloque + ';return{rodea,hondura}')((a, b) => a + Math.random() * (b - a));
  for (let i = 0; i < 5000; i++) {
    const r = m => (Math.random() * 2 - 1) * m, p = { x: i ? r(12) : 0, y: i ? -2.25 + r(6) : -2.25, z: -.7 + r(15) }, a = { ...p }; rodea(p);
    assert.ok(hondura(p) >= 1 - 1e-9); assert.equal(p.z, a.z); if (hondura(a) >= 1) assert.deepEqual(p, a);
    assert.ok(Math.abs(p.x) > 7.9 || Math.abs(p.y + 2.25) > 3.8 || Math.abs(p.z + .7) > 10.3, 'toca la plataforma');
  }
});
