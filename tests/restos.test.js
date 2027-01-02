const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync((process.env.JUEGO || '.') + '/index.html', 'utf8').replace(/\r\n/g, '\n');
const m = html.slice(html.indexOf('/* RESTOS:inicio */'), html.indexOf('/* RESTOS:fin */'));

test('hay restos pequeños y grandes, y comparten materiales', () => {
  assert.ok(m.length > 1000); for (const n of ['satélite', 'panel solar', 'turbina', 'antena', 'fuselaje', 'esquirlas', 'nave gigantesca', 'estación espacial', 'cápsula', 'tanque', 'contenedor', 'viga suelta', 'chapa arrancada']) assert.ok(m.includes(n), n);
  assert.equal(m.match(/new THREE\.MeshStandardMaterial/g).length, 1);
});
test('los restos son decorado: nunca dañan ni frenan la nave', () => { assert.doesNotMatch(m, /s\.hp|s\.foes|kill\(/); });
test('se esconden con el taller abierto y las naves de fondo los rodean', () => {
  assert.match(html, /function escondeBatalla\(si\)\{RESTOS\.g\.visible=!si;/); assert.match(html, /else RESTOS\.esquiva\(p\);/); assert.match(html, /RESTOS\.tic\(dt\);/);
});
test('en los equipos lentos flotan menos, y las luces laten despacio', () => {
  assert.match(m, /o\.m\.visible=o\.extra\?!baja&&o\.extra<=MAS\.restos:!baja\|\|o\.grande\|\|i%2===0/); const w = +m.match(/sin\(t\*([\d.]+)\+dato\.w\),5/)[1]; assert.ok(w / (2 * Math.PI) < 1, 'menos de un pulso por segundo');
});
test('flotan ocho a la vez aunque haya doce modelos, y todos salen', () => {
  const turno = JSON.parse(m.match(/TURNO=(\[[\d,]+\])/)[1]); assert.equal(new Set(turno).size, 12); assert.match(m, /TURNO\.slice\(0,8\)/); assert.match(m, /viste\(o\);coloca\(o\)/);
});
