# Facturación electrónica

La emisión permanece deshabilitada hasta instalar y configurar un proveedor real. El resumen del dashboard consulta ventas comerciales y el historial fiscal consulta documentos registrados en la estructura fiscal independiente.

## Base de datos

Aplicar `backend/sql/20261218_documentos_fiscales.sql` antes de habilitar la integración. La migración es aditiva. La migración histórica del piloto se conserva como antecedente exclusivo de la base de pruebas aislada.

## Configuración

El proveedor pendiente es el único disponible actualmente. Configuración externa de Spring Boot:

```yaml
app:
  facturacion:
    habilitada: false
    proveedor: pendiente
    emisores: {}
```

Cada entrada de emisores se identifica por el UUID de la sede e incluye `ruc`, `razon-social`, `direccion-fiscal` y `ubigeo`. El RUC admite 10 y 20 y se valida mediante el dígito verificador local.

El adaptador futuro implementará `SunatFacturacionClient` y se seleccionará explícitamente mediante `app.facturacion.proveedor`. Deberá validar la disponibilidad de sus credenciales y devolver los identificadores, numeración, estados y archivos originales del proveedor.

## Operación

- GET `/api/v1/facturacion-electronica/panel` informa si la emisión está habilitada y muestra ventas locales e historial fiscal por sede.
- POST `/api/v1/facturacion-electronica/emitir` recibe `ventaId`. Mientras falte el proveedor devuelve 503. Cuando esté habilitado, registra un UUID único y los datos de la solicitud antes del contacto externo.
- POST `/api/v1/facturacion-electronica/{id}/consultar` recupera un resultado incierto usando el proveedor original. La emisión se conserva con su identidad interna durante la consulta.
- GET `/api/v1/facturacion-electronica/{id}/evidencias/{formato}` devuelve archivos originales almacenados a partir de respuestas reales.

El contrato REST definitivo, los formatos de transporte, los límites de espera y las políticas de reintentos requieren documentación del proveedor. También quedan pendientes la numeración, identificación del receptor en boletas, notas, GRE, créditos, adelantos, descuentos, moneda extranjera, catálogos y plazos fiscales. Izipay es una integración independiente.
