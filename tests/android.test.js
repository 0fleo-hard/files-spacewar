'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const raiz = path.join(__dirname, '..'), en = (...p) => path.join(raiz, 'android', ...p);
const lee = (...p) => fs.readFileSync(en(...p), 'utf8');
const conf = () => JSON.parse(lee('capacitor.config.json'));

test('la aplicación solo lleva el juego', () => {
  assert.equal(conf().webDir, 'www');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'www-'));
  try {
    execFileSync(process.execPath, [en('preparar.js'), dir]);
    assert.deepEqual(fs.readdirSync(dir), ['index.html']);
    assert.ok(fs.readFileSync(path.join(dir, 'index.html')).equals(fs.readFileSync(path.join(raiz, 'index.html'))));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
test('el identificador es válido y el mismo en todas partes', () => {
  const id = conf().appId;
  assert.match(id, /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/, 'ninguna parte puede empezar por número');
  const g = lee('android', 'app', 'build.gradle');
  assert.ok(g.includes(`namespace = "${id}"`)); assert.ok(g.includes(`applicationId "${id}"`));
  assert.ok(lee('android', 'app', 'src', 'main', 'java', ...id.split('.'), 'MainActivity.java').includes(`package ${id};`));
});
test('cumple el mínimo de Google Play y toma la versión del paquete', () => {
  assert.ok(+lee('android', 'variables.gradle').match(/targetSdkVersion = (\d+)/)[1] >= 36);
  assert.match(lee('android', 'app', 'build.gradle'), /versionName paquete\.version/);
});
test('lleva tu icono en todas las densidades', () => {
  for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]])
    for (const [n, dp] of [['ic_launcher', 48], ['ic_launcher_round', 48], ['ic_launcher_foreground', 108], ['ic_launcher_background', 108]]) {
      const b = fs.readFileSync(en('android', 'app', 'src', 'main', 'res', 'mipmap-' + d, n + '.png'));
      assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [dp * k, dp * k], d + ' ' + n);
    }
});
