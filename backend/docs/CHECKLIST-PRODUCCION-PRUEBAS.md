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

- [ ] Caja y sede seleccionadas: las operaciones se registran en el turno y almacén correspondientes.
- [ ] POS con producto inactivo: no aparece como opción de venta. El backend rechaza su uso directo.
- [ ] Borrador POS: producto o servicio por línea; un producto fraccionable requiere su propia fracción. Guardar y reanudar el borrador conserva cantidades, receptor y total.
- [ ] Factura a una empresa con RUC en POS, opción Emitir al cobrar: aparece en el historial de Facturación SUNAT con serie, monto y estado del proveedor.
- [ ] Factura con DNI o sin RUC: el ERP impide el flujo de factura.
- [ ] Boleta sin documento hasta S/ 700: comprador ocasional permitido para la operación habitual. Una boleta superior a S/ 700 requiere identificación.
- [ ] Boleta al contado con cliente DNI: emisión directa y total correcto.
- [ ] Emisión posterior: cobrar con Emitir después y emitir en Facturación SUNAT el mismo día.
- [ ] Emisión extemporánea: como administrador, elegir operación vencida e indicar motivo. Se conserva fecha original, período tributario y total; fecha fiscal actual y revisión contable pendiente.
- [ ] Venta histórica por barra o con redondeo: por ejemplo T001-00000003, S/ 27.40. La unidad fiscal y los importes concilian sin modificar el cobro registrado.
- [ ] Adelanto de persona identificada: registrar boleta de adelanto. Para empresa con RUC, seleccionar factura. Emitir el adelanto en Facturación SUNAT.
- [ ] Segundo adelanto y saldo contra entrega: se conserva tipo de comprobante, se descuenta adelanto y se exige cobrar el saldo completo al confirmar. Emitir el comprobante final.
- [ ] Repetir la solicitud de un comprobante: conserva su identidad y no duplica la emisión.
- [ ] Descargar PDF, XML y CDR disponibles. Si un documento queda por verificar, consultar la misma identidad antes de cualquier reenvío.
- [ ] Anular una venta previamente emitida y luego emitir nota de crédito vinculada desde Facturación SUNAT.
- [ ] Aprobar una devolución parcial y emitir nota de crédito. Verificar que el importe corresponde a la devolución aprobada y que no se mueve caja o stock por segunda vez.
- [ ] Cancelar una preforma con devolución de adelanto y emitir su nota de crédito. Probar también devoluciones de ventas definitivas con adelantos.
- [ ] Crear despacho completo a partir de una venta emitida, manteniéndolo pendiente; emitir GRE con datos válidos de traslado, transporte propio o agencia.
- [ ] Probar guía con ubigeo, peso, bultos o datos del transportista incompletos: la emisión se bloquea.
- [ ] Administrador puede asignar, cambiar estado, reprogramar y registrar entrega con evidencia. Multifuncional no puede editar un despacho ni invocando la API directamente.
- [ ] Registrar compra: aumenta stock y crea cuenta por pagar. Pagar parcialmente y completar el saldo; estados PENDIENTE, PAGADO_PARCIAL y PAGADO.
- [ ] Reporte de ventas: comparar el período y sede con ventas efectivas; probar consulta, filtros, búsqueda y exportación. Ante fallo no debe mostrarse una tabla vacía como resultado válido.

## CMS, medios y despliegue de pruebas

- [ ] Crear proyecto de prueba con una imagen en Portafolio Web. La URL devuelta pertenece a Cloudinary cuando el proveedor está configurado. Publicar y comprobar que aparece en el sitio público.
- [ ] Cambiar un contenido del gestor web, guardar borrador, publicar y verificar la actualización del sitio. Probar revertir una versión.
- [ ] Probar PDF, XML y CDR solo en el módulo fiscal; los archivos privados no se almacenan como medios públicos en Cloudinary.
- [ ] Antes de desplegar en Render, comprobar las migraciones aplicables y las variables de entorno, incluido CLOUDINARY_URL, orígenes CORS y configuración fiscal SANDBOX independiente de las credenciales de producción.
- [ ] En Vercel, comprobar que existen despliegues separados del ERP y del sitio público, con URLs correctas. Configurar el enlace del ERP al sitio público con su dominio de pruebas.
- [ ] Después del despliegue, repetir las pruebas críticas y ejecutar `npm run verify:integration` desde `sitio_web`.
- [ ] Confirmar reporte de accesibilidad en los recorridos públicos, móvil y escritorio, y ambos temas.

## Puerta de calidad antes de publicar

- [x] Sin conflictos de merge y sin coincidencias de las credenciales locales en los archivos de texto revisados.
- [x] Build de producción de frontend administrativo y sitio público (ambos correctos, con advertencias de presupuesto CSS existentes).
- [x] Pruebas automatizadas de venta, adelanto, facturación, permisos de despacho y CMS (119 de backend, 31 del ERP y 9 del sitio público).
- [x] Prueba real de Lucode SANDBOX con PostgreSQL aislado, incluyendo emisión, conciliación, correcciones y guías.
- [x] Prueba efectiva de Cloudinary con medios de prueba (sin omitir el caso en vivo).
- [x] Contrato CMS local y sincronización de endpoints públicos (`npm run verify:integration`).
- [x] Accesibilidad automatizada del sitio público: 4 pruebas correctas en móvil y escritorio, con temas día y noche.

## Límites de esta entrega

La operación de producción de pruebas permanece en Sandbox. Antes de producción real se requieren la validación contable de regularizaciones y anticipos, verificación de los XML y CDR reales, la configuración fiscal definitiva y el tratamiento de operaciones tributarias adicionales, notas de débito y despachos parciales. Los resultados inciertos, rechazados y con observaciones se validan por pruebas de contrato; cualquier escenario manual depende de las respuestas admitidas por el proveedor de pruebas.
