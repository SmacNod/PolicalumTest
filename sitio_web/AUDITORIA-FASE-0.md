# Auditoría Fase 0 del sitio comercial POLICALUM

**Conclusión:** conviene conservar Angular 22 y completar el sitio sobre la base existente. Antes de ampliar funciones, hay que aislarlo del ERP real: la configuración actual apunta a Render desde el navegador, no existe un modo mock por defecto ni se encontró un BFF propio del sitio.

La auditoría fue estática y de solo lectura. No se accedió a Render, ERP, PostgreSQL, SUNAT ni Izipay. El video de referencia se inspeccionó en ocho fotogramas; muestra una narrativa editorial oscura, selección inmersiva de materiales, contraste entre tienda genérica y experiencia inmersiva, y ejemplos de adaptación móvil.

## Lo que funciona y conviene conservar

El sitio ya tiene rutas y componentes separados para inicio, catálogo, ficha de producto, carrito y cotización. La portada combina relato visual y fallback estático; el 3D es opcional y carga de forma diferida. La galería, los activos locales, los filtros de catálogo y el flujo de cotización son una base reutilizable. También existen skip link, landmarks, foco visible, etiquetas ARIA y controles de teclado en algunos componentes.

La experiencia coincide en dirección con el video: conservar el estilo cinematográfico para presentar la marca y materiales, pero mantener las superficies del catálogo y carrito legibles. El modo móvil debe seguir siendo ligero y el modo PC/TV debe conservar un fallback navegable cuando no haya capacidad para 3D.

## Hallazgos que bloquean la ampliación

| Prioridad | Hallazgo | Acción recomendada |
|---|---|---|
| P0 | [`environment.ts`](src/environments/environment.ts) fija `https://policalumtest.onrender.com`. [`PortalApi`](src/app/core/portal.api.ts) y el CMS llaman directamente a esa URL desde el navegador; [`environment.spec.ts`](src/environments/environment.spec.ts) además exige esa configuración. | Cambiar primero a mock por defecto, con datos sintéticos trazables a [`openapi.json`](../backend/docs/openapi.json). Mantener la integración real apagada y configurable solo para un entorno futuro. |
| P0 | No se encontró BFF del sitio. El cliente conoce las rutas del ERP y no hay frontera server-side que proteja la conexión futura. | Crear, si la implementación lo requiere, un adaptador/BFF separado dentro del área del sitio. No cambiar funciones del backend ERP. No poner credenciales ni lógica de ERP en Angular. |
| P1 | Hay catálogo, ficha, carrito local y solicitud de cotización; no hay cuenta de cliente, checkout, Izipay funcional, pedido confirmado ni seguimiento. | Completar esos recorridos por etapas y contra contratos mock. Revalidar precio y disponibilidad del lado del servidor/BFF antes de una operación real. |
| P1 | No se encontró configuración de SSR/SSG. Los metadatos se completan desde Angular en ejecución. El [`sitemap.xml`](public/sitemap.xml) publica `policalum.com`, dominio que la usuaria indicó que aún no existe. | Conservar Angular y evaluar SSR/prerender para rutas públicas. Posponer el dominio, canonical y despliegue hasta que exista y se apruebe. |
| P1 | No hay evidencia de métricas Lighthouse, Core Web Vitals, contraste AA calculado, pruebas de control remoto/TV ni capturas de PC, móvil y TV. | Ejecutar esas verificaciones cuando el modo mock permita una vista local sin llamadas externas. Lighthouse móvil ≥90 es una meta del prompt, no un resultado medido. |

La portada también contiene datos de sedes y algunas etiquetas que deben cotejarse con el contrato antes de presentarlas como información vigente. El [índice HTML](src/index.html) tiene título, descripción y Open Graph básicos, pero no canonical ni imagen social. El sitemap cubre solo parte de las rutas. Los nombres y precios de proveedores del cuestionario son datos aportados por la usuaria y no se verificaron; no se recomienda contratar ni activar ninguno en esta fase.

## Decisión tecnológica

Se recomienda mantener Angular 22. Ya existen rutas lazy, componentes comerciales, estilos responsive y pruebas. Migrar a Next.js rehacería esa base sin una ventaja demostrada que compense el costo. La brecha de SEO se debe resolver evaluando SSR/SSG de Angular para páginas públicas, una vez que los datos mock y la frontera BFF estén definidos.

## Plan de mejoras

| Fase | Trabajo propuesto | Validación y límites |
|---|---|---|
| 0 — Auditoría | Informe y prioridades entregados. | No se cambió código ni se consultó producción. |
| 1 — Base segura y diseño | Mock por defecto derivado de OpenAPI; adaptadores desacoplados; documentación de variables; consolidar tokens y estilos; completar la portada PC/TV y móvil conservando componentes y activos actuales. | Pruebas que demuestren cero llamadas externas en mock. BFF del sitio separado; ninguna modificación a funciones ERP. Capturas desktop, móvil y TV simulado. |
| 2 — Catálogo y operación comercial | Completar filtros, cálculo de cobertura, fracciones/cortes, carrito, cotizaciones y cuenta según contratos aprobados. | Precios, stock, descuentos e impuestos provienen del ERP o su mock, no de reglas duplicadas en componentes. Añadir pruebas de contrato y estados de error. |
| 3 — Pagos e integración futura | Diseñar `PaymentProvider` e implementar Izipay solo en sandbox cuando se confirmen las condiciones. Preparar idempotencia, notificaciones firmadas y estados de pago detrás del servidor. | El cuestionario dice que Ari/Izipay no está activado. No usar credenciales productivas ni modificar el backend ERP. No confirmar ventas por un resultado enviado solo por el navegador. |
| 4 — SEO, automatización y despliegue futuro | SSR/SSG, metadatos y sitemap completos, flujos de notificación, pruebas E2E, monitoreo y plan de despliegue. | Despliegue y dominio quedan para el futuro. Documentar resultados, README, variables, pruebas, capturas y pendientes en cada fase. |

## Decisiones de negocio pendientes

El cuestionario identifica facturas y boletas como prioridad, pero no aclara suficientemente el tratamiento de IGV para ventas con DNI o sin identificación. También describe pagos previos o contra entrega, adelantos y saldos; hace falta definir el flujo antes de ofrecerlo en checkout. Se deben confirmar con Matias y el contador el proveedor de facturación, la emisión de comprobantes, las devoluciones/notas de crédito, el tipo de cambio para dólares y los descuentos. Mientras tanto, la web debe evitar automatizar esas decisiones.

## Límite de validación

No se inició el servidor del sitio ni se ejecutaron Lighthouse o pruebas visuales, porque la configuración actual apunta a Render y el prompt prohíbe acceder al servidor de producción. Un registro de trabajo anterior indicó que `npm run build` y una prueba enfocada pasaron, mientras la suite general falló al iniciar workers con `Timeout starting forks runner`; esos resultados no se reejecutaron aquí y no prueban el estado actual.

**Archivos de código revisados:** [`app.routes.ts`](src/app/app.routes.ts), [`portal.api.ts`](src/app/core/portal.api.ts), [`environment.ts`](src/environments/environment.ts), [`environment.spec.ts`](src/environments/environment.spec.ts), [`angular.json`](angular.json), [`package.json`](package.json), [`index.html`](src/index.html), [`sitemap.xml`](public/sitemap.xml) y el contrato [`openapi.json`](../backend/docs/openapi.json). También se revisaron el prompt, el cuestionario SUNAT y el video adjuntos.
