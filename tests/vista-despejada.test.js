const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8');

test('no queda una esfera de sol que la niebla vuelva negra', () => {
  assert.doesNotMatch(html, /\bsunCore\b|\bsunAura\b/);
  assert.match(html, /sunLight\.position\.set\(-29,-4\.8,-91\)/);
});

test('los disparos del jugador no sueltan humo delante de la nave', () => {
  const m = html.match(/DMG_emit\(s\.x[^;}]*?s\.y,-1\.8,\.3(,true)?\)/);
  assert.ok(m && m[1], 'el disparo debe pedir el fogonazo sin humo');
});

test('no queda el planeta decorativo que se ve como un círculo oscuro bajo la nave', () => {
  assert.doesNotMatch(html, /\bplanetMat\b|\bconst atmosphere\b/);
});
