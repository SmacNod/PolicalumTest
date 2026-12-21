# Auditoría integral del sitio POLICALUM

Fecha de revisión: 21 de diciembre de 2026
Área revisada: `sitio_web` (Angular 22, PWA, datos locales mock)

## Inventario

El sitio conserva navegación Angular con componentes cargados por ruta y un layout compartido en `src/app/app.html`. Las rutas inspeccionadas en `src/app/app.routes.ts` son inicio, proceso, materiales, calculadora, aplicaciones y detalle de aplicación, catálogo, detalle de producto, carrito, checkout, cotizar, servicios, portafolio, contacto, privacidad, términos, envíos, reclamaciones, nosotros, blog, garantía, FAQ, cookies, seguridad, cambios, seguimiento, cuenta, error 500 y ruta no encontrada. Hay guards de cliente en los recorridos comerciales protegidos.

El inventario incluye `src/styles.css` (948 líneas), `src/mvp.css` (2.874), `src/universal-responsive.css` (409), `src/viewport-heroes.css` (203), `src/architectural.css` (159) y hojas locales para catálogo, producto, ficha, legales, aplicación, contacto, FAQ, nosotros, portafolio y proceso. `angular.json` las concatena en cascada global, además de la importación de `architectural.css` al final de `styles.css`. La hoja `mvp.css` mezcla layout, componentes, responsive, temas y reglas específicas de varias páginas.

Componentes transversales observados: cabecera y menú móvil, pie, avisos PWA, cookies, búsqueda, filtros de catálogo, tarjeta de material, galería/visor, selección de variantes, carrito, formularios y chat. La revisión inicial encontró que el lanzador y el chat apuntaban a `public/mascota-policalum.svg`. Se recibieron cinco imágenes PNG de la mascota en esta sesión y se añadieron a `public/mascota/`. El lanzador y la bienvenida del chat ya usan dos de ellas. Las otras tres se conservan publicadas para integrar en estados que correspondan a sus poses.

## Hallazgos priorizados

| Prioridad | Hallazgo comprobable | Impacto |
| --- | --- | --- |
| Alta | Cinco hojas globales se cargan conjuntamente y varios componentes vuelven a redefinir reglas de esas mismas clases. | Efectos de cascada difíciles de predecir y regresiones al ajustar una vista. |
| Alta | `src/mvp.css` contiene 84 declaraciones `!important`; `src/universal-responsive.css` contiene 71 y `src/styles.css` contiene 54. Hay bloques tardíos que corrigen componentes ya definidos. | Especificidad elevada y mayor costo de mantenimiento. |
| Alta | El núcleo global usa `--bg`, `--paper`, `--ink`, `--muted`, `--line` y `--accent`, mientras componentes consultan también `--surface`, `--action`, `--interactive` y `--text-strong`. Algunos tienen fallback, aunque el significado no está centralizado. | Los temas pueden diferir entre vistas y componentes. |
| Media | Los breakpoints están repartidos entre `319`, `320`, `390`, `575`, `600`, `620`, `640`, `700`, `760`, `767`, `768`, `820`, `900`, `991`, `1024`, `1050`, `1100` y `1200` píxeles. | Varias reglas responsive compiten en anchos cercanos. |
| Media | Hay controles globales de icono de 36 px y estilos pequeños de 32–39 px en algunas vistas. | El área táctil depende del componente y puede quedar por debajo de 44 px. |
| Media | La página de portafolio usa 40 `!important` locales y el modal de obra los usa para imponer su layout. | Ajustes de tema y viewport más frágiles en esa experiencia. |
| Media | El chat anuncia una conversación con ventas y dispone de API/mock; requiere comprobar por separado conectividad, foco y comportamiento del diálogo con teclado. | La interfaz debe explicar los estados y conservar acceso a cierre y navegación. |
| Media | El tema sigue preferencia guardada y sistema operativo, pero el CMS puede seleccionar claro u oscuro. La cobertura visual de componentes especiales no se deduce solo de esa lógica. | Debe validarse por componente, en ambos temas y estados. |
| Media (resuelto) | En la inspección inicial, los PNG recibidos de la mascota aún no se usaban en la interfaz. | Se incorporaron cinco recursos originales y sus versiones WebP. El lanzador y estados del asistente usan las poses disponibles con moderación. |
| Baja | Existe una auditoría previa de fase 0 que describe la conexión API como pendiente, mientras el README actual confirma mock local por defecto. | El README actual se toma como referencia vigente y el informe anterior necesita conciliación documental. |

## Dirección del sistema visual

