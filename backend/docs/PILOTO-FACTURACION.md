# Piloto interno de facturación

El piloto usa una base PostgreSQL aislada con ventas y receptores ficticios. Los PDF, XML y constancias son muestras de software sin validez tributaria. Los XML de prueba tienen un formato interno claramente marcado. La versión fiscal se obtendrá del proveedor cuando se valide el contrato.

1. Aplica `backend/sql/20261217_facturacion_piloto.sql` después de inicializar el esquema de la base de pruebas. Conserva las tablas de ventas, caja e inventario.
2. Inicia el backend local con `SPRING_PROFILES_ACTIVE=fiscal-piloto` y la configuración habitual de conexión apuntando a la base de pruebas. El perfil `prod` deshabilita el simulador incluso si ambos perfiles están activos.
3. En la configuración local de Spring, define un emisor ficticio por UUID de sede. Para cambiar el escenario o RUC, usa nuevas ventas ficticias. El primer intento guarda su configuración como un registro histórico.

```yaml
app:
  facturacion:
    piloto:
      emisores:
        "00000000-0000-0000-0000-000000000001":
          ruc: "10000000000"
          razon-social: "Emisor ficticio de pruebas"
```

Inicia el ERP desde `frontend` con `npm start -- --configuration fiscal-piloto`. Esta configuración usa el backend local en el puerto 8080. Entra como administrador, registra una venta ficticia pagada de factura o boleta y abre **Facturación electrónica**. Selecciona una sede, la venta y el escenario de prueba.

- `GET /api/v1/facturacion-electronica/panel?sedeId=...` lista emisores autorizados, totales, historial y, para una sede seleccionada, ventas candidatas.
- `POST /api/v1/facturacion-electronica/emitir` recibe `ventaId` y `escenario` (ACEPTACION, OBSERVACION, RECHAZO o RESPUESTA_PERDIDA). Repetir la misma venta devuelve su documento existente. La identidad interna es el UUID del documento. La referencia visible empieza por PRUEBA y no usa correlativos fiscales.
- `POST /api/v1/facturacion-electronica/{id}/consultar` reconciliará el resultado de un envío incierto. El simulador reproduce una aceptación recuperada solo para el escenario de pérdida de respuesta.
- `GET /api/v1/facturacion-electronica/{id}/evidencias/{formato}` descarga PDF, XML o CDR según el estado, tras verificar los permisos.
- El administrador puede operar el piloto. La API permite delegar a un multifuncional las acciones `leer` y `emitir` del módulo `facturacion-electronica`, siempre en su sede asignada. La navegación del ERP mantiene el acceso administrativo existente.

Prueba al menos una boleta aceptada, una factura observada, un rechazo y una pérdida de respuesta. Consulta el documento incierto y descarga las evidencias simuladas. Compara los pagos de la venta, caja, stock y kardex antes y después. Prueba repetir la solicitud usando el mismo ID de venta y verifica que se mantiene el mismo ID de comprobante.

La emisión real requiere un adaptador validado con el proveedor, numeración y datos fiscales confirmados, configuración de producción, práctica de restauración y pruebas de contingencia. Mantener las notas y la GRE como entregas posteriores a la validación de sus reglas.
