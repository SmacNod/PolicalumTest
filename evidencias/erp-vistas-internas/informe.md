# ERP · Diseño por módulo y vista interna

| Vista | Escritorio claro | Móvil oscuro |
| --- | --- | --- |
| Stock bajo mínimo | [1440 px](stock-1440.jpg) | [390 px](stock-390.jpg) |
| Valorización de Kardex | [1440 px](kardex-1440.jpg) | [390 px](kardex-390.jpg) |
| Cotizaciones vencidas | [1440 px](cotizaciones-1440.jpg) | [390 px](cotizaciones-390.jpg) |
| Resumen financiero | [1440 px](finanzas-1440.jpg) | [390 px](finanzas-390.jpg) |
| Gastos empresariales | [1440 px](gastos-1440.jpg) | [390 px](gastos-390.jpg) |
| Series de documentos | [1440 px](configuracion-1440.jpg) | [390 px](configuracion-390.jpg) |
| Marcación manual en RR. HH. | [1440 px](asistencia-1440.jpg) | [390 px](asistencia-390.jpg) |
| Horario del sitio en el editor | [1440 px](gestor-web-1440.jpg) | [390 px](gestor-web-390.jpg) |
| Calendario de Temporadas | [1440 px](temporadas-1440.jpg) | [390 px](temporadas-390.jpg) |
| Reporte de inventario | [1440 px](reporte-stock-1440.jpg) | [390 px](reporte-stock-390.jpg) |
| Reporte comercial | [1440 px](reporte-ventas-1440.jpg) | [390 px](reporte-ventas-390.jpg) |

Cada módulo tiene acentos para claro y oscuro. La composición cambia según el trabajo: panel de indicadores, registro, catálogo, flujo, bandeja, editor, cronología o mapa. Las vistas internas de los módulos con pestañas reciben orientación e iconos propios.

Stock prioriza alertas en Bajo mínimo y separa Ajustes y Transferencias. Finanzas agrupa resultados del periodo y saldos y obligaciones. Cotizaciones muestra el estado vacío correspondiente en Vencidas. RR. HH. diferencia sus modos de marcación y el editor de Ajustes web permite recorrer sus secciones por teclado.

Los detalles de reportes usan el acento del área, el icono de la consulta y un estado que distingue consulta en curso, error o datos del ERP.

Las mediciones usan Chromium local con datos de prueba. Once vistas se
revisaron a 390 y 1440 px en claro y oscuro. Las 44 combinaciones quedaron
sin desbordamiento horizontal ni fallos de contraste detectados por Axe.
Durante la revisión se corrigió el contraste del modo activo de RR. HH.
[Resultados por vista, ancho y tema](mediciones.json).

La réplica reúne 234 capturas en ambos temas. El índice permite buscar por
módulo, pestaña o modo de asistencia. Los formularios de compra, cotización,
ajuste y transferencia se pueden abrir para revisar su composición. Las
capturas usan datos de prueba y el visor no envía operaciones al ERP.

La revisión del HTML cubrió 468 combinaciones a 390 y 1440 px. También se
recorrieron los modos de asistencia y el formulario de ajuste desde el visor.
[Mediciones de la réplica](replica.json).

La matriz autenticada completó 37 rutas en escritorio claro y móvil oscuro.
Las pruebas funcionales de las pestañas internas cubrieron ambos temas en
escritorio y a 320 px. En la primera ronda, tres pruebas agotaron el tiempo
de espera durante la carga. Las tres pasaron al repetirlas. La prueba del
lateral contraído se omitió en móvil porque ese control es de escritorio.

## Paquete inicial del ERP

| Medición de Angular | Antes | Después | Ahorro |
| --- | ---: | ---: | ---: |
| Tamaño inicial sin comprimir | 1.252.916 bytes | 1.075.900 bytes | 177.016 bytes (14,1 %) |
| Transferencia inicial estimada | 248,37 kB | 221,85 kB | 26,52 kB (10,7 %) |

El Punto de venta se carga al abrir `/ventas/pos`. Su paquete principal mide
150,58 kB sin comprimir y 25,20 kB de transferencia estimada. La configuración
mantiene la precarga de las demás rutas bajo demanda. En una PWA con la caché
vacía se necesita conexión para descargar el paquete del POS en la primera visita.
Chromium confirmó que Inicio no solicita el paquete del POS y que la navegación
desde su enlace lo descarga y muestra los controles en el mismo documento.

La advertencia del paquete inicial pasa de 1,25 a 1,30 MB y deja 224,10 kB
de margen medido. El límite de error se mantiene en 1,50 MB. La compilación
de producción y la comprobación de CSP finalizaron correctamente. Quedan
cinco avisos de tamaño de CSS de componentes y un aviso por el formato de `qrcode`.

Después del cambio pasaron 18 pruebas de Playwright contra la compilación de
producción local con datos de prueba. La matriz recorrió las 37 rutas del ERP
en escritorio claro y móvil oscuro. En ambos temas se comprobaron las pestañas
de Stock, Kardex, Finanzas, RR. HH. y Gestor Web y el detalle del reporte de
inventario, también a 320 px. Las comprobaciones de teclado, formularios y
controles del POS pasaron en escritorio y en móvil.

La exportación desde esta compilación produjo 234 capturas de 117 vistas y
estados con los 59 recursos detectados. El Punto de venta se abrió desde el
HTML sin conexión a 390 y 1440 px en ambos temas, sin desbordamiento horizontal.
