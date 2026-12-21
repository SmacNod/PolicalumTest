# Integración ERP, CMS, PostgreSQL y sitio público

## Diagnóstico y evidencia

Fecha de auditoría: 19/12/2026.

| Componente | Problema | Causa raíz | Corrección | Evidencia |
|---|---|---|---|---|
| ERP | La subida de proyectos podía fallar aunque el usuario tuviera permiso de portafolio | El formulario usaba `/api/v1/cms/medios`, protegido por `sitio_web/configurar` | Nuevo endpoint `/api/v1/portafolio/medios`, protegido por `gestionar_portafolio` | Prueba ERP 3/3; prueba backend de servicio |
| Proyectos | Eliminar borraba la ficha y referencias | `repository.delete(...)` en el servicio | DELETE despublica (`publicado=false`) y conserva historial/medios | Prueba roja/verde de `PortafolioServiceTest` |
| Base de datos | La migración de portafolio sólo ampliaba columnas existentes | No existía creación idempotente de tabla e índice | `20261219_portafolio_persistente.sql` | Empaquetado/backend revisado |
| CMS | El sitio de producción no recibía campos presentes en el repositorio | Render sirve un artefacto anterior y no expone el contrato nuevo | Endpoint `/api/v1/public/integracion`, migraciones y despliegue requerido | Producción: `/integracion` 404 y `/cms` 200 sin `revision/heroImagen` |
| CMS | Navegación, footer, CTA y SEO estaban hardcodeados o incompletos | Modelo persistente no contenía estos bloques | Campos estructurados, listas controladas, rutas permitidas y editor ERP | Tests `CmsContenidoTest`, builds ERP/sitio |
| Almacenamiento | Riesgo de pérdida de imágenes al reiniciar | Base de uploads puede ser efímera | Validador de producción obliga `POLICALUM_UPLOADS_PERSISTENT=true` y volumen | `PersistentUploadValidator`; verificar `/integracion` tras despliegue |
| API Angular | El frontend público sí usa la URL real y no mocks en producción | `environment.production.ts` usa Render con `apiMode: real` | Sin cambio necesario | Build productivo revisado |

## Flujo corregido

ERP gestor web → `/api/v1/cms/borradores` → PostgreSQL → publicación controlada
→ `/api/v1/public/cms` → SSE `/cms/eventos` → sitio Angular.

ERP proyectos → `/api/v1/portafolio/medios` → almacenamiento persistente
→ `/api/v1/portafolio` → `proyectos_portafolio` → `/api/v1/public/portafolio`
→ Portafolio, Aplicaciones e Inicio.

## CMS administrable añadido

- Etiqueta y ruta del CTA principal.
- Etiqueta y ruta del CTA secundario.
- Navegación principal con orden y visibilidad.
- Grupos de footer con enlaces, orden y visibilidad.
- Título SEO, descripción SEO e imagen de compartir.
- Validación backend contra una lista cerrada de rutas públicas.
- Hero, textos, horarios, redes, legales, colores y materiales existentes.

No se persiste HTML arbitrario.

## Endpoints

### Públicos

- `GET /api/v1/public/integracion`
- `GET /api/v1/public/cms`
- `GET /api/v1/public/cms/eventos`
- `GET /api/v1/public/empresa`
- `GET /api/v1/public/sedes`
- `GET /api/v1/public/catalogo/*`
- `GET /api/v1/public/servicios`
- `GET /api/v1/public/portafolio`
- `GET /api/v1/public/medios?ruta=...`

`/public/integracion` no expone rutas físicas. Devuelve únicamente:

- `contratoCms`
- `uploadsPersistentes`
- `esquemaCms`
- `esquemaPortafolio`
- capacidades públicas activas

### Administrativos

- `GET|PUT /api/v1/cms/settings`
- `POST /api/v1/cms/borradores`
- `POST /api/v1/cms/publicaciones/{id}/publicar`
- `POST /api/v1/cms/publicaciones/{id}/revertir`
- `POST /api/v1/cms/medios`
- `GET|POST /api/v1/portafolio`
- `PUT|DELETE /api/v1/portafolio/{id}`
- `POST /api/v1/portafolio/medios`

