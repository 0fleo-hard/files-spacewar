'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8');
const trozo = (a, b) => {
  const i = html.indexOf(a), f = html.indexOf(b, i);
  assert.ok(i > 0 && f > i, 'no se encuentra ' + a);
  return html.slice(i, f);
};

/* monta el código real de los toques en una pantalla de 200x100 */
function pantalla(over, desdeFin) {
  const oye = {}, r = { reinicios: 0 };
  const m = new Function('addEventListener', 'document', 'ov', 's', 'reset', 'isBtn', 'performance', 'innerWidth', 'innerHeight',
    'let ptr=null;const clearInput=()=>{ptr=null};' + trozo('const teclaTardia=', '\n') + '\n' + trozo('const pp=', 'function kill()') + ';return ()=>ptr')(
    (t, f) => { oye[t] = f; }, { addEventListener() {} }, { addEventListener: (t, f) => { oye.boton = f; } },
    { over, fin: 1000 }, () => r.reinicios++, e => !!e.boton, { now: () => 1000 + desdeFin }, 200, 100);
  r.dedo = (t, id, x = 100, y = 50, boton) => { oye['pointer' + t]({ pointerId: id, clientX: x, clientY: y, boton }); return r; };
  r.boton = () => { oye.boton({ target: { id: 'restartBtn' } }); return r; };
  r.x = () => m() && m().x;
  return r;
}

test('la nave sigue al dedo y se suelta al levantarlo', () => {
  const p = pantalla(false).dedo('down', 1, 150).dedo('move', 1, 200);
  assert.equal(p.x(), 1);
  assert.equal(p.dedo('up', 1).x(), null);
});
test('un segundo dedo ni mueve la nave ni quita el control', () => {
  const p = pantalla(false).dedo('down', 1, 150).dedo('down', 2, 0).dedo('move', 2, 10);
  assert.equal(p.x(), .5);
  assert.equal(p.dedo('up', 2).x(), .5);
  assert.equal(p.dedo('cancel', 2).x(), .5);
  assert.equal(p.dedo('move', 1, 200).x(), 1);
});
test('tras soltar el primer dedo se puede seguir con otro', () => {
  assert.equal(pantalla(false).dedo('down', 1).dedo('up', 1).dedo('down', 2, 200).x(), 1);
});
test('un toque justo después de perder no reinicia, tampoco en el botón', () => {
  assert.equal(pantalla(true, 150).dedo('down', 1).reinicios, 0);
  assert.equal(pantalla(true, 150).boton().reinicios, 0);
});
test('pasado un momento, un toque o el botón reinician una sola vez', () => {
  assert.equal(pantalla(true, 900).dedo('down', 1).reinicios, 1);
  assert.equal(pantalla(true, 900).dedo('down', 1, 100, 50, true).boton().reinicios, 1);
});
test('en vertical la vista se abre; en horizontal no cambia', () => {
  const fov = new Function(trozo('const fovDe=', '\n') + '\nreturn fovDe')();
  for (const a of [1, 4 / 3, 16 / 9, 20 / 9]) assert.equal(fov(a), 60);
  const libre = a => 10.4 * a * Math.tan(fov(a) * Math.PI / 360) / Math.tan(Math.PI / 6) - 2;
  assert.ok(libre(360 / 800) > 6.9, 'la nave apenas se mueve: ' + libre(360 / 800));
  assert.ok(fov(.3) <= 98);
});
test('la cámara alcanza el borde del fondo con la vista más abierta', () => {
  const lejos = +html.match(/new THREE\.PerspectiveCamera\(60,1,\.1,(\d+)\)/)[1];
  /* fondo a 208 de la cámara, que mira hasta 0,075 rad hacia abajo; media vista de 49 grados */
  const incl = .075, y = 208 * Math.tan(49 * Math.PI / 180 + incl);
  assert.ok(lejos > 208 * Math.cos(incl) + y * Math.sin(incl), 'se corta a ' + lejos);
});
