# Policalum · Fase 2 de movimiento

La [matriz de 140 efectos](./matriz-movimiento.md) indica su función, vista
y estado. Esta fase consolida la infraestructura existente. Los pilotos
de diseño y efectos avanzados siguen en la matriz para una fase posterior.

## Reglas por experiencia

| Contexto | Movimiento |
|---|---|
| Ruta del sitio | Fundido breve de entrada y salida. Los cambios de filtros o parámetros de la misma vista usan transición estática. |
| Héroes y galería | Recorrido visual limitado según el ancho y el tipo de puntero. Al iniciar la vista, GSAP omite sus efectos si la conexión reporta ahorro de datos o capacidad limitada. |
| Móvil | El documento conserva su desplazamiento nativo. Ningún efecto de entrada es requisito para leer u operar la pantalla. |
| Movimiento reducido | Se eliminan animaciones de instantáneas, incluyendo elementos nombrados. El contenido y sus acciones se mantienen visibles. |
| ERP | Feedback de 150 ms para borde y sombra de los KPI. El foco de teclado recibe el mismo énfasis. Las tarjetas permanecen en su lugar y el pulso operativo indica la entrada al turno con dos ciclos como máximo. |

## Cambios

- El historial recupera el desplazamiento anterior. Una nueva ruta vuelve al
  inicio y los enlaces a secciones mantienen su ancla.
- Las instantáneas de ruta dejan pasar las interacciones. Una navegación
  posterior cancela el temporizador de puesta en marcha que quedó pendiente.
- Al volver a escanear listados dinámicos se purgan los disparadores retirados
  o que ya terminaron. La actualización diferida de fuentes ignora una vista
  que ya fue sustituida.
- La última selección entre Cuadros y Lista prevalece incluso si los clics
  ocurren mientras la animación anterior sigue pendiente.

## Validación y alcance

- Cinco pruebas del sitio en Chromium. Historial, cambio rápido de Cuadros y
  Lista, preferencia de movimiento en vivo y navegación repetida en escritorio
  y móvil.
- En el ERP se verificaron el foco y el hover de los KPI, la ausencia de
  desplazamiento y el límite del pulso del turno. También se comprobó que el
  modo reducido desactive la transición y el pulso en las vistas probadas.
- Las dos compilaciones de producción pasaron con avisos de tamaño de CSS
  y, en el ERP, un aviso por la dependencia CommonJS qrcode.

Las pruebas se hacen en Chromium con datos de prueba. Las capturas de las
fases 0 y 1 siguen documentando su piloto visual. La evaluación de fluidez
en hardware físico y la medición en producción quedan pendientes.
