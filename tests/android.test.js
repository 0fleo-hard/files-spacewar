'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const raiz = path.join(__dirname, '..'), en = (...p) => path.join(raiz, 'android', ...p);
const lee = (...p) => fs.readFileSync(en(...p), 'utf8');
const conf = () => JSON.parse(lee('capacitor.config.json'));

test('la aplicación solo lleva el juego y sus licencias', () => {
  assert.equal(conf().webDir, 'www');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'www-'));
  try {
    execFileSync(process.execPath, [en('preparar.js'), dir]);
    assert.deepEqual(fs.readdirSync(dir).sort(), ['LICENCIAS.md', 'LICENSE', 'index.html']);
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
test('la clave de firma llega de fuera y nunca está en el repositorio', () => {
  const g = lee('android', 'app', 'build.gradle');
  assert.match(g, /storeFile file\(System\.getenv\("ANDROID_CLAVE_ARCHIVO"\)\)/);
  assert.match(g, /System\.getenv\("ANDROID_CLAVE_CONTRASENA"\)/);
  const ignorado = f => { try { execFileSync('git', ['check-ignore', '-q', f], { cwd: raiz }); return true; } catch { return false; } };
  for (const f of ['clave.p12', 'android/clave.p12', 'android/android/app/clave.jks', 'x.keystore']) assert.ok(ignorado(f), f);
  assert.equal(execFileSync('git', ['ls-files', '*.p12', '*.jks', '*.keystore', '*.pem'], { cwd: raiz }).toString(), '');
});
test('el paquete de Google Play solo se genera a mano y desde la rama principal', () => {
  const y = fs.readFileSync(path.join(raiz, '.github', 'workflows', 'google-play.yml'), 'utf8');
  assert.match(y, /^on:\r?\n  workflow_dispatch:/m); assert.doesNotMatch(y, /^\s+(push|pull_request\w*):/m);
  assert.match(y, /bundleRelease/); assert.match(y, /jarsigner -verify/); assert.match(y, /refs\/heads\/SPACEWAR-GAME/);
});
test('crear la clave: PKCS12 con su contraseña, sin pisar otra ni quedar en el repositorio', { timeout: 60000 }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clave-')), f = path.join(dir, 'c.p12');
  const crea = (destino, c, c2 = c) => execFileSync(process.execPath, [en('crear-clave.js'), destino], { input: c + '\n' + c2 + '\n', stdio: ['pipe', 'pipe', 'pipe'] }).toString();
  try {
    assert.throws(() => crea(path.join(raiz, 'c.p12'), 'prueba-1234')); assert.throws(() => crea(f, 'corta')); assert.throws(() => crea(f, 'prueba-1234', 'otra-12345'));
    assert.equal(fs.existsSync(f), false);
    assert.doesNotMatch(crea(f, 'prueba-1234'), /prueba-1234/);
    assert.deepEqual(fs.readdirSync(dir), ['c.p12']);
    const b = fs.readFileSync(f); assert.equal(b[0], 0x30);
    assert.throws(() => crea(f, 'prueba-1234')); assert.ok(fs.readFileSync(f).equals(b));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
test('la ficha de Google Play respeta sus límites', () => {
  const t = (...p) => path.join(raiz, 'tienda', ...p), f = fs.readFileSync(t('ficha.md'), 'utf8').replace(/\r\n/g, '\n');
  for (const [n, max] of [['Nombre', 30], ['Descripción breve', 80], ['Descripción completa', 4000]]) {
    const v = f.split('## ' + n)[1].split('\n## ')[0].split('\n').slice(1).join('\n').trim(); assert.ok(v.length > 0 && v.length <= max, n + ' ' + v.length);
  }
  const jpg = a => { const b = fs.readFileSync(t('imagenes', a)); let i = 2; while (!(b[i + 1] >= 0xc0 && b[i + 1] <= 0xc2)) i += 2 + b.readUInt16BE(i + 2); return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; };
  assert.deepEqual(jpg('portada-1024x500.jpg'), [1024, 500]);
  const ico = fs.readFileSync(t('imagenes', 'icono-512.png')); assert.deepEqual([ico.readUInt32BE(16), ico.readUInt32BE(20)], [512, 512]); assert.ok(ico.length <= 1048576);
  const cs = fs.readdirSync(t('imagenes')).filter(n => n.startsWith('captura-')); assert.ok(cs.length >= 2 && cs.length <= 8);
  for (const c of cs) { const d = jpg(c); assert.deepEqual([...d].sort((a, b) => a - b), [1080, 1920], c); }
});
