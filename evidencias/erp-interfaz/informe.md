# Policalum · Revisión de interfaz adaptable

Se revisaron el Dashboard ejecutivo, Mi jornada, Stock, Cotizaciones, Compras y POS. Las capturas se tomaron en la aplicación local con sesiones y datos de prueba. Los importes en las capturas nuevas del Dashboard sirven para comprobar la gráfica.

| Vista | Móvil oscuro, 390 px | Escritorio claro, 1440 px |
| --- | --- | --- |
| Dashboard | [Antes](antes-ejecutivo-390.jpg) · [Después](despues-ejecutivo-390.jpg) | [Antes](antes-ejecutivo-1440.jpg) · [Después](despues-ejecutivo-1440.jpg) |
| Mi jornada | [Antes](antes-operacion-390.jpg) · [Después](despues-operacion-390.jpg) | [Antes](antes-operacion-1440.jpg) · [Después](despues-operacion-1440.jpg) |
| Stock | [Antes](antes-stock-390.jpg) · [Después](despues-stock-390.jpg) | [Antes](antes-stock-1440.jpg) · [Después](despues-stock-1440.jpg) |
| Cotizaciones | [Antes](antes-cotizaciones-390.jpg) · [Después](despues-cotizaciones-390.jpg) | [Antes](antes-cotizaciones-1440.jpg) · [Después](despues-cotizaciones-1440.jpg) |
| Compras | [Antes](antes-compras-390.jpg) · [Después](despues-compras-390.jpg) | [Antes](antes-compras-1440.jpg) · [Después](despues-compras-1440.jpg) |
| POS | [Antes](antes-pos-390.jpg) · [Después](despues-pos-390.jpg) | [Antes](antes-pos-1440.jpg) · [Después](despues-pos-1440.jpg) |
| Servicios, sitio público | [Antes](antes-web-servicios-390.jpg) · [Después](despues-web-servicios-390.jpg) | |

## Hallazgos y correcciones

- El ERP compartía acentos cobre con el portal público. Ahora usa pizarra y azul profundo en sus superficies, verde azulado para acciones e índigo para gráficas. El lateral recupera el isotipo oficial cuando el ERP usa su marca de respaldo.
- Una regla global de títulos anulaba la alineación de cada módulo. El área de trabajo ahora usa márgenes simétricos y los encabezados separan las acciones del texto al reducir el espacio.
- En pantallas pequeñas, el asistente flotante competía con los controles. Su acceso está en la barra superior y el carrito de POS mantiene su propia posición. [Panel del asistente](despues-asistente-390.jpg).
- Las vistas de Stock se cortaban en una fila con desplazamiento. Ahora las cuatro pestañas caben en dos columnas en móviles compactos.
- Ambos dashboards incorporan la cola de trabajo. El Dashboard ejecutivo añade lectura de importes por fecha y un marcador para ubicar cada dato en líneas y barras. Mi jornada prioriza pendientes y estado de turno.
- En la portada móvil de Servicios, los botones pasaron de anchos distintos al mismo ancho y quedaron centrados.

## Alcance de la validación

- ERP. La matriz de seis vistas por cinco dimensiones registró cero desbordamiento horizontal del documento, del área principal y de la fila de acciones. Se comprobó que las pestañas de Stock caben a 320 y 390 px y que Escape devuelve el foco al control que abrió el asistente. [Mediciones antes](antes.json) · [Mediciones después](despues.json).
- Contraste. Axe no detectó fallos de contraste en el contenido principal de los dos dashboards a 390 px en oscuro y a 1440 px en claro. La comprobación de contraste corresponde a esas vistas y estados.
- Pruebas del ERP. 17 unitarias y 17 de navegador aprobadas. Se omitió en móvil
  la comprobación del menú lateral contraído, disponible en escritorio. Se usó
  la compilación de producción en local, con el service worker desactivado en
  las pruebas visuales para evitar recargas durante la medición.
- Sitio público. 46 pruebas de la suite adaptable y seis de la verificación dirigida de Materiales, Inicio y Servicios. La prueba nueva comprueba el tamaño táctil, el ancho uniforme y el centrado de los botones de Servicios a 320 y 390 px.
- Réplicas HTML. 192 capturas del ERP y 96 de la web en sus dos temas. Incluyen
  los dashboards actualizados y la vista móvil de Servicios.
- Las pruebas corresponden al entorno local en Chromium. No se hicieron cambios en el backend ni se desplegó a producción.
