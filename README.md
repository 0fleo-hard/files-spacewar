# Guerra Espacial 3D (files-spacewar)

Juego arcade espacial 3D de una sola página, construido con Three.js
(cargado desde CDN) y assets locales.

## Cómo jugar

Abre `index.html` en el navegador (o sírvelo con cualquier servidor estático,
por ejemplo `python -m http.server`).

- **Mover**: flechas o WASD.
- **Disparar**: barra espaciadora.
- **Móvil / táctil**: arrastra el dedo por la pantalla; el disparo es automático.
- **Reiniciar**: al terminar la partida, pulsa Enter, espacio o el botón
  **Volver a jugar**.

## Mejoras de accesibilidad y rendimiento

- Lienzo con `role="img"` y `aria-label`, HUD agrupado en una región con nombre,
  pantalla final como `role="alert"` con botón de reinicio enfocable por teclado.
- Foco visible de alto contraste y Cronómetro/animación pausados cuando la
  pestaña no está activa.
- Liberación correcta del puntero en `pointercancel` y de las teclas al perder
  el foco de la ventana (evita movimiento o disparo «pegado»).
- Referencias al DOM en caché y reutilización de vectores temporales en el
  bucle de juego para reducir asignaciones y trabajo por fotograma.
- Evita reinicios duplicados cuando se activa el botón con Enter o Espacio.