Se conserva la marca y el azul institucional actual. La revisión usará una base de blanco y neutros fríos, azul profundo para superficies de arquitectura, y ámbar/cobre únicamente como acento de materialidad en acciones o detalles seleccionados. No se cambia el logotipo. Los estados de éxito, advertencia y error siguen siendo semánticos y no decorativos. La escala tipográfica mantendrá Inter local y tamaños fluidos con `clamp()`.

La prioridad visual es jerarquía, producto y claridad comercial. El hero editorial puede conservar fotografía y profundidad; catálogo, configurador y formularios mantienen superficies legibles. La mascota se usa en el punto de asistencia y en pocos estados útiles.

## Plan de implementación y verificación

1. Consolidar la auditoría y registrar rutas, estilos, deuda y límites.
2. Definir tokens semánticos compartidos para superficies, texto, bordes, acciones y estados. Migrar primero componentes transversales y páginas con riesgo de contraste.
3. Corregir comportamientos responsive por recorrido y conservar toda funcionalidad.
4. Integrar recursos originales de Pali con uso moderado, añadir microinteracciones según acción y respetar movimiento reducido.
5. Ejecutar pruebas funcionales, accesibilidad automatizada, temas y viewports de referencia. Registrar fallos y rutas aún no cubiertas.

Los cambios en backend, conexión real al ERP, autenticación comercial, pago real y políticas operativas quedan fuera de esta auditoría visual. El catálogo conserva sus contratos y datos mock actuales.

## Cambios y verificación de esta pasada

- Los tokens semánticos para superficies, texto, bordes, foco, acciones y estados se centralizaron en `src/styles.css`. Se retiraron del inicio de `src/mvp.css` las definiciones paralelas de tema y variables de tipografía/layout. Las reglas antiguas siguen usando aliases semánticos para conservar compatibilidad.
- El chat usa superficies semánticas en claro y oscuro. Sus opciones y cierre tienen áreas de al menos 44 px. La auditoría axe detectó inicialmente 4.15:1 en la etiqueta de bienvenida, que se corrigió usando el azul de acción de mayor contraste.
- Se incorporó el acento cobre a los pasos activos de cotización, manteniendo los botones principales en azul y sus pares de texto contrastantes por tema.
- Se extendió el cobre a los rótulos breves de contenido, indicadores de navegación, detalles de CTA y encabezados del pie. Para el fondo marino del pie se usa una variante clara del cobre, con contraste alto. El azul conserva las acciones principales y la base neutra mantiene la mayor parte de las superficies, siguiendo una distribución visual cercana a 60/30/10.
- La barra de desplazamiento tiene pista y pulgar diferenciados para ambos temas. El enlace de Blog usa un color semántico propio y resiste el acento claro que publica el CMS.
- El pie mantiene enlaces a todas las rutas públicas aunque existan grupos de navegación del CMS. En escritorio, “Más” también permanece disponible junto a la navegación configurada. Se quitó del grupo Empresa la dirección repetida, que permanece en Comunidad.
- WhatsApp vuelve a estar visible en todas las páginas, incluso móvil y detalle de producto. En móvil se coloca por encima del dock y en la ficha se separa del botón de compra. El chat de Pali conserva su control independiente.
- Se retiró el espacio de barra reservado que estrechaba los heroes y desplazaba la zona táctil del fondo de filtros. Los scrollbars ya no se ocultan globalmente.
- La foto principal del detalle de producto ahora se solicita con prioridad alta. Las imágenes secundarias siguen con carga diferida.
- Se conservaron los cinco PNG originales de Pali y se añadieron versiones WebP. El total pasó de aproximadamente 3,4 MB a 371 kB. Se usan cuatro poses en el lanzador/chat y en la guía/confirmación del formulario de atención.
- En móvil se compactó el aviso de notificaciones PWA y el hero de inicio para que su tarjeta informativa termine antes del dock. El acceso flotante a WhatsApp permanece disponible y se eleva sobre el dock. En la ficha se mantiene apartado de la compra; Pali conserva su posición y control independiente.
- En la barra móvil se conserva espacio de marca y acciones. El menú lleva un control accesible de tema, por lo que el cambio claro/oscuro sigue disponible también en anchos de 320 px.
- En “Nosotros”, los fondos, texto, bordes y cifras de los valores usan tokens que contrastan en ambos temas. La etiqueta de cifras usa cobre semántico porque el color del CMS puede ser demasiado claro en superficies claras.
- El visor de proyectos conservó el diseño de pantalla completa y se retiraron sus overrides `!important` mediante especificidad local. La prueba visual usa un proyecto de fixture aislado en E2E porque el mock local no publica proyectos.
- Se difirió a `requestAnimationFrame` la medición de alto del hero después de cambios de layout para evitar ciclos de `ResizeObserver`.

