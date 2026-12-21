# Policalum · Auditoría en vivo y piloto visual

La comparación contiene 12 pares de capturas de las aplicaciones Angular en
Chromium con datos de prueba. Incluye Inicio, Dashboard administrativo y
Dashboard operativo en claro y oscuro, a 390 × 844 y 1440 × 900.

[Abrir comparación interactiva](./comparacion.html)

## Hallazgos y cambios

| Área | Antes | Después |
|---|---|---|
| Inicio | El bronce se concentraba en el punto de la etiqueta y el borde del botón. | La etiqueta, el acceso principal a Materiales y la tarjeta de atención comparten el acento cálido. |
| Dashboard administrativo | Cuatro bandas de color competían en la fila de indicadores. En móvil, los indicadores se apilaban. | El encabezado, el período seleccionado y Ventas totales comparten el acento. Las otras tarjetas conservan una superficie neutra. En el móvil probado aparecen dos columnas. |
| Dashboard operativo | El saludo compartía la superficie neutra del resto de la vista. | El encabezado cálido da prioridad al saludo. El turno conserva el texto y el color semántico. |
| Contraste oscuro | La franja de pendientes conservaba un fondo claro con texto claro. La primera revisión también detectó contraste insuficiente en la etiqueta operativa de caja. | Ambos elementos adoptaron colores semánticos. La segunda comprobación con axe registró cero infracciones en las regiones del piloto. |

## Validación

- Sitio público. Inicio → Materiales → Atrás, acceso a una ficha de policarbonato,
  redirección a Cuenta desde Cotizar sin sesión y acceso a Cotización con sesión de prueba.
- Materiales. Tres ciclos consecutivos de apertura y cierre del filtro móvil.
- ERP. Apertura de Dashboard, POS y Stock con la sesión administrativa.
  Las capturas del rol multifuncional usan su propia sesión de prueba.
- En las doce configuraciones finales hubo cero desbordamiento horizontal
  y cero excepciones de JavaScript de página. El contraste automatizado final
  se limitó al hero y las áreas de ambos dashboards.
- Las compilaciones finalizaron con avisos de presupuesto CSS en ambos
  proyectos y un aviso CommonJS por qrcode en el ERP.

## Alcance de las mediciones

[Antes](./antes.json) y [Después](./despues.json) registran el tiempo del evento
de carga en desarrollo local, tema, ancho y recorridos. Las cifras son
observaciones puntuales y quedan fuera de una medición de Core Web Vitals de
producción. Las capturas usan movimiento reducido para comparar la composición.
Los recorridos y el filtro se probaron con movimiento normal. Queda pendiente
perfilar la fluidez en equipos físicos y revisar la proximidad de los accesos
flotantes a otros controles.
