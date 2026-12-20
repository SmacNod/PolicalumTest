# Sitio web POLICALUM

El sitio público Angular usa datos mock por defecto. Las fixtures están en `src/app/core/portal.mock.ts` y representan únicamente operaciones públicas compatibles con el contrato local `../backend/docs/openapi.json`. No se consulta Render, el ERP ni PostgreSQL durante el desarrollo normal.

## Comandos

```powershell
npm install
npm start
npm run build
npm test -- --watch=false
```

El servidor local usa el puerto `4201`. El build genera `dist/sitio`.

## Configuración de datos

`src/environments/environment.ts` define:

- `apiMode: 'mock'`: comportamiento predeterminado y seguro para desarrollo.
- `apiUrl: ''`: el navegador resuelve las rutas públicas localmente y `portalMockInterceptor` responde sin red.

El interceptor solo simula rutas públicas del sitio. Las respuestas contienen datos sintéticos identificables como desarrollo. No representan inventario, precios, sedes, stock ni reglas fiscales reales.

Para una integración futura, el destino debe ser un BFF separado del ERP. El BFF debe exponer solo contratos web, custodiar credenciales y adaptarse al contrato OpenAPI del ERP del lado servidor. El frontend puede usar un `apiUrl` de BFF y `apiMode: 'real'` en una configuración de despliegue explícita; nunca se deben incluir tokens, claves Izipay, credenciales SUNAT ni conexiones PostgreSQL en Angular.

La integración real permanece fuera de este perfil local. No activar Izipay, facturación electrónica, venta, reserva de stock o despacho con datos reales sin contratos aprobados y autorización de Matias/contador.

## Alcance actual

La base existente conserva inicio, catálogo, ficha, carrito, cotización, servicios, portafolio y páginas legales. El mock cubre empresa, sedes, categorías, catálogo, detalle, ofertas, destacados, servicios, portafolio vacío, formato/vista/registro de cotización, contacto, pedido informativo, CMS y PDF sintético.

### Catálogo visual y configuración

La web usa el identificador del SKU para consultar el detalle y para agregar la selección al carrito. La respuesta pública actual de Policalum sigue siendo compatible. Cada registro que llega sin familia se presenta como ficha individual y sus cortes publicados siguen disponibles.

El contrato web admite estos datos opcionales del ERP.

| Campo | Uso |
| --- | --- |
| `familia` | Identificador estable, nombre y, si se publican, referencia, descripción e imagen de la familia. |
| `variantes` | Registros públicos de los SKU asociados, con sus propios atributos, precio, existencia, imágenes y cortes. |
| `modelo`, `atributos` | Modelo y atributos publicados por SKU, como color, espesor, medida o acabado. |
| `imagenes`, `fichaTecnicaUrl` | Galería y ficha del SKU seleccionado. |
| `precioVisible` | Con `false`, la ficha ofrece una consulta comercial y el SKU queda fuera de la compra rápida. El ERP debe excluir de la respuesta los precios sin autorización. |

La agrupación usa `familia.id` en los resultados de la página. Para publicar familias en varias páginas, la API debe paginar familias antes de entregar una ficha de catálogo por familia. El detalle debe incluir todos sus SKU públicos y sus combinaciones válidas. Cada selector se genera a partir de esas combinaciones. El catálogo de demostración incluye una familia sintética para comprobar el flujo.

Cuenta de cliente, checkout, Izipay, seguimiento, comprobantes y notificaciones quedan como fases posteriores. No se deben presentar como implementados.

## Verificación de seguridad local

Antes de declarar una entrega, comprobar que:

1. `environment.apiMode` sea `mock` y `environment.apiUrl` esté vacío en el perfil local.
2. El test de `portal.api.mock.spec.ts` siga demostrando categorías sin solicitudes HTTP externas.
3. Las pruebas de `portal.api.spec.ts` cubran medios externos y loopback sin host configurado.
4. El bundle no contenga `policalumtest.onrender.com`.
5. El backend ERP no tenga cambios en el diff de Git.

La configuración de producción y el dominio `policalum.com` quedan para una fase futura.
