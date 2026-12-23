# Checklist de producción de pruebas — Policalum

Usar el RUC de prueba y Lucode SANDBOX. Los comprobantes de este ambiente carecen de validez tributaria. Las pruebas manuales deben hacerse con usuarios y datos de prueba identificables. Registrar la referencia del comprobante y el resultado observado.

## Accesos locales

- [POS](http://localhost:4202/ventas/pos)
- [Borradores POS y adelantos](http://localhost:4202/modules/preformas)
- [Facturación SUNAT](http://localhost:4202/modules/facturacion-electronica)
- [Ventas](http://localhost:4202/modules/ventas)
- [Devoluciones](http://localhost:4202/modules/devoluciones)
- [Despachos](http://localhost:4202/modules/despachos)
- [Compras](http://localhost:4202/modules/compras) y [cuentas por pagar](http://localhost:4202/modules/cuentas-por-pagar)
- [Reportes de ventas](http://localhost:4202/modules/reportes/ventas)
- [Gestor web](http://localhost:4202/modules/gestor-web), [portafolio](http://localhost:4202/modules/portafolio-web) y [sitio público](http://localhost:4201)

## Prueba manual comercial y fiscal

Marcar cada casilla después de comprobar el comportamiento en el entorno elegido. Las pruebas automatizadas tienen su propio registro de resultados abajo.

- [x] Caja y sede seleccionadas: las operaciones se registran en el turno y almacén correspondientes.
- [ ] POS con producto inactivo: no aparece como opción de venta. El backend rechaza su uso directo.
- [ ] Borrador POS: producto o servicio por línea; un producto fraccionable requiere su propia fracción. Guardar y reanudar el borrador conserva cantidades, receptor y total.
- [x] Factura a una empresa con RUC en POS, opción Emitir al cobrar: aparece en el historial de Facturación SUNAT con serie, monto y estado del proveedor.
- [x] Factura con DNI o sin RUC: el ERP impide el flujo de factura.
- [x] Boleta sin documento hasta S/ 700: comprador ocasional permitido para la operación habitual. Una boleta superior a S/ 700 requiere identificación.
- [x] Boleta al contado con cliente DNI: emisión directa y total correcto.
- [x] Emisión posterior: cobrar con Emitir después y emitir en Facturación SUNAT el mismo día.
- [x] Emisión extemporánea: como administrador, elegir operación vencida e indicar motivo. Se conserva fecha original, período tributario y total; fecha fiscal actual y revisión contable pendiente.
- [x] Venta histórica por barra o con redondeo: por ejemplo T001-00000003, S/ 27.40. La unidad fiscal y los importes concilian sin modificar el cobro registrado.
- [x] Adelanto de persona identificada: registrar boleta de adelanto. Para empresa con RUC, seleccionar factura. Emitir el adelanto en Facturación SUNAT.
- [x] Segundo adelanto y saldo contra entrega: se conserva tipo de comprobante, se descuenta adelanto y se exige cobrar el saldo completo al confirmar. Emitir el comprobante final.
- [x] Repetir la solicitud de un comprobante: conserva su identidad y no duplica la emisión (integración HTTP con Lucode Sandbox).
- [x] Descargar PDF, XML y CDR disponibles. Si un documento queda por verificar, consultar la misma identidad antes de cualquier reenvío (descarga manual y recuperación por integración HTTP).
- [x] Anular una venta previamente emitida y luego emitir nota de crédito vinculada desde Facturación SUNAT.
- [x] Para una boleta recién emitida que no fue otorgada al cliente, anular la venta, solicitar la baja de boleta en Sandbox e indicar motivo. Verificar ticket, consulta a estado ANULADO y bloqueo de una nota de crédito duplicada sobre la misma venta. Confirmar que la baja fiscal conserva los movimientos comerciales de la anulación (prueba manual e integración HTTP).
- [x] Aprobar una devolución parcial y emitir nota de crédito. Verificar que el importe corresponde a la devolución aprobada y que no se mueve caja o stock por segunda vez.
- [x] Cancelar una preforma con devolución de adelanto y emitir su nota de crédito. Probar también devoluciones de ventas definitivas con adelantos.
- [x] Crear despacho completo a partir de una venta emitida, manteniéndolo pendiente; emitir GRE con datos válidos de traslado, transporte propio o agencia.
- [x] Crear dos despachos de una venta de dos unidades. Emitir una GRE de una unidad para el primero y verificar que el segundo muestra una unidad disponible. Intentar trasladar dos unidades en el segundo y comprobar el rechazo; emitir por una unidad. Repetir la solicitud de la primera guía y comprobar que conserva su referencia y cantidades (prueba manual e integración HTTP).
- [x] Consultar una nota de crédito vinculada a factura o boleta por resultado incierto (integración HTTP con Lucode Sandbox).
- [ ] Comprobar visualmente el límite individual de remisión de un documento incierto en el panel fiscal.
- [x] Probar guía con ubigeo, peso, bultos o datos del transportista incompletos: la emisión se bloquea.
- [x] Administrador puede asignar, cambiar estado, reprogramar y registrar entrega con evidencia. Multifuncional no puede editar un despacho ni invocando la API directamente.
- [x] Registrar compra: aumenta stock y crea cuenta por pagar. Pagar parcialmente y completar el saldo; estados PENDIENTE, PAGADO_PARCIAL y PAGADO.
- [x] Reporte de ventas: comparar el período y sede con ventas efectivas; probar consulta, filtros, búsqueda y exportación. Ante fallo no debe mostrarse una tabla vacía como resultado válido.

## CMS, medios y despliegue de pruebas

- [x] Crear proyecto de prueba con una imagen en Portafolio Web. La URL devuelta pertenece a Cloudinary cuando el proveedor está configurado. Publicar y comprobar que aparece en el sitio público.
- [x] Cambiar un contenido del gestor web, guardar borrador, publicar y verificar la actualización del sitio. Probar revertir una versión.
- [x] Probar PDF, XML y CDR solo en el módulo fiscal; los archivos privados no se almacenan como medios públicos en Cloudinary.
- [ ] Antes de desplegar en Render, comprobar las migraciones aplicables y las variables de entorno, incluido CLOUDINARY_URL, orígenes CORS y configuración fiscal SANDBOX independiente de las credenciales de producción.
- [ ] En Vercel, comprobar que existen despliegues separados del ERP y del sitio público, con URLs correctas. Configurar el enlace del ERP al sitio público con su dominio de pruebas.
- [ ] Después del despliegue, repetir las pruebas críticas y ejecutar `npm run verify:integration` desde `sitio_web`.
- [x] Confirmar reporte de accesibilidad en los recorridos públicos, móvil y escritorio, y ambos temas.

## Puerta de calidad antes de publicar

- [x] Sin conflictos de merge y sin coincidencias de las credenciales locales en los archivos de texto revisados.
- [x] Build de producción de frontend administrativo y sitio público (ambos correctos, con advertencias de presupuesto CSS existentes).
- [x] Pruebas automatizadas de venta, adelanto, facturación, permisos de despacho y CMS (119 de backend, 31 del ERP y 9 del sitio público).
- [x] Prueba real de Lucode SANDBOX con PostgreSQL aislado, incluyendo emisión, conciliación, correcciones y guías.
- [x] Prueba efectiva de Cloudinary con medios de prueba (sin omitir el caso en vivo).
- [x] Contrato CMS local y sincronización de endpoints públicos (`npm run verify:integration`).
- [x] Accesibilidad automatizada del sitio público: 4 pruebas correctas en móvil y escritorio, con temas día y noche.
- [x] Ampliación fiscal: 114 pruebas relevantes del backend, incluida la integración real con Lucode y PostgreSQL aislado; 6 pruebas del frontend fiscal y build administrativo. Se verificaron la baja de una boleta no otorgada, la consulta hasta ANULADO, la prevención de una corrección duplicada y dos guías parciales sin exceso de cantidades.
- [x] Reintentos y pérdida de respuesta real de Sandbox: factura, boleta, nota de crédito y GRE recuperadas conservando identidad fiscal, sin nuevo envío y sin mutaciones comerciales.

## Evidencia de prueba manual local — 21/12/2026

Operaciones realizadas desde las pantallas del ERP en `localhost:4202`, con la base `ERPpoli` y Lucode Sandbox. Se contrastó la persistencia en PostgreSQL. El resultado de las demás casillas permanece pendiente de prueba manual completa.

| Escenario | Resultado observado |
|---|---|
| Venta ocasional sin DNI | B07A-4 aceptado por S/ 25.73; carrito sin identificación por S/ 720.44 bloqueado. |
| Factura a empresa | F937-2 aceptado, dos unidades por S/ 51.46. Factura sin RUC y con DNI bloqueada. |
| Boleta posterior y directa identificada | B07A-5 y B07A-8 aceptadas por S/ 25.73 cada una. |
| Regularización histórica | B07A-6 aceptado por S/ 27.40; operación 12/11/2026, emisión 21/12/2026, período 2026-11 pendiente de revisión. |
| Adelantos de empresa | PRE-2026-000008: F937-3 por S/ 20.00, F937-4 por S/ 10.00 y F937-5 por saldo S/ 21.46. El backend rechazó un pago final de S/ 10.00. |
| Correcciones con anticipos | FBAE-1, FBAE-2 y FBAE-3 aceptadas por S/ 21.46, S/ 10.00 y S/ 20.00, con total corregido S/ 51.46. |
| Adelanto y cancelación de persona natural | PRE-2026-000009, B07A-9 por S/ 10.00; devolución y B3EE-3 por S/ 10.00 aceptada. |
| Nota de crédito de devolución previa | DEV-2026-000001, B3EE-1 aceptada por S/ 27.40, importe igual al registrado en devolución. |
| Nota de crédito por anulación | B3EE-2 aceptada por S/ 25.73 vinculada a B07A-8. |
| Baja de boleta no otorgada | B07A-7, solicitada con motivo y confirmación. Lucode devolvió ticket; consulta posterior confirmó la baja. |
| Guías parciales | DESP-2026-000002 y DESP-2026-000003, T374-1 y T374-2 aceptadas por una unidad cada una, transporte propio y por agencia. El formulario bloqueó cantidad superior al saldo y datos incompletos. |
| Guía completa y estado de despacho | DESP-2026-000004 / T374-3 aceptada. Se asignó al empleado de prueba, se cambió a EN_CAMINO, FALLIDO y se reprogramó a PENDIENTE. |
| Producto inactivo y fracciones | AC-ARAN figuraba inactivo en Productos y no apareció al buscarlo en POS. PRE-2026-000010 conservó receptor, cantidad y 1/4 de plancha al reanudar; B07A-10 aceptada por S/ 22.25. |
| Devolución parcial nueva | DEV-2026-000002, una de dos unidades de F001-00000002. Aprobación y FBAE-4 aceptada por S/ 25.73; PostgreSQL registró un único movimiento de kardex para la devolución. |
| Evidencias | Descargas de PDF, XML y CDR de F937-2 completadas desde el historial. El proveedor identifica archivos de ejemplo en Sandbox. |
| Compras y cuentas por pagar | OC-2026-0002 recibida por S/ 20.00; pago de S/ 8.00, estado PAGADO_PARCIAL, luego pago de S/ 12.00, PAGADO con saldo cero. |
| Reporte de ventas | Nueve filas, S/ 1,671.38 en el período inicialmente consultado. Búsqueda F001-00000003 mostró una fila; exportación Excel completada. |
| Integridad | Las siete ventas manuales tenían una salida de kardex de tipo VENTA cada una, turno registrado y almacén de la sede correspondiente. Se conciliaron los pagos de las primeras seis ventas. Cero identidades fiscales duplicadas. Al finalizar había 26 registros fiscales aceptados en Sandbox, de los cuales cuatro precedían a la sesión. |
| CMS | Borrador v1 publicado; el aviso de solo texto no apareció. v2 recuperó el aviso vacío e inactivo. En v3 se publicó una portada temporal y el sitio público mostró el título exacto; se restauró v2 desde el historial, generando v4, y el sitio recuperó su título original. |

### Hallazgos iniciales y seguimiento

1. El ticket interno muestra «RUC: No configurado» aunque el indicador fiscal del POS muestra el RUC correcto de Sandbox. La configuración comercial/branding permanece vacía.
2. El resumen de venta muestra SUNAT PENDIENTE para una venta con comprobante aceptado. PostgreSQL confirma que `ventas.estado_sunat` permanece PENDIENTE mientras `documentos_fiscales.estado` es ACEPTADO. La vista comercial debe obtener el estado fiscal del registro correspondiente.
3. Nuevo despacho pide el UUID de la venta y dice copiarlo del detalle de venta. El modal de resumen no lo presenta; fue necesario consultarlo en la base.
4. El gestor web guardó y publicó el aviso de texto, pero el sitio no lo mostró. La publicación fue persistida y luego restaurada. La carga de imagen del portafolio no pudo completarse mediante la sesión de navegador; no se creó ningún proyecto.
5. Los documentos XML/CDR del Sandbox siguen siendo ejemplos de Lucode. La verificación real continúa pendiente.

### Verificación de las correcciones — 21/12/2026

| Escenario | Resultado observado |
|---|---|
| Resumen de venta y estado fiscal | F001-00000002 muestra ACEPTADO; B001-00000019 muestra ANULADO después de la baja fiscal. |
| Ticket interno | F001-00000002 muestra el RUC de Sandbox 20000000001, ambiente fiscal de pruebas y SUNAT ACEPTADO. |
| Identificador para despachos | El resumen de F001-00000002 presenta el UUID y el botón Copiar ID devuelve el valor exacto. |
| CMS, aviso de texto | El aviso de texto activo se publicó en v5 y apareció en el sitio público. Se restauró el contenido de v4 y el aviso desapareció. |
| Permisos de despacho | Se creó qa_local_permisos con ROLE_MULTIFUNCIONAL en la sede de prueba. Login correcto, PATCH de estado rechazado con HTTP 403 y cierre de sesión HTTP 204. La cuenta temporal fue retirada del listado. |
| Entrega con fotografía | DESP-2026-000004 bloqueó el guardado sin foto; posteriormente aceptó una imagen de prueba, quedó ENTREGADO y mostró la evidencia en un recurso blob de la sesión autenticada. |
| Devolución parcial de venta con adelanto | PRE-2026-000011 y F001-00000004 por S/ 51.46: adelanto F937-6 de S/ 20.00 y saldo F937-7 de S/ 31.46 aceptados. DEV-2026-000003 devolvió una de dos unidades; FBAE-5 aceptada por S/ 25.73. PostgreSQL confirmó las tres nuevas emisiones y un total de 29 documentos aceptados. |
| Evidencias e integridad fiscal | F937-2 conserva PDF (44 817 bytes), XML y CDR (7 573 bytes cada uno) en `evidencias_fiscales.contenido` de PostgreSQL, descargados desde el módulo fiscal. Consulta de las 29 emisiones de Sandbox: cero identidades fiscales duplicadas. |
| Cloudinary y portafolio | Imagen PNG cargada desde el ERP y almacenada en Cloudinary. Proyecto QA temporal Cloudinary publicado; el sitio público mostró el proyecto y la imagen cargó desde la URL del CDN. El proyecto se retiró mediante la acción Eliminar del ERP (despublicación). |
| Reportes | Filtro del 21/12/2026 en Sede Central Policalum: 4 operaciones, S/ 125.17 y neto S/ 106.09, exactamente iguales a la consulta de PostgreSQL. Al pausar el backend, apareció «No se pudo cargar el reporte» con opción Reintentar. Tras reactivar el backend, Reintentar recuperó las cifras exactas. |
| Accesibilidad y diseño responsivo | Complemento visual de la prueba automatizada previa: portada a 390 × 844 y 1366 × 768, temas claro y oscuro, menú móvil y control de tema funcionales; sin desbordamiento horizontal. |
| Pruebas posteriores a corrección | 36 pruebas de backend correctas, incluidas las 3 de medios CMS y la subida, descarga y eliminación real de imagen y video en Cloudinary; 21 pruebas del POS correctas y ambos builds correctos. |

### Pruebas manuales aún sin cerrar

- Rechazo por API de producto inactivo, validación específica de fracción obligatoria y exclusión de producto/servicio en la misma línea. Los casos correspondientes están cubiertos en pruebas automatizadas.
- Verificación visual del límite individual de remisión cuando existe un documento incierto. La recuperación de facturas, boletas, notas de crédito y GRE se verificó por HTTP real en un ERP aislado.
- Revisión visual completa de cada ruta y configuración de los servicios de despliegue remoto. La prueba automatizada de contraste cubrió los recorridos de la web; el portafolio, la portada y el CMS se comprobaron en local.

## Evidencia de idempotencia y recuperación — 21/12/2026

`LucodeSandboxIT` ejecutado contra Lucode Sandbox y PostgreSQL 16 aislado (`erppoli_it_recovery_87dbb0ac59f4`). El transporte de prueba descartó la respuesta HTTP 200 de Lucode después de un envío real, provocando `HttpTimeoutException` en el adaptador. El ERP persistió `INCIERTO`; se repitió la petición sin contactar de nuevo a Lucode y se consultó la identidad original mediante su API.

| Operación | Identidad reservada y recuperada | Estado final | Envíos por operación |
|---|---|---|---:|
| Factura final con adelanto | F2FJ-2 | ACEPTADO | 1 |
| Boleta ocasional | BG0M-4 | ACEPTADO | 1 |
| Nota de crédito de adelanto | B78Z-1 | ACEPTADO | 1 |
| GRE parcial | T5HO-1 | ACEPTADO | 1 |

Resultado de la integración: **21 envíos, 25 consultas, cuatro pérdidas de respuesta recuperadas, cero identidades duplicadas y cero documentos inciertos**. Se compararon todas las filas de `ventas`, `pagos_venta`, `turnos_caja`, `stock`, `kardex_movimientos` y `devoluciones` antes y después de cada POST fiscal, incluidos los rechazados y los reintentos. Ninguna operación fiscal alteró estas tablas. Las repeticiones conservaron el número de documentos y los correlativos; la baja de boleta también bloqueó una nota de crédito incompatible (HTTP 409).

La pérdida controlada representa un documento que llegó a Lucode. Si el proveedor nunca recibió la petición y no confirma la identidad, el ERP conserva `INCIERTO` y evita reenviar automáticamente. La decisión de recuperar una emisión realmente inexistente requiere confirmación del proveedor y un procedimiento de conciliación antes de operación productiva.

### Validación adicional del 22/12/2026

La GRE `T374-4` del despacho `DESP-2026-000005` se aceptó registrando destinatario identificado sin modificar la boleta ocasional original. El borrador `PRE-2026-000012` quedó conciliado con S/ 177 en facturas, S/ 177 en notas de crédito y caja neta cero. La devolución `DEV-2026-000004` quedó con nota `B3EE-5`, reembolso procesado por S/ 89 y un movimiento de kardex. La regularización `B07A-23` por S/ 60 conservó el total histórico. Integración Sandbox: 22 envíos, 26 consultas, cuatro pérdidas recuperadas y cero duplicados.

## Límites de esta entrega

La operación de producción de pruebas permanece en Sandbox. Antes de producción real se requieren la validación contable de regularizaciones y anticipos, verificación de los XML y CDR reales, la configuración fiscal definitiva y el tratamiento de operaciones tributarias adicionales, notas de débito y resúmenes o bajas aplicables. Los resultados inciertos, rechazados y con observaciones se validan por pruebas de contrato; cualquier escenario manual depende de las respuestas admitidas por el proveedor de pruebas. Las guías parciales deben probarse con cantidades y referencias reales de cada despacho.
