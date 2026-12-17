# Referencias de la Fase 0 — POLICALUM

## Fuentes del usuario

- Prompt rector: `C:\Users\Nancy Sandoval\.manus-desktop\prod\uploads\nZdGbPt2bd81C8kfTc5vqQ\uG7XjE8BaZCyxRTkhnIBWp\1-pasted_content_2.txt`.
- Cuestionario/resumen SUNAT: `C:\Users\Nancy Sandoval\Downloads\Cuestionario_facturacion_electronica_SUNAT.docx` (texto recuperado desde `word/document.xml`).
- Referencia visual: `C:\Users\Nancy Sandoval\Downloads\WhatsApp Video 2026-12-17 at 01.40.57.mp4`; importada sin edición como `media_8aeded3904ba48b9`. Duración 71,635 s, 592×1280. El contacto de ocho fotogramas confirma ejemplos de moda oscura, selección de materiales, contraste de tienda genérica/inmersiva y adaptación móvil.
- Contrato del ERP: `backend\docs\openapi.json`.

## Alcance obligatorio del prompt

La primera versión debe auditarse y conservarse donde funcione; no se parte de cero. El ERP es fuente de verdad para productos, precios, stock, fracciones, clientes, cotizaciones, ventas y despachos. La web capta clientes, vende, cotiza y dispara automatizaciones.

La Fase 0 debe inventariar lo que funciona, lo que se conserva o reemplaza, rendimiento, SEO, accesibilidad, contenido y URLs; debe entregar un informe breve y plan antes de programar. El cierre del archivo leído parece truncado en `Verifica visualmente cada pantall`.

El prompt prohíbe acceso al servidor de producción. La aplicación debe iniciar en modo mock basado en `openapi.json`, sin llamadas a Render ni a otro ERP real, y dejar adaptadores configurables por variables de entorno para una futura conexión. El navegador no llama directamente al ERP ni se conecta a PostgreSQL. El objetivo usa BFF y credenciales de servidor; cualquier servicio nuevo para el sitio debe estar separado de las funciones existentes del ERP.

Debe evaluarse Angular frente a Next.js y justificar la decisión; se priorizan SSR/SSG, HTML semántico y mejora progresiva. El alcance funcional incluye tienda/cotizador, carrito, cuenta, checkout Izipay sandbox, seguimiento, notificaciones, páginas legales en borrador, SEO, accesibilidad WCAG AA y vistas PC/TV/móvil.

La dirección visual combina narrativa cinematográfica oscura con catálogo y checkout claros, usando referencias de policarbonato translúcido y aluminio. 3D y movimiento son mejora progresiva en PC/TV; el móvil debe ser ligero y sin WebGL; TV requiere foco remoto visible y zona segura. Respetar marca y contraste, no usar emoji como iconos y no inventar productos, stock, precios, cifras, testimonios ni certificaciones.

## Datos del cuestionario que afectan al diseño

La empresa usa RUC 10 desde 10-07-2024 y planea usar RUC 20 en 2027; el cuestionario la identifica en Régimen Especial. Hoy emite facturas y boletas en el portal SUNAT. Ari/Izipay no está activado; se prefiere un proveedor de facturación. No hay OSE designado ni certificado digital vigente. Matias administra credenciales y validará pruebas.

El volumen declarado es de 20–30 facturas mensuales y cerca de 100 ventas mensuales totales; al formalizar todas las ventas se estima 120–200 documentos al mes. Facturas y boletas son prioritarias; notas de crédito por cambios/devoluciones y guías de remisión para traslados/envíos se requieren para una etapa posterior. Aproximadamente 40% de ventas son a RUC; las restantes pueden ser con DNI o sin identificación. La respuesta sobre IGV en boletas/ventas sin identificación no define reglas fiscales suficientes; pedir validación del contador antes de implementarlas.

La moneda de venta es soles. Si se acepta pago en dólares, Matias consulta una casa de cambio y fija la cotización manualmente; no se indicó una API aprobada. Los descuentos declarados son 5% desde 5 planchas, 12,5% entre 30–49 y 15% sobre 50; también se desea ajuste manual por porcentaje o precio. El cálculo debe seguir las reglas del ERP/mock, no duplicarse en la web.

El pago suele ser previo o contra entrega y no se vende a crédito, aunque también se describe adelanto y saldo antes o al entregar. Hay que definir si la web ofrecerá ambos y cómo se combinará contra entrega con Izipay. Los envíos cubren Trujillo y transportistas nacionales; se requiere recojo por sede o despacho cotizado. Hoy el cliente recibe PDF por correo a `policalum@hotmail.com`; no se indicó entrega de XML o CDR.

Hay dos puntos operativos: sede principal y Las Quintanas. No se deben asumir series, saldos o disponibilidad reales. Existen cambios y devoluciones por defectos, pero no siempre se registran ante SUNAT; cualquier flujo debe vincular aprobación y nota de crédito cuando corresponda, sin automatizar decisiones tributarias no confirmadas.

El cuestionario compara Lucode, APIsPERU, tefacturo, NubeFacT, APIFactura.pe y Factura Perú. Sus precios y servicios son datos adjuntos no verificados externamente; no seleccionar, contratar ni activar un proveedor en esta fase.

## Límites y estado heredado

No modificar funciones del backend del ERP. Las ediciones posteriores deben ser del sitio y, si el prompt lo exige, de un BFF separado dentro del área del sitio.

`Sitio_web` usa Angular 22; `sitio_web/src/app/core/portal.api.ts` toma `${environment.apiUrl}/api/v1/public`; el servidor local suele usar 4201. En una tarea anterior, `sitio_web/src/environments/environment.ts` se cambió para apuntar a Render y se añadió un test correspondiente. Ese cambio contradice mock por defecto y debe revisarse en la auditoría, sin revertirlo antes de comprender su impacto.

En una comprobación anterior pasó `npm run build` y el test enfocado de environment; la suite general no arrancó por `Timeout starting forks runner`. El proyecto vacío del Video Editor se abrió solo para inspección y el clip sigue sin editar. No consultar Render, conectar a la BD, sincronizar sedes ni cambiar CORS para `policalum.com` (todavía no existe).
