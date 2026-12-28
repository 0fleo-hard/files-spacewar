# Guerra Espacial 3D — Versión Android (.apk)

## Contenido

Esta carpeta contiene la configuración de Capacitor para empaquetar el juego web como aplicación Android y generar un archivo `.apk` instalable.

## Estructura

```
android/
├── package.json          # Dependencias de Capacitor
├── capacitor.config.json # Configuración de la app (ID, nombre, webDir)
└── README.md             # Este archivo
```

## Cómo generar el .apk

### Requisitos previos

1. **Java JDK 17 o superior** instalado.
2. **Android Studio** con Android SDK instalado (incluye herramientas de compilación y emulador).
3. Variable de entorno `ANDROID_HOME` o `ANDROID_SDK_ROOT` configurada.

### Pasos

Desde la carpeta `android/`:

```bash
# 1. Instalar dependencias de Capacitor (una sola vez)
npm install

# 2. Inicializar Capacitor (una sola vez)
npx cap init

# 3. Añadir la plataforma Android (una sola vez)
npx cap add android

# 4. Sincronizar el código web con el proyecto Android
npx cap copy

# 5. Abrir en Android Studio para compilar el .apk
npx cap open android
```

En Android Studio:
- Selecciona **Build → Build Bundle(s) / APK(s) → Build APK(s)**
- El `.apk` resultante estará en `android/android/app/build/outputs/apk/debug/app-debug.apk`

## Configuración del juego

El `capacitor.config.json` apunta `webDir` a la carpeta padre (`../`), así que carga `index.html`, `three.min.js` y `fondo-espacio.webp` directamente desde el repositorio. No depende de conexión a internet.

## Notas

- El juego está diseñado para pantalla táctil: arrastra el dedo para mover la nave, el disparo es automático.
- Para publicar en Google Play Store, necesitas firmar el APK con un keystore y subirlo a Play Console.
