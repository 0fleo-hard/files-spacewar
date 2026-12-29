# Guerra Espacial 3D (files-spacewar)

Juego arcade espacial 3D de una sola página, construido con Three.js
(`three.min.js` local, con CDN como reserva) y assets locales.

## Cómo jugar

Abre `index.html` en el navegador (funciona directamente con `file://` y sin
conexión, porque `three.min.js` y `fondo-espacio.webp` son locales), o sírvelo
con cualquier servidor estático, por ejemplo `python -m http.server 8765` y
abre <http://127.0.0.1:8765/>.

- **Mover**: flechas o WASD.
- **Disparar**: barra espaciadora.
- **Móvil / táctil**: arrastra el dedo por la pantalla; el disparo es automático.
- **Reiniciar**: al terminar la partida, pulsa Enter, espacio o el botón
  **Volver a jugar**.





## Empaquetado para Steam y Android

### Escritorio (Steam / Windows)

La carpeta `desktop/` contiene un wrapper de Electron que empaqueta el juego como aplicación de escritorio para distribuirlo en Steam.

```
desktop/
├── package.json    # Configuración de Electron + electron-builder (NSIS)
├── main.js         # Proceso principal de Electron
├── preload.js      # Puente seguro entre el juego y Electron
├── .gitignore      # Excluye node_modules/, dist/, build/, .exe
└── README.md       # Instrucciones de generación del instalador .exe
```

Para generar el instalador:

```bash
cd desktop
npm install
npm run dist   # genera el .exe en desktop/dist/
```

Requisitos para Steam: añade `desktop/resources/icon.ico`, integra el SDK de Steamworks y configura tu `appId` en `desktop/package.json`.

### Android (.apk)

La carpeta `android/` contiene la configuración de Capacitor para empaquetar el juego como aplicación Android y generar un archivo `.apk`.

```
android/
├── package.json          # Dependencias de Capacitor
├── capacitor.config.json # Configuración de la app (ID, nombre, webDir)
├── .gitignore            # Excluye node_modules/, android/, .apk, .aab
└── README.md             # Instrucciones de generación del .apk
```

Para generar el .apk:

```bash
cd android
npm install
npx cap init
npx cap add android
npx cap copy
npx cap open android   # abre en Android Studio para compilar el APK
```

En Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

Ambos empaquetados cargan `index.html`, `three.min.js` y `fondo-espacio.webp` desde el repositorio, por lo que funcionan sin conexión y sin CDN.

## Descarga del instalador (Windows .exe)

El instalador para Windows ya está generado:

```
desktop/release/win-unpacked/Guerra Espacial 3D.exe   (176 MB)
```

**Nota:** el archivo `.exe` no se incluye en el repositorio git (regla de archivos auxiliares). Para descargarlo o regenerarlo:

1. **Descarga directa**: el ejecutable está en `desktop/release/win-unpacked/Guerra Espacial 3D.exe` en tu copia local del repositorio.
2. **Regenerar**: `cd desktop && npm install && npm run dist`

El instalador empaqueta el juego con Electron para ejecutarse como aplicación de escritorio sin necesidad de navegador ni conexión a internet.


