# Guerra Espacial 3D — Android

Convierte el juego en una aplicación Android con Capacitor 9. Funciona sin
conexión, en Android 8 o posterior.

```
android/
├── capacitor.config.json  # Identificador, nombre y opciones
├── package.json           # Versión de la aplicación y dependencias
├── preparar.js            # Copia solo el juego a www/
└── android/               # Proyecto de Android Studio, con el icono
```

## Generar el .apk

Hace falta Node.js 24 o posterior y Android Studio con el SDK de Android 17
(API 37). Desde esta carpeta:

```bash
npm install        # solo la primera vez
npm run preparar   # siempre que cambie el juego
npm run abrir      # abre el proyecto en Android Studio
```

En Android Studio, **Build → Build Bundle(s) / APK(s) → Build APK(s)**. Queda en
`android/app/build/outputs/apk/debug/app-debug.apk`.

## Antes de publicar

Los pasos, los textos y las imágenes de Google Play están en [`tienda/`](../tienda/README.md).

- **Identificador**: `com.fleohard.guerraespacial3d`. Una vez publicado en Google
  Play no se puede cambiar.
- **Versión**: se escribe solo en `package.json`; de ahí sale también el código
  que pide Google Play (1.6.0 → 10600).
- **Firma**: Google Play exige un paquete `.aab` firmado con una clave propia.
  Esa clave no debe subirse nunca al repositorio.
