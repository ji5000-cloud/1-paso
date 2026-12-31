# App de registro de gym: diseño

**Para qué:** entrenar sin pensar en qué toca y dejar registrado lo hecho. Un solo usuario, en su iPhone.

## Objetivos
- **Hoy:** ejercicios del día que toca y botón Iniciar. Se puede elegir otro día.
- **Entrenar:** un ejercicio a la vez; reps, peso y descanso editables. Tocar el reloj grande guarda la serie e inicia el descanso; al llegar a cero avisa y sigue la próxima serie.
- **Rutina:** crear, editar y borrar días y ejercicios (series, reps, peso, descanso).
- **Excel:** plantilla descargable (Día, Ejercicio, Series, Reps, Peso, Descanso), vista previa y errores por fila antes de guardar.
- **Imágenes (pedido por el usuario):** cada ejercicio muestra su imagen. La app asigna una ilustración propia según el nombre; se puede cambiar por otra o por una foto del teléfono.
- **Historial:** entrenamientos anteriores y lo hecho la última vez en cada ejercicio.
- **Datos:** en el teléfono, sin cuenta; exportar e importar copia.

## Fuera de esta versión
App en el Xiaomi Watch S4, notificaciones en la muñeca, cuentas, sincronización, App Store.

## Restricciones
- iPhone sin Mac ni cuenta de Apple. Con la pantalla bloqueada el aviso puede no sonar: se mantiene encendida.
- Debe funcionar sin conexión una vez instalada, y retomar un entrenamiento si la app se cierra.
- El descanso se calcula por hora de término, no contando segundos.
- Importar nunca reemplaza la rutina sin confirmación.

## Enfoques
1. **App web instalable (elegido por el usuario):** sin Mac ni pagos; avisos limitados con pantalla bloqueada.
2. App nativa: mejores avisos, pero exige Mac con Xcode.
3. App para el Watch S4: guía no pública y conexión con iPhone sin confirmar.

## Decisiones del constructor
- HTML, CSS y JavaScript sin framework; lector de Excel incluido en la app; datos en localStorage.
- Cada día puede asociarse a un día de la semana; si hoy no tiene uno, se propone el siguiente al último entrenado.
- Interfaz en español, pesos en kg, tema oscuro.
- No se usa free-exercise-db: su README advierte que los derechos de las fotos no están claros.
- Las fotos se reducen a 640 px y se guardan en IndexedDB; la copia exportada las incluye.
