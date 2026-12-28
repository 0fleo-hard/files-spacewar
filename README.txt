GUERRA ESPACIAL 3D — versión actualizada

CONTENIDO
- index.html: juego completo. Las imágenes procesadas están incrustadas, así que no necesita rutas externas para los modelos visuales.
- referencias/: imágenes originales del ZIP recibido.

CAMBIOS
- Nave del jugador reconstruida con más detalle: fuselaje, blindaje, paneles, alas, alerones, cabina, sensores, antenas, cañones, luces, toberas dobles y motores azules.
- Se añadió un holograma tenue basado en nav-jugador1.jpg.
- Naves enemigas: nav1, nav2, nav3 y nav-enemigo-elite, recortadas para quitar el fondo y mostradas como sprites 2.5D.
- Se conserva la lógica original de movimiento, colisiones, vida, disparos, oleadas y jefes.

CÓMO JUGAR
Abre index.html en Chrome o Edge.
Mover: WASD o flechas.
Disparar: espacio.
Móvil: arrastra el dedo; dispara automáticamente.

NOTA TÉCNICA
Los archivos del ZIP eran imágenes JPG, no modelos 3D GLB/GLTF/OBJ. Por eso los enemigos se integran como sprites 2.5D; la nave del jugador sí mantiene un modelo geométrico 3D detallado creado en Three.js.
