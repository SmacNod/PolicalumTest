# Policalum · Fase 3 del sitio público

La [comparación interactiva](./comparacion.html) reúne 16 pares de capturas
de la aplicación en Chromium. Incluye Inicio, Materiales, ficha de
policarbonato sólido y Cotización con una selección de prueba, a 390 y
1440 px, en los temas claro y oscuro.

| Vista | Cambio |
|---|---|
| Inicio | El acceso a Materiales comparte el estilo de acción en bronce con el resto del recorrido. Los indicadores bajo la cubierta retoman el mismo acento. |
| Materiales | La referencia técnica, el acceso al catálogo, la categoría activa y la confirmación del filtro móvil dan continuidad al bronce. El filtro conserva su posición superpuesta. |
| Producto | La galería, la opción activa y el panel de precio tienen indicadores cálidos. Agregar al carrito usa la misma apariencia en el formulario y en la barra móvil. Disponibilidad conserva su color de estado. |
| Cotización | Un encabezado más corto acerca el formulario. Los campos tienen límites visibles y foco en bronce. El paso activo se identifica también con semántica accesible. |

Las transiciones se concentran en el cambio de color o borde, la galería y
una entrada de 180 ms para Datos y Revisión. Los campos siguen visibles
durante la transición. Las capturas se tomaron con movimiento reducido
para comparar la distribución. Las interacciones se probaron por separado.

Los resultados de captura y contraste están en [antes.json](./antes.json)
y [despues.json](./despues.json). Los precios, existencias y datos de cuenta
corresponden al entorno de prueba. La revisión de Cotización se valida
hasta la vista previa y el regreso a Datos.

## Resultado

- 16 configuraciones finales sin desbordamiento horizontal, excepciones de
  página ni infracciones de contraste detectadas por axe en las áreas revisadas.
- Cinco pruebas de navegador aprobadas. Se comprobó la categoría seleccionada,
  cierre del filtro con Escape y retorno del foco, selección de Bronce, carrito,
  cálculo de la vista previa y conservación del documento al volver a Datos.
- La compilación de producción pasó con avisos de tamaño CSS en Portafolio,
  Nosotros y Contacto.
- Las capturas de página completa pueden mostrar tarjetas fuera del primer
  pliegue antes de que Chromium complete las imágenes de carga diferida.
  La comparación funciona sin conexión. Para probar el recorrido interactivo,
  usar la aplicación Angular.
