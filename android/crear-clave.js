'use strict';
/* node crear-clave.js <archivo.p12>: crea la clave que firma la aplicación. Se usa una sola vez.
   Guarda el archivo y su contraseña fuera del repositorio y con una copia de seguridad. */
const fs = require('node:fs'), path = require('node:path'), readline = require('node:readline'), { Writable } = require('node:stream');
const { execFileSync } = require('node:child_process');
const sal = m => { console.error(m); process.exit(1); };
const raiz = path.resolve(__dirname, '..'), destino = process.argv[2] && path.resolve(process.argv[2]);
if (!destino) sal('Falta el archivo de destino, por ejemplo: node crear-clave.js C:\\Claves\\guerra-espacial.p12');
const rel = path.relative(raiz, destino);
if (!rel.startsWith('..') && !path.isAbsolute(rel)) sal('La clave no puede guardarse dentro del repositorio.');
if (fs.existsSync(destino)) sal('Ya existe ese archivo: no lo sustituyo.');
if (!fs.existsSync(path.dirname(destino))) sal('No existe la carpeta ' + path.dirname(destino));
const git = 'C:\\Program Files\\Git\\usr\\bin\\openssl.exe', openssl = fs.existsSync(git) ? git : 'openssl';

/* salida ciega: lo que se teclea no se muestra */
const ciega = new Writable({ write(_, __, listo) { listo(); } });
const rl = readline.createInterface({ input: process.stdin, output: ciega, terminal: !!process.stdin.isTTY });
const lineas = rl[Symbol.asyncIterator]();
const pide = async t => { process.stdout.write(t); const { value } = await lineas.next(); process.stdout.write('\n'); return value || ''; };
(async () => {
  const c = await pide('Contraseña nueva (8 caracteres o más; no se ve al escribir): ');
  if (!/^[\x21-\x7e]{8,}$/.test(c)) sal('Usa 8 caracteres o más, sin espacios, acentos ni eñes.');
  if (await pide('Repítela: ') !== c) sal('No coinciden.');
  rl.close();
  const env = { ...process.env, CLAVE: c, MSYS2_ARG_CONV_EXCL: '*' };
  /* la clave sin cifrar solo existe en la memoria, nunca en el disco */
  const pem = execFileSync(openssl, ['req', '-x509', '-newkey', 'rsa:4096', '-sha256', '-days', '10950', '-nodes',
    '-subj', '/CN=Guerra Espacial 3D', '-keyout', '-', '-out', '-'], { env, stdio: ['ignore', 'pipe', 'ignore'] });
  const p12 = execFileSync(openssl, ['pkcs12', '-export', '-name', 'subida', '-passout', 'env:CLAVE'], { env, input: pem, stdio: ['pipe', 'pipe', 'ignore'] });
  fs.writeFileSync(destino, p12, { flag: 'wx' });
  console.log('Clave creada en ' + destino + '\nHaz una copia de seguridad del archivo y de la contraseña.');
})().catch(e => sal('No se pudo crear la clave: ' + (e.code || 'error') + ' al usar openssl.'));