Se rediseñaron Envíos, Garantía, Cookies, Seguridad y Cambios con una cabecera inmersiva común, contenido editorial jerarquizado y rutas de contacto contextuales. Se conservaron los textos publicados y los borradores informativos. Blog ahora tiene portada editorial, estados de carga y error visibles y guía de contenido vacío. FAQ mantiene buscador, filtros y acordeones. Checkout y Seguimiento usan superficies semánticas en ambos temas. Se corrigieron formularios blancos en tema nocturno y las etapas del pedido. Las páginas de Cubiertas, Cierres e Iluminación conservan el despiece y las etapas animadas.

El movimiento editorial se limita a transform y respeta movimiento reducido, para que el texto conserve contraste durante su entrada. El feedback de formularios conserva el movimiento de posición sin atenuar el texto.

Resultados:

| Prueba | Resultado |
| --- | --- |
| `npm run build` | Aprobado. Bundle inicial de 636.48 kB sin comprimir y transferencia estimada de 152.67 kB. Persisten avisos de presupuesto CSS en portafolio (11.63 kB), Nosotros (8.43 kB) y contacto (8.05 kB). |
| `npm run e2e` | 104 de 104 pruebas aprobadas. Incluye revisión de páginas editoriales e inmersivas en ambos temas y navegación autenticada por checkout y seguimiento. |
| `e2e/ux-accessibility.spec.ts` | La matriz de contraste axe recorrió 32 rutas en móvil y escritorio, con modo día y noche. Los cuatro recorridos pasaron sin infracciones WCAG AA de contraste. También pasaron las verificaciones de controles de cabecera, catálogo, navegación SPA, movimiento reducido y chat en la corrida completa. |
| `e2e/universal-responsive.spec.ts` | La corrida recorrió 26 rutas entre 160 y 5120 px y pasó parallax, tamaños del filtro, zoom 200%, menú, PWA, variantes y la visibilidad de WhatsApp, manteniéndolo libre del dock y de la compra. |
| Flujo autenticado de reclamos | En 320 px y escritorio se verificaron el formulario protegido, la imagen WebP de Pali y el cambio a tema oscuro desde el menú móvil o el control de encabezado. |
| `npx ng test --watch=false --isolate=false --reporters=default --quiet --runner-config=vitest-base.config.ts` | 86 pruebas aprobadas en 27 archivos. |
| Navegación repetida SPA | Dos pruebas en móvil y escritorio pasaron sin `pageerror` ni errores de consola después de diferir la medición del hero. |
| Consola durante pruebas | Se observó un aviso NG0913 de carga de la foto principal, corregido con prioridad alta. Las pruebas focalizadas posteriores no reprodujeron el aviso. `git diff --check` terminó limpio. |

Capturas de evidencia disponibles en `evidencias/ui-responsive/`: inicio móvil, filtros, chat de Pali, ficha de producto nocturna y valores de “Nosotros” en ambos temas y viewports. La galería de portafolio se validó con una ficha sintética solo dentro de E2E, pues el mock local no publica proyectos.

La auditoría automatizada no equivale a certificación WCAG de todas las rutas, dispositivos y estados. No sustituye pruebas con lector de pantalla o hardware real. Tampoco se midieron LCP, INP o CLS en laboratorio ni en producción.

## Pendientes y límites

- `src/mvp.css` conserva una hoja global extensa con reglas de muchas pantallas, varios bloques responsive tardíos y usos de `!important`. `src/universal-responsive.css` también contiene overrides para soportar wearables, TV y aplicaciones previas. Esta pasada consolidó tokens y corrigió causas visuales, pero no reescribió esas hojas por completo.
- El compilador aún muestra avisos de presupuesto de estilo por componente en `portafolio` (11,63 kB frente a 8 kB), `nosotros` (8,43 kB) y `contacto` (8,05 kB). Son avisos del tamaño de CSS, no errores visuales. Reducirlos por debajo del umbral requeriría dividir componentes o recortar estilos.
- Una pose original de Pali permanece disponible, pero no se agregó a otro estado para mantener una frecuencia visual moderada.
- No quedan fallos de contraste ni responsive detectados por la matriz automatizada. Se mantienen los avisos de tamaño CSS y los límites de validación física y productiva indicados en este informe.
- Se generaron WebP con compresión visual moderada para los usos del sitio. Los PNG originales siguen intactos como fuente. La transferencia individual de cada recurso depende de caché y no se midió con métricas de producción.
- La lista de categorías y el contenido comercial siguen viniendo del contrato/mock actual. Cuenta, pagos reales, ERP y autenticación de producción quedan sin cambios.
- No se realizó inspección manual en hardware físico. Playwright simuló viewports y navegaciones, incluido zoom aproximado, pero no sustituye iPhone/Android/tablet/TV reales.
