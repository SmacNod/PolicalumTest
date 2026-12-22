# Policalum · Sistema visual del ERP y validación

[Comparación del ERP](./comparacion.html) con 20 pares de capturas de
Dashboard, POS, Stock, Cotizaciones y Compras, en claro y oscuro y con
anchos de 390 y 1440 px. [Comparación de Construcción](../fase-4/comparacion.html)
con ocho pares de la portada y el visor o la guía móvil.

## Fase 5 · Navegación y componentes

La navegación identifica la ruta activa con un borde bronce. Los módulos
que usan el encabezado compartido adoptan una superficie cálida y la
misma relación entre título, explicación y acciones. Los filtros tienen
un contenedor común. Las pestañas compartidas admiten flechas, Inicio y
Fin. El asistente de formularios usa el bronce para el paso actual.

## Fase 6 · Flujos operativos

| Flujo | Cambio principal |
|---|---|
| POS | Se recupera el título visible y la navegación de etapas. El modo oscuro alcanza el catálogo, el carrito y los totales. El importe final y el botón de confirmación usan el acento. En móvil, las etiquetas de las etapas se colocan debajo de sus números y el asistente se separa del acceso fijo al carrito. |
| Stock | Las acciones quedan separadas de las pestañas. Los indicadores pasan a dos columnas a 390 px y el ancho del módulo permite desplazamiento solo dentro de su barra de pestañas. |
| Cotizaciones | Los encabezados, filtros y el paso activo del formulario usan los patrones compartidos. El cierre del diálogo retorna el foco al botón de apertura. |
| Otros módulos | Adoptan los patrones compartidos según los componentes que usan. Compras se incluye en las capturas comparativas. |

## Fase 7 · Alcance de la validación

Las capturas finales del ERP no mostraron desbordamiento horizontal,
recorte de los bloques medidos ni excepciones de página. Las comprobaciones
de Stock, Cotizaciones y POS se ejecutaron en Chromium, en ambos temas
y tamaños, con datos de prueba. Se comprobaron los controles de apertura,
selección, cierre y foco. Las operaciones de escritura real y los
resultados bajo carga de producción quedan fuera de la validación local.

| Comprobación | Resultado |
|---|---|
| Flujos de Stock, Cotizaciones y POS | 4 pruebas aprobadas, en ambos temas y tamaños. |
| Rutas y perfiles del ERP | 6 pruebas aprobadas con permisos de prueba. |
| Suite completa del sitio público | 113 pruebas aprobadas. La revisión incluye parallax, temas, contraste, navegación SPA, filtros, PWA, registro y checkout con datos de prueba. La matriz de rutas cubre 23 tamaños. |
| Contraste automatizado del ERP | Axe no detectó incidencias en las 20 combinaciones capturadas de Dashboard, POS, Stock, Cotizaciones y Compras. Se corrigieron el texto de los enlaces y las iniciales del encabezado, y el contraste del acceso al carrito en modo oscuro. Los resultados están en `despues.json`. |
| Compilaciones de producción | Ambas aprobadas. Quedan avisos de tamaño de estilos y, en el ERP, una dependencia CommonJS de QR. |
| Réplicas locales | ERP con 94 vistas por tema y sitio con 44 por tema. Se comprobó la apertura sin conexión y el cambio de tema en el POS y en el despiece. |

Durante las pruebas, se corrigió un fallo de foco al abrir el registro web.
Facturación del ERP muestra un aviso recuperable si falta la información
del resumen y conserva las comprobaciones de acceso existentes.

La revisión de contraste es automatizada y acotada a las pantallas
indicadas. Los resultados de emulación en Chromium no sustituyen la
validación física en otros navegadores ni las métricas de producción.
