'use strict';
/* deja en www/ solo el juego: index.html ya lleva dentro el motor 3D y el fondo */
const fs = require('node:fs'), path = require('node:path');
const www = process.argv[2] || path.join(__dirname, 'www');
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(www, { recursive: true });
fs.copyFileSync(path.join(__dirname, '..', 'index.html'), path.join(www, 'index.html'));
