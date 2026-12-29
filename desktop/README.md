# Guerra Espacial 3D — Instalador para Steam

## Contenido

Esta carpeta contiene el wrapper de escritorio (Electron) que empaqueta el juego `index.html` para distribuirlo como aplicación de escritorio en Steam.

## Estructura

```
desktop/
├── package.json      # Configuración de Electron + electron-builder
├── main.js           # Proceso principal de Electron
├── preload.js        # Puente seguro entre el juego y Electron
└── resources/          # Imágenes del programa
    ├── icon.ico        # Icono del programa (16 a 256 px)
    └── icono-1024.png  # El mismo dibujo en grande
```

## Cómo generar el instalador

Desde la carpeta `desktop/`:

```bash
# Instalar dependencias (una sola vez)
npm install

# Empaquetar en carpeta (sin instalador)
npm run pack

# Generar instalador NSIS para Windows
npm run dist
```

Esto produce un instalador `.exe` en `desktop/release/`.

## Requisitos para Steam

1. **Icono**: listo en `desktop/resources/icon.ico`; el original grande es `icono-1024.png`.
2. **Steamworks**: integra el SDK de Steam (steam_api64.dll) para logros, nube de partidas y overlay de Steam.
3. **App ID**: reemplaza `appId` en `desktop/package.json` por el ID que te asigne Steam.
4. **Build**: sube el instalador `.exe` generado a Steamworks como build del depósito.

## Notas

- El juego carga `index.html` desde `desktop/app/`, así que funciona con `file://` y sin conexión.
- `three.min.js` y `fondo-espacio.webp` están incluidos en el repositorio, por lo que no depende de CDN.
