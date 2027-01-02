# Personaje 3D del dueño
Publicado en la 1.29.0 con su aprobación; los cambios de diseño se le muestran antes. Su modelo (GLB) y su dibujo los tiene él; no se suben aquí porque el proyecto es público.
1. `mide.py` limpia el GLB y mide dónde van las articulaciones.
2. `personaje.py` le pone esqueleto, la cara del dibujo y el brillo de los músculos.
3. `mover.py ejercicio 18 540 16` pinta un ejercicio; `webp.py` prepara los archivos de la app.
Si cambia un archivo de `anim/`, sube CLIP_V en js/guias.js. Pendiente: pelo con más volumen, manos, y el brillo de abductores.

## Con GPU en Google Colab
El dueño abre `1paso-gpu.ipynb` en Colab (T4), sube `unpaso-gpu.zip` (pj.blend con texturas incluidas, mover.py como pintar.py y webp.py como armar.py; no se sube aquí porque lleva su personaje) y devuelve `animaciones-1paso.zip`. Son 40 ejercicios, 24 cuadros, 720x480. Al ponerlos: sube CLIP_V, agrega los nuevos a CLIPS y sw.js, y cambia en las pruebas el ancho 540 por 720.
