# Starter: web 3D guiada por scroll

Una sola escena continua. El scroll nativo se traduce a una posición de historia `s`, y cámara, color, texto y sonido son funciones de ese número.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # lógica pura (cámara, scroll, resolución, mezcla)
npm run build    # tsc estricto + build de producción en dist/
```

## Dónde tocar

| Quiero cambiar | Archivo |
|---|---|
| Recorrido de cámara, capítulos, tiempos del texto, look por capítulo | `src/content/story.ts` |
| Textos (y el contenido sin 3D) | `index.html`: una `<section id>` por capítulo, una `.line` por tiempo |
| El set (reemplazar las formas grises) | `src/scene/` (cada pieza es un `Part`) y `src/stage.ts` |
| Postproceso (foco, bloom, streak, grano) | `src/lens.ts` |
| Sonido | `src/audio/mix.ts` (qué suena en cada `s`) y `src/audio/engine.ts` (instrumentos) |
| Calidad por dispositivo | `QUALITY` en `src/stage.ts` |

## En desarrollo

- `__at(3.5)` en la consola salta a ese punto de la historia; `__state()` da `s`, escala y draw calls.
- `?phone` fuerza la calidad de teléfono.

## Lo que ya resuelve

Fallback sin WebGL (página legible), pérdida de contexto, movimiento reducido (fotos fijas), foco de teclado que mueve la cámara, rotación de pantalla, resolución adaptativa, compilación de shaders antes de entrar, puerta con progreso real y elección de sonido.
