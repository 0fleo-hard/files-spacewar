'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8');
const ini = html.indexOf('const teclaTardia='), fin = html.indexOf("addEventListener('keyup'", ini);

/* monta el código real del teclado con un reloj y una partida de mentira */
function teclado(desdeFin) {
  const r = { reinicios: 0, frenadas: 0 };
  let pulsa;
  assert.ok(ini > 0 && fin > ini, 'no se encuentra el código del teclado');
  new Function('addEventListener', 'keys', 's', 'reset', 'isBtn', 'performance', html.slice(ini, fin))(
    (t, f) => { pulsa = f; }, {}, { over: true, fin: 1000 }, () => r.reinicios++, () => false, { now: () => 1000 + desdeFin });
  r.pulsa = (code, repeat) => { pulsa({ code, repeat, preventDefault: () => r.frenadas++ }); return r; };
  return r;
}
for (const k of ['Space', 'Enter']) {
  test(k + ' mantenida no reinicia, por mucho que pase', () => {
    const r = teclado(5000).pulsa(k, true);
    assert.equal(r.reinicios, 0); assert.equal(r.frenadas, 1);
  });
  test(k + ' justo después de perder no reinicia', () => assert.equal(teclado(150).pulsa(k, false).reinicios, 0));
  test(k + ' pulsada de nuevo pasado un momento sí reinicia', () => assert.equal(teclado(900).pulsa(k, false).reinicios, 1));
}
