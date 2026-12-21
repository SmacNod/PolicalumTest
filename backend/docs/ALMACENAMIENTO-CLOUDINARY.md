# Medios públicos en Cloudinary

Configurar `CLOUDINARY_URL` como variable de entorno del backend en Render o en `backend/.env` para pruebas locales. El formato es `cloudinary://API_KEY:API_SECRET@CLOUD_NAME`. Las credenciales nunca van en Angular ni en Git. Sin esta variable, se conserva el almacenamiento local existente.

El endpoint autenticado `POST /api/v1/cms/medios` conserva su contrato multipart `archivo` y responde `{ "ruta": "https://..." }` cuando Cloudinary está configurado. El gestor web y el portafolio ya admiten URLs absolutas. Las imágenes se guardan como `image` y los videos como `video` con identificadores únicos bajo `sitio/`. Los límites del servicio siguen siendo 8 MB para imágenes y 40 MB para vídeos.

PostgreSQL conserva las URLs al publicar los proyectos o los ajustes del sitio. No requiere una migración adicional de tablas para el proveedor. Los medios previos registrados con rutas locales siguen sirviéndose por el endpoint público existente, mientras sus archivos permanezcan disponibles. Para conservarlos al retirar el disco local se deben subir a Cloudinary y actualizar sus referencias.

El almacenamiento remoto se limita a medios públicos del CMS y portafolio. Los documentos fiscales, adjuntos de compras, legajos y demás archivos privados siguen usando sus servicios actuales. La despublicación de un proyecto no elimina automáticamente un medio, porque otras publicaciones pueden referenciar la misma URL. El adaptador permite eliminar por identificador del medio, funcionalidad comprobable mediante la prueba de integración.

El contrato `/api/v1/public/integracion` informa `uploadsPersistentes=true` cuando existe almacenamiento persistente para medios públicos mediante disco o Cloudinary. El perfil `prod` sigue requiriendo almacenamiento persistente para archivos privados. Solo en un despliegue desechable de pruebas con Cloudinary puede permitirse almacenamiento local efímero con `POLICALUM_UPLOADS_ALLOW_EPHEMERAL_PRIVATE=true` y `UPLOADS_BASE_PATH=./uploads`. No usar dicha excepción en producción real.

Para verificar la conexión real, cargar `CLOUDINARY_URL` en el entorno del proceso y activar `CLOUDINARY_LIVE_TEST=true`. Ejecutar `mvn -Dtest=CmsMedioServiceTest test` desde `backend`. La prueba sube una imagen y un video del sitio, consulta ambas URLs y elimina únicamente los archivos creados durante la prueba. El plan contratado puede aplicar límites propios a los tamaños y transformaciones. Los campos HLS y DASH del portafolio mantienen su configuración existente mediante URLs opcionales.
