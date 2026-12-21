# Auditoría integral del sitio POLICALUM

Fecha de revisión: 20 de diciembre de 2026
Área revisada: `sitio_web` (Angular 22, PWA, datos locales mock)

## Inventario

El sitio conserva navegación Angular con componentes cargados por ruta y un layout compartido en `src/app/app.html`. Las rutas inspeccionadas en `src/app/app.routes.ts` son inicio, proceso, materiales, calculadora, aplicaciones y detalle de aplicación, catálogo, detalle de producto, carrito, checkout, cotizar, servicios, portafolio, contacto, privacidad, términos, envíos, reclamaciones, nosotros, blog, garantía, FAQ, cookies, seguridad, cambios, seguimiento, cuenta, error 500 y ruta no encontrada. Hay guards de cliente en los recorridos comerciales protegidos.

El inventario incluye `src/styles.css` (948 líneas), `src/mvp.css` (2.874), `src/universal-responsive.css` (409), `src/viewport-heroes.css` (203), `src/architectural.css` (159) y hojas locales para catálogo, producto, ficha, legales, aplicación, contacto, FAQ, nosotros, portafolio y proceso. `angular.json` las concatena en cascada global, además de la importación de `architectural.css` al final de `styles.css`. La hoja `mvp.css` mezcla layout, componentes, responsive, temas y reglas específicas de varias páginas.

Componentes transversales observados: cabecera y menú móvil, pie, avisos PWA, cookies, búsqueda, filtros de catálogo, tarjeta de material, galería/visor, selección de variantes, carrito, formularios y chat. La mascota actual del lanzador, chat y reclamos apunta a `public/mascota-policalum.svg`. Se recibieron cinco imágenes PNG de la mascota en esta sesión. Aún no están integradas al proyecto.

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
| Media | Los PNG recibidos de la mascota no forman parte de los recursos publicados; la UI sigue mostrando el SVG anterior. | No se cumple todavía la solicitud de integrar las imágenes oficiales recibidas. |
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

## Estado de validación

Este documento recoge la inspección estática inicial previa a los cambios de esta solicitud. No declara el sitio completo ni todos los viewports aprobados. Los resultados de build, pruebas de ruta, accesibilidad, contraste y capturas se añadirán después de ejecutar cada verificación. La suite existente ya contiene pruebas de responsive/parallax, accesibilidad y flujos seleccionados, pero su existencia por sí sola no demuestra cobertura de todas las combinaciones.
