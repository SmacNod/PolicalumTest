# Facturación electrónica

El adaptador Lucode v3 permite preparar, emitir y consultar facturas y boletas en soles, pagadas al contado y con IGV del 18 %, notas de crédito por anulaciones o devoluciones aprobadas y guías de remisión remitente por venta y despacho. El resumen comercial y el registro fiscal permanecen separados. El ERP inicia con la emisión deshabilitada.

## Base de datos

Aplicar en orden `backend/sql/20261218_documentos_fiscales.sql`, `backend/sql/20261219_lucode.sql`, `backend/sql/20261220_adelantos_preforma.sql`, `backend/sql/20261221_anticipos_fiscales.sql` y `backend/sql/20261222_correcciones_anticipos.sql` en la base correspondiente. La segunda migración separa los registros por ambiente, conserva los anteriores como LEGADO y crea los correlativos fiscales independientes. Las ventas y sus series comerciales conservan sus propios registros.

## Configuración

Obtener el token de la organización en [sandbox.apisunat.pe](https://sandbox.apisunat.pe), módulo Organizaciones. Usar un RUC 20 registrado en esa organización y una base PostgreSQL aislada para pruebas.

Configuración externa de Spring Boot, ejemplo con identificadores de sede ilustrativos que deben sustituirse por los reales:

```yaml
app:
  facturacion:
    habilitada: true
    proveedor: lucode
    emisores:
      "00000000-0000-4000-8000-000000000001":
        ruc: "${LUCODE_RUC}"
        razon-social: "${LUCODE_RAZON_SOCIAL}"
        direccion-fiscal: "${LUCODE_DIRECCION_FISCAL}"
        ubigeo: "${LUCODE_UBIGEO}"
    lucode:
      ambiente: SANDBOX
      ruc: "${LUCODE_RUC}"
      token: "${LUCODE_TOKEN}"
      timeout-segundos: 30
      anticipos-produccion-validada: false
      sedes:
        "00000000-0000-4000-8000-000000000001":
          anexo: "0000"
          factura:
            codigo: F001
            ultimo-correlativo: 0
          boleta:
            codigo: B001
            ultimo-correlativo: 0
          nota-factura:
            codigo: FC01
            ultimo-correlativo: 0
          nota-boleta:
            codigo: BC01
            ultimo-correlativo: 0
          guia:
            codigo: T001
            ultimo-correlativo: 0
```

Registrar ambas sedes con sus UUID, códigos de establecimiento y series fiscales válidos y distintos. Los códigos de ejemplo representan series de prueba y deben ajustarse a cada emisor. El último correlativo inicial debe coincidir con el último utilizado en ese ambiente. Reservarlo se realiza en la transacción que registra el documento, antes de la comunicación externa. El token es un secreto, se entrega al proceso backend mediante variables de entorno.

El modo SANDBOX comunica exclusivamente con el dominio de pruebas, y el perfil `prod` impide utilizar ese ambiente. La configuración PRODUCCION utiliza el dominio productivo documentado y debe acompañarse de la validación tributaria y contractual correspondiente. Las consultas y descargas están limitadas al ambiente seleccionado.

## Operación

- GET `/api/v1/facturacion-electronica/panel` informa si la emisión está habilitada y muestra ventas locales e historial fiscal por sede.
- POST `/api/v1/facturacion-electronica/emitir` recibe `ventaId`. Mientras falte el proveedor devuelve 503. Cuando esté habilitado, registra un UUID, la serie, el número y los datos de la solicitud antes de llamar a POST `/api/v3/documents`.
- POST `/api/v1/facturacion-electronica/notas-credito/emitir` requiere administrador, una venta anulada o devolución aprobada y un documento fiscal original aceptado. Utiliza los códigos 01 o 07 respectivamente y POST `/api/v3/documents`. La solicitud se vincula a la operación comercial y limita el importe acumulado según el comprobante original.
- POST `/api/v1/facturacion-electronica/guias-remision/emitir` requiere administrador, despacho pendiente, comprobante original aceptado y datos adicionales de traslado. Usa POST `/api/v3/dispatches`. La guía incluye bienes y cuando falta un estado explícito en la respuesta conserva el resultado incierto.
- POST `/api/v1/facturacion-electronica/{id}/consultar` utiliza POST `/api/v3/status` con el tipo, serie y número ya registrados. Ante duplicados, cortes o errores HTTP se conserva el estado incierto y se evita repetir el envío. La consulta también permite recuperar evidencias de un comprobante que ya obtuvo un resultado.
- GET `/api/v1/facturacion-electronica/{id}/evidencias/{formato}` devuelve archivos originales almacenados a partir de respuestas reales.

El hash devuelto por Lucode y los archivos de evidencia se conservan en el registro fiscal. El adaptador valida el origen HTTPS de los archivos y limita el tamaño descargado. Los documentos de pruebas aparecen identificados en el ERP.

Los multifuncionales con permiso de lectura y creación de ventas pueden emitir facturas y boletas de su sede. El administrador conserva el acceso general. El backend continúa aplicando permisos de facturación explícitos y restricciones de sede.

## Alcance verificado y pendientes

Los cálculos de nuevas ventas y preformas redondean el neto de cada línea a dos decimales y obtienen el IGV como diferencia respecto al precio total cobrado. Para ventas históricas, el servicio comprueba primero que la cabecera coincida con el detalle original y que sus importes correspondan al cálculo vigente o al cálculo anterior de cuatro decimales. Después registra el desglose conciliado en la copia fiscal, conservando el total cobrado, los importes comerciales históricos, caja y movimientos de inventario. Diferencias ajenas a ese redondeo requieren revisión manual.

Lucode requiere tipo, serie y correlativo en la consulta de estado. La documentación de emisión simple especifica los importes y valores unitarios; el adaptador convierte el precio comercial con IGV a valor unitario neto y exige conciliación con el total de la venta. En operaciones nacionales habituales en soles, una boleta hasta S/ 700 admite comprador ocasional sin identificación, salvo solicitud de identificación u otras obligaciones específicas. Por encima de S/ 700 exige identificación y nombre. El adaptador utiliza exclusivamente en el JSON los datos de consumidor ocasional documentados por [Lucode](https://docs.apisunat.pe/facturacion/boleta-de-venta/boleta-sin-dni); el registro comercial conserva la ausencia del documento real.

El POS ofrece emisión al cobrar o emisión posterior dentro de la fecha de la operación. Primero confirma la venta comercial; si se eligió emisión directa, solicita el comprobante mediante el servicio fiscal existente, que reserva una identidad de manera idempotente. Según el artículo 5 del [Reglamento de Comprobantes de Pago](https://www.sunat.gob.pe/legislacion/comprob/regla/capituloI.pdf), en ventas de bienes muebles la oportunidad de emisión y otorgamiento ocurre con la entrega o el pago, lo que suceda primero. En anticipos se considera la fecha del pago. Dado que la API actual de Lucode genera y envía en una sola llamada, el flujo ordinario permite solicitar la emisión durante la fecha fiscal de la venta o del adelanto en Lima. Las operaciones de fechas anteriores, futuras o desconocidas permanecen visibles en el panel, identificadas para revisión contable; no se genera un comprobante con fecha falsa ni se pierde la operación comercial. Las marcas temporales se interpretan en la zona de registro del servidor y se convierten a Lima, de acuerdo con el almacenamiento local existente. Si la base se traslada entre zonas, debe confirmarse primero la zona histórica.

La remisión de un documento ya emitido tiene un plazo distinto. Para factura electrónica son tres días calendario siguientes a la fecha de emisión según las [Resoluciones 000003-2023](https://www.sunat.gob.pe/legislacion/superin/2023/000003-2023.pdf) y [000048-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000048-2026.pdf). La [Resolución 114-2019](https://www.sunat.gob.pe/legislacion/superin/2019/114-2019.pdf) establece cinco días calendario siguientes para enviar una boleta individual y el resumen diario permite remisión hasta el séptimo día conforme a [SUNAT](https://orientacion.sunat.gob.pe/04-resumen-diario-boleta-de-venta-electronica). El ERP muestra los límites de remisión individual como referencia para comprobantes de resultado incierto. La consulta de un documento reservado sigue disponible después del plazo, porque consulta su estado sin volverlo a emitir. El administrador puede regularizar ventas y adelantos vencidos mediante los endpoints `/regularizar` y `/anticipos/regularizar`, indicando un motivo. La fecha original y el período tributario se conservan en la copia fiscal JSON, junto con el estado contable PENDIENTE. La fecha de emisión enviada a Lucode es la fecha actual en Lima. La regularización reutiliza el control de duplicados, la numeración y la consulta de resultados inciertos. Conforme al [Informe 110-2011-SUNAT](https://www.sunat.gob.pe/legislacion/oficios/2011/informe-oficios/i110-2011.pdf), la emisión tardía no elimina la obligación tributaria del período original. El contador debe analizar el registro y la declaración original, incluyendo una eventual rectificación y sanciones. El ERP deja constancia de la revisión pendiente; el resumen diario y la resolución contable siguen pendientes.

La [Resolución 000143-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000143-2026.pdf) desplazó la vigencia general de la 000048-2026 al 1 de enero de 2027. La nueva referencia de tres días se aplica a los documentos específicamente contemplados por esa norma, mientras que la regla de tres días para facturas ya existe desde 2023. No se extrapola ese plazo al envío individual de boletas.

El 20/12/2026 se consultaron directamente `BTDJ-4` y `BTDJ-5` mediante `/api/v3/status` en Lucode Sandbox. Ambas solicitudes fueron aceptadas por la API y devolvieron exactamente el mismo XML, con ID `FF01-2742` y SHA-256 `AA977D908DDA0DD040D89011C40FF547151B0628FB14AAF9A0C66F0702D99633`. La [documentación de Lucode](https://docs.apisunat.pe/configuracion-api) confirma que ese ambiente simula los flujos sin comunicación real con SUNAT; no documenta que todos los XML deban ser fijos. Las evidencias de prueba conservan su etiqueta y aviso de inconsistencia. En modo productivo, antes de confirmar la aceptación, el adaptador verifica tipo, serie/correlativo, fecha y RUC emisor del XML y deja la emisión por verificar si el archivo no corresponde. Esta comprobación de identidad no sustituye la validación de firma digital ni la comparación integral de datos fiscales.

Las notas de crédito se solicitan desde operaciones comerciales autorizadas. La decisión contable entre baja y nota de crédito y sus plazos permanece sujeta a la normativa aplicable y al contador. Para el traslado por agencia o propio, el formulario solicita peso, bultos, ubigeos e identificación del transportista o conductor. La GRE incluye la hora de emisión de Lima. Lucode exige un código interno opcional de menos de 30 caracteres en los ítems de guía; el ERP conserva el SKU completo en su registro y omite ese campo si supera el límite. La versión actual admite un despacho completo por venta; los despachos parciales necesitan registrar el detalle de bienes por orden. Otros motivos de traslado requieren flujos específicos.

Permanecen fuera del flujo actual los créditos, operaciones no gravadas, documentos en otras monedas y las modalidades de baja. La emisión de anticipos al contado se describe más abajo. Izipay es independiente.

Fuentes oficiales: [Configuración v3](https://docs.apisunat.pe/configuracion-api), [Factura simple](https://docs.apisunat.pe/facturacion/factura-electronica/factura-simple), [Boleta simple](https://docs.apisunat.pe/facturacion/boleta-de-venta/boleta-simple-18), [Factura por establecimiento](https://docs.apisunat.pe/facturacion/factura-electronica/factura-con-anexo), [Consulta de estado](https://docs.apisunat.pe/consultar-estado), [Nota de anulación](https://docs.apisunat.pe/facturacion/nota-de-credito/anulacion-de-la-operacion.md), [Nota por devolución](https://docs.apisunat.pe/facturacion/nota-de-credito/devolucion-por-item.md), [GRE privada](https://docs.apisunat.pe/guias-de-remision/guias-de-remision-remitente/remitente), [GRE pública](https://docs.apisunat.pe/guias-de-remision/guias-de-remision-remitente/remitente-1.md).


## Adelantos comerciales y cobro contra entrega

El adelanto se registra en una preforma abierta por un importe inferior al saldo, con cliente identificado y tipo de comprobante elegido desde el primer cobro. Se conserva su operación única, método, referencia, fecha y turno de caja original. La preforma financiada no vence ni admite edición o eliminación. El cierre comercial exige cobrar todo el saldo; conserva los precios acordados y genera una sola venta y sus movimientos de stock. No existe saldo a crédito después de confirmar. Una cancelación con adelantos requiere administrador, motivo y registro de la devolución por los métodos originales.

La migración de adelantos conserva los pagos históricos. Los pagos de preforma aún sin venta se contabilizan en el turno que los recibió y se vinculan a la venta al confirmarla; así no se repite el ingreso al cobrar el saldo. El adelanto no reserva inventario.

El tratamiento fiscal del adelanto es independiente del cierre comercial. SUNAT exige comprobante por cada pago parcial recibido antes de la entrega ([Reglamento de Comprobantes de Pago, artículo 5](https://www.sunat.gob.pe/legislacion/comprob/regla/capituloI.pdf)).

### Emisión fiscal de anticipos y regularización

- Desde el panel fiscal se emite el comprobante de cada pago (POST `/api/v1/facturacion-electronica/anticipos/emitir`, cuerpo `{ "pagoId": "UUID" }`). Se usa el tipo acordado (factura o boleta), la operación SUNAT 0104 y el importe recibido, con IGV del 18 %. Se conservan la identidad fiscal y los datos de ese pago antes de contactar al proveedor.
- Al cerrar la venta, el comprobante final utiliza la operación 0101, las líneas completas de la venta y referencias `anticipos` con tipo, serie, correlativo y monto bruto de cada anticipo aceptado. El importe fiscal del documento final es el saldo; se omiten cuotas. Los anticipos comparten la serie y contador fiscal del tipo de comprobante. Una respuesta incierta requiere consulta por identidad antes de emitir el cierre.
- Una preforma cancelada con dinero devuelto permite una nota de crédito por anticipo aceptado (POST `/api/v1/facturacion-electronica/anticipos/notas-credito/emitir`). Las correcciones de ventas finalizadas con anticipos están implementadas como una operación conjunta de notas de crédito vinculadas a cada comprobante original. El sandbox permite probar la distribución; el tratamiento fiscal definitivo requiere la confirmación del contador y Lucode antes de habilitar producción.
- El [contrato oficial de Lucode](https://docs.apisunat.pe/facturacion/factura-electronica/factura-con-anticipos) documenta referencias de anticipos para factura. Se verificó en SANDBOX que las solicitudes de factura y boleta, con adelanto y regularización al contado, reciben HTTP 200 y estado ACEPTADO. Sin embargo, los XML de la prueba contienen un documento de ejemplo fijo y no los valores solicitados. Antes de activar anticipos productivos, confirmar con Lucode los XML UBL y CDR reales para cada tipo, en particular los anticipos de boleta. La propiedad externa `app.facturacion.lucode.anticipos-produccion-validada` habilita esos flujos en producción después de esa validación. Los documentos SANDBOX carecen de validez tributaria.

### Datos necesarios para la prueba integral desde el ERP

Configura de forma externa el token de la organización, el RUC 20 y la razón social de pruebas, la dirección fiscal y su ubigeo real de prueba, los UUID de las sedes, sus anexos y las series de factura, boleta, notas y guía con los últimos correlativos usados en sandbox. Los receptores y los productos se eligen del catálogo del ERP de prueba. Se usa una base aislada y se aplican las migraciones en orden. Los identificadores utilizados en las pruebas directas de la API son series independientes de las series a configurar en el ERP.


### Prueba integral con el sandbox real

La prueba voluntaria [LucodeSandboxIT](../src/test/java/com/policalum/erp/LucodeSandboxIT.java) inicia el ERP Spring Boot en un puerto local, aplica las migraciones a una base PostgreSQL aislada `erppoli_it_*` y utiliza el adaptador Lucode real. Genera UUID de sedes, series fiscales independientes para cada ejecución y usuarios temporales; usa login y las API REST comerciales y fiscales. Verifica cobros, stock, kardex, emisión, no duplicación y recuperación de evidencias mediante consultas. Las series fiscales de prueba son independientes de la numeración comercial.

Para repetirla, exportar en el entorno local las variables `LUCODE_TOKEN`, `LUCODE_RUC`, `LUCODE_RAZON_SOCIAL`, `LUCODE_DIRECCION_FISCAL`, `LUCODE_UBIGEO`, `LUCODE_ANEXO_1`, `LUCODE_ANEXO_2`, `LUCODE_DIRECCION_SEDE_1`, `LUCODE_DIRECCION_SEDE_2`, `POLICALUM_IT_DB_URL` y habilitar explícitamente `POLICALUM_LUCODE_SANDBOX_IT=true`. Requiere una base desechable local cuyo nombre comienza por `erppoli_it_`. Ejecutar `mvn -Dtest=LucodeSandboxIT test` desde backend. Nunca utilizar credenciales productivas ni la base habitual para esta prueba.

La prueba distingue la aceptación informada por la API de la identidad contenida en el XML descargado. El sandbox puede retornar documentos de ejemplo, por lo que un XML distinto al solicitado no constituye validación fiscal del UBL. Los resultados se anuncian en el log con el prefijo `LUCODE_SANDBOX_RESULTADO`.

Ejecución integral validada el 19/12/2026, mediante las API REST del ERP contra el sandbox real, en PostgreSQL 16 aislado:

| Sede de prueba | Operación | Identidad fiscal | Estado informado |
|---|---|---|---|
| Quintana (anexo 0000) | Factura de anticipo | FHQF-1 | ACEPTADO |
| Quintana (anexo 0000) | Factura final | FHQF-2 | ACEPTADO |
| Chicago (anexo 0001) | Boleta de anticipo | BGJG-1 | ACEPTADO |
| Chicago (anexo 0001) | Boleta final | BGJG-2 | ACEPTADO |
| Chicago (anexo 0001) | Boleta de otro anticipo devuelto | BGJG-3 | ACEPTADO |
| Chicago (anexo 0001) | Nota de crédito del anticipo devuelto | B4W4-1 | ACEPTADO |
| Quintana (anexo 0000) | Guía de remisión remitente | TV4T-1 | ACEPTADO |

Los dos cierres comerciales cuadraron S/ 236.00: S/ 118.00 de anticipo en el primer turno y S/ 118.00 de saldo en el segundo. Cada venta generó una sola salida de kardex; la devolución del tercer anticipo dejó el efectivo de su turno en cero neto y el stock intacto. Se verificó la consulta de cada documento y la descarga de sus evidencias. Los siete XML devueltos por el sandbox identificaron el comprobante fijo de ejemplo FF01-2742. La aceptación de API y el flujo ERP quedaron probados; falta verificar con Lucode el XML/CDR correspondiente a los datos emitidos antes de producción.


### Correcciones de una venta finalizada con anticipos

GET del panel identifica anulaciones y devoluciones aprobadas con anticipos. POST `/api/v1/facturacion-electronica/correcciones-anticipos/emitir` recibe `ventaId` y el `devolucionId` para devoluciones individuales; al anular una venta se omite este último. La corrección distribuye el monto aprobado en el saldo fiscal final y, cuando se agota, en los comprobantes de adelanto originales. Los importes de notas aceptadas se acumulan por origen y jamás pueden superar el importe de cada documento. El ERP registra cada nota con su original, no descuenta caja ni stock por segunda vez, y permite continuar tras consultar un resultado incierto sin volver a emitirlo.

La distribución y los motivos 01 (anulación), 07 (devolución por ítem sobre el saldo final) y 09 (disminución del importe aplicado del anticipo) se prueban en sandbox. Ejemplo: una venta de S/ 236, un adelanto de S/ 177 y saldo de S/ 59. Una devolución de S/ 118 requiere dos notas de S/ 59; la segunda devolución de S/ 118 consume el resto del anticipo. Esto es una política de asignación propuesta para pruebas, cuyo XML/CDR real y tratamiento normativo deben confirmarse con Lucode y el contador. La propiedad externa `app.facturacion.correcciones-anticipos-produccion-validada` permanece desactivada hasta obtener esa confirmación. Las correcciones pendientes o rechazadas se mantienen vinculadas al documento y se muestran como pendientes de resolución.

### Semilla manual local

`backend/sql/pruebas/semilla_devoluciones.sql` agrega un catálogo QA de 60 productos gravados, clientes de factura/boleta y stock inicial con kardex de ajuste en la base local indicada explícitamente. Los productos QA se ocultan al sitio web público y se mantienen disponibles para las ventas administrativas. La semilla no genera comprobantes ni ventas simuladas.

Validación real de las correcciones en sandbox, 19/12/2026:

| Operación | Comprobante | Importe | Estado informado |
|---|---|---:|---|
| Devolución parcial de boleta con anticipo, saldo final | BGK4-2 | S/ 59.00 | ACEPTADO |
| La misma devolución, parte del anticipo | BGK4-3 | S/ 59.00 | ACEPTADO |
| Segunda devolución, saldo del anticipo | BGK4-4 | S/ 118.00 | ACEPTADO |
| Anulación total de factura, saldo final | FN1K-1 | S/ 59.00 | ACEPTADO |
| Anulación total de factura, anticipo | FN1K-2 | S/ 177.00 | ACEPTADO |

Cada venta ascendió a S/ 236.00. Se verificaron las sumas, la repetición idempotente de la corrección, los movimientos comerciales y la consulta de evidencias. Los XML sandbox nuevamente retornaron FF01-2742, por lo que la política fiscal de distribución sigue pendiente de confirmación de producción.

Para pruebas manuales, el archivo ignorado `backend/.env` admite `SPRING_APPLICATION_JSON` para configurar el emisor y las series de la sede existente y `APP_FACTURACION_LUCODE_TOKEN` para el token. `backend/scripts/iniciar-sandbox-local.ps1` carga ese entorno y arranca el backend local. Ejemplo con el catálogo de prueba: dos unidades de QA-FISCAL-001 a S/ 25.73, anticipo de S/ 30.00, saldo de S/ 21.46 y posterior devolución de una unidad. Se emitirán notas sobre saldo final y anticipo por S/ 21.46 y S/ 4.27, respectivamente, en el modo de prueba.

### Indicador fiscal del POS

`GET /api/v1/facturacion-electronica/estado-pos?sedeId=<uuid>` requiere autenticación, permiso de lectura fiscal y acceso a la sede. Devuelve `sedeId` (UUID), `ruc` (cadena o nulo), `ambiente` (cadena o nulo), `estado` y `mensaje` (cadenas).

| Estado | Significado |
|---|---|
| `CONFIGURADO` | Emisor, infraestructura y series de factura y boleta configurados para el proveedor y ambiente. |
| `SIN_EMISOR` | No existe emisor fiscal configurado para la sede. |
| `NO_DISPONIBLE` | La infraestructura fiscal no está disponible o la configuración es incompleta. |

El indicador describe la disponibilidad de la configuración fiscal. La aceptación de un comprobante se determina mediante la respuesta del proveedor durante su emisión o consulta. El POS conserva el último RUC confirmado únicamente para la misma sede si la consulta falla y lo identifica como desactualizado.

Para conectar Angular con el backend sandbox local, desde `frontend` ejecutar `npm start -- --configuration local`. La configuración de desarrollo habitual apunta a Render. El perfil local utiliza el backend `http://localhost:8080` y requiere iniciar sesión con un usuario de la base local.