## Variables de producción obligatorias

```text
POLICALUM_UPLOADS_BASE_PATH=/persistent/uploads
POLICALUM_UPLOADS_PERSISTENT=true
SPRING_PROFILES_ACTIVE=prod
```

También deben existir las variables JDBC/CORS habituales del despliegue. No incluir sus valores en el repositorio.

## Configuración exacta en Render

En el servicio web del backend:

1. Confirmar **Settings → Build & Deploy**:
   - Root Directory: `backend`
   - Dockerfile Path: `./Dockerfile`
   - Docker Build Context Directory: `.`
   - Branch: la rama que contiene el contrato nuevo (`main`).
2. En **Disks**, agregar un disco:
   - Name: `policalum-uploads`
   - Mount Path: `/persistent`
   - Size: `1 GB`
3. En **Environment → Environment Variables**, agregar tres entradas separadas:
   - Key: `POLICALUM_UPLOADS_BASE_PATH`
   - Value: `/persistent/uploads`
   - Key: `POLICALUM_UPLOADS_PERSISTENT`
   - Value: `true`
   - Key: `SPRING_PROFILES_ACTIVE`
   - Value: `prod`

El valor `/persistent/uploads` va en la variable. En **Mount Path** se pega solamente `/persistent`; no incluir `/uploads` allí.

Guardar el disco y las variables antes del despliegue. Si `prod` arranca antes de aplicar las migraciones, `ddl-auto=validate` puede detener el servicio.

## Migraciones pendientes antes de desplegar

Ejecutar en PostgreSQL de producción:

1. `backend/migrations/20261219_cms_publicaciones.sql`
2. `backend/migrations/20261219_portafolio_persistente.sql`

El backend productivo usa `ddl-auto=validate`; crear las columnas manualmente es obligatorio.

Orden seguro:

1. Hacer respaldo de PostgreSQL.
2. Ejecutar primero ambos scripts dentro de una consola SQL conectada a la base de producción.
3. Confirmar que terminaron sin errores.
4. Montar el disco `/persistent`.
5. Añadir las tres variables de Render.
6. Guardar y desplegar el commit nuevo.
7. No ejecutar `npm run verify:integration` hasta que el servicio termine el despliegue.

## Verificación obligatoria después del despliegue

Desde `sitio_web/` ejecutar:

```bash
npm run verify:integration
```

El chequeo valida:

- `/public/integracion`
- contrato CMS 2
- `uploadsPersistentes=true`
- ETag y campos del CMS 2027
- empresa, sedes, categorías, productos, servicios y portafolio

La ejecución actual falla con evidencia concreta porque Render sigue sirviendo el
backend anterior:

```text
/api/v1/public/integracion: HTTP 404
/cms: falta ETag, revision, heroImagen, navegacion, footerGrupos y seoTitulo
```

No intentar marcar esta fase como sincronizada hasta que ese comando termine con
`PASS`.

También puede verificar directamente:

```text
GET /api/v1/public/integracion
```

Debe responder `200` con `contratoCms: 2` y `uploadsPersistentes: true`.

Después:

1. Publicar desde ERP un cambio reversible en CTA/SEO.
2. Confirmar `/public/cms` contiene el valor y `revision`.
3. Confirmar SSE o revalidación de 30 segundos actualiza la SPA.
4. Crear proyecto con una imagen desde el módulo Proyectos Web.
5. Verificar `/public/portafolio` devuelve el proyecto publicado.
6. Reiniciar el backend y confirmar que la URL de la imagen sigue respondiendo.
7. Despublicarlo y confirmar que desaparece del endpoint público sin borrar la ficha.

## Limitaciones actuales

- No se ejecutó SQL contra PostgreSQL de producción ni se reinició Render: no hay credenciales de administración de base de datos ni sesión de Render en esta tarea.
- La API real sigue devolviendo 404 en `/api/v1/public/integracion`, evidencia de que el despliegue actual aún no contiene estos cambios.
- Por tanto, no se declara completada la sincronización real de producción hasta ejecutar migraciones, desplegar y repetir las pruebas de verificación.
