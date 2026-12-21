DESPLIEGUE CMS 2027

1. Aplicar, en este orden, contra PostgreSQL antes de desplegar:
   a. 20261219_cms_publicaciones.sql
   b. 20261219_portafolio_persistente.sql
2. Montar un disco/volumen persistente para el backend.
3. Configurar POLICALUM_UPLOADS_BASE_PATH con la ruta absoluta del volumen.
4. Configurar POLICALUM_UPLOADS_PERSISTENT=true.
5. Mantener spring.jpa.hibernate.ddl-auto=validate en producción.

El almacenamiento de medios públicos admite también Cloudinary con CLOUDINARY_URL.
PostgreSQL conserva metadatos, versiones CMS y referencias públicas. El perfil prod
requiere un volumen persistente para los archivos privados. En un entorno desechable
de pruebas con Cloudinary se puede habilitar explícitamente POLICALUM_UPLOADS_ALLOW_EPHEMERAL_PRIVATE=true
y UPLOADS_BASE_PATH=./uploads. Esta excepción no debe usarse en producción real.

6. Para Izipay, configurar:
   IZIPAY_ENABLED=true
   IZIPAY_MERCHANT_CODE
   IZIPAY_HASH_KEY
   IZIPAY_PUBLIC_KEY_RSA
   IZIPAY_SESSION_TOKEN_URL
   IZIPAY_API_KEY
   IZIPAY_CHECKOUT_SCRIPT
   IZIPAY_WEBHOOK_URL

7. Registrar el webhook en Izipay:
   https://DOMINIO_API/api/v1/public/pagos/izipay/webhook

8. Para WhatsApp Cloud API, configurar:
   WHATSAPP_ENABLED=true
   WHATSAPP_PHONE_NUMBER_ID
   WHATSAPP_ACCESS_TOKEN
   WHATSAPP_VERIFY_TOKEN
   WHATSAPP_APP_SECRET
   WHATSAPP_TEMPLATE_QUOTE_RECEIVED
   WHATSAPP_TEMPLATE_ORDER_CREATED
   WHATSAPP_TEMPLATE_PAYMENT_CONFIRMED
   WHATSAPP_TEMPLATE_ORDER_STATUS

9. Registrar el webhook Meta:
   https://DOMINIO_API/api/v1/public/webhooks/whatsapp

10. Para correo, configurar:
    MAIL_ENABLED=true, MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD, MAIL_FROM

11. La sesión cliente usa cookie HttpOnly y no almacena tokens en localStorage.
12. `POLICALUM_WEB_URL` debe apuntar al dominio público para enlaces de recuperación.
13. En producción, la cookie cliente usa Secure + SameSite=None; CORS debe incluir el
    dominio exacto del sitio porque el backend valida también el encabezado Origin.

Las plantillas WhatsApp deben estar creadas y aprobadas en Meta antes de habilitar
WHATSAPP_ENABLED. Sin credenciales, ninguna integración se considera operativa:
el backend rechaza inicio de pago o deja la comunicación pendiente sin inventar éxito.

14. Verificación post-despliegue:
    GET https://policalumtest.onrender.com/api/v1/public/integracion
    Debe devolver contratoCms=2, portafolioMediosDedicados=true y uploadsPersistentes=true.
    GET /api/v1/public/cms debe incluir ETag, revision, heroImagen, navegacion, footerGrupos y seoTitulo.
    GET /api/v1/public/cms/eventos debe devolver text/event-stream.
