# Auditoría responsive y PWA — POLICALUM ERP

## Alcance ejecutado

Incremento basado en `frontend/design-system/policalum/MASTER.md`.

Se preservaron:

- Rutas, aliases, guards y permisos.
- Servicios y contratos con el backend.
- Handlers, payloads y validaciones.
- Operaciones de caja, ventas, inventario, compras, finanzas, RRHH y SUNAT.
- Sitio comercial independiente `sitio_web/`.

No se desplegó en producción.

## Estado actual antes del incremento

Línea base verificada:

- 49 archivos de prueba.
- 149 pruebas existentes aprobadas.
- Build de producción aprobado.
- PWA parcial: manifest, service worker y push existían.
- No había instalación inteligente ni actualización controlada.
- No había pruebas Playwright, axe ni Lighthouse.
- Tokens y tamaños del shell estaban redefinidos en varias hojas.
- DataTable tenía modos `cards`, `sheet` y `matrix`.
- Modal gestionaba Escape, pero no atrapaba ni restauraba el foco.
- El banner offline decía que enviaría cambios pendientes aunque no existía una cola.
- El manifest declaraba un icono de 512 × 512 usando una imagen real de 512 × 286.
- Los tokens de autenticación permanecían en `localStorage`; su migración requiere cambios coordinados con el backend.

## Cambios implementados

### Shell multidispositivo

- Sidebar: 244 px expandida y 72 px contraída.
- Header: altura base normalizada a 58 px.
- Contenido con padding fluido, safe areas y ancho máximo.
- Reserva de espacio para la navegación inferior móvil.
- Inputs a 16 px en móvil para evitar zoom involuntario.
- Targets táctiles de 44 px con interacción coarse pointer.
- Foco visible global.
- Modales adaptados como bottom sheet en móvil.
- Perfil compacto de 320 × 320.
- Perfiles 390, 768, 1366, 1920, 3440 y 3840.
- Escalado controlado de tipografía para pantallas grandes/4K.
- `forced-colors` y `prefers-reduced-motion`.

Archivo principal:

- `frontend/src/styles/responsive-foundation.css`

### Modal accesible

- Focus trap.
- Foco inicial.
- Restauración al elemento que abrió el modal.
- Escape limitado al modal superior del stack.
- Cierre explícito conservado.
- Pruebas específicas de foco.

### PWA

- Manifest corregido y ampliado.
- Iconos cuadrados válidos de 192 × 192 y 512 × 512.
- Icono maskable.
- Atajos de Inicio y Notificaciones.
- Botón de instalación solo si el navegador publica `beforeinstallprompt`.
- Instrucciones de instalación cuando no existe el evento compatible.
- Detección de modo standalone.
- Aviso de actualización controlado por el usuario.
- Eliminado `skipWaiting()` automático.
- Bypass explícito de API, SSE y autenticación.
- Caché restringido al shell y recursos estáticos.
- Sin cola offline de operaciones empresariales.
- Mensaje offline corregido: no afirma que se enviarán cambios pendientes.

### Automatización

- 4 pruebas del modal.
- 2 pruebas del servicio PWA.
- 7 pruebas de DataTable responsive/accesibilidad.
- 2 pruebas de Select con retorno de foco.
- 1 prueba de alternativa textual para gráficos.
- 17 pruebas del POS.
- 1 prueba de carga diferida del modelo 3D.
- 3 pruebas de experiencia/persistencia/navegación D-pad.
- 2 pruebas de cierre de kiosco por inactividad.
- 18 pruebas Playwright E2E en desktop y móvil:
  - roles y permisos;
  - 37 rutas protegidas;
  - 10 rutas administrativas bloqueadas a Multifuncional;
  - axe serious/critical con contraste;
  - overflow global y POS;
  - instalación del service worker;
  - recarga offline;
  - ausencia de API/SSE en Cache Storage.
- Script reproducible:
  - `frontend/scripts/responsive-smoke.py`
- Perfiles emulados y capturas:
  - 320 × 320
  - 320 × 640
  - 390 × 844
  - 768 × 1024
  - 1366 × 768
  - 1920 × 1080
  - 3440 × 1440
  - 3840 × 2160

La emulación de viewport no certifica hardware físico de smartwatch, televisor,
proyector o kiosco.

Playwright publica reportes, traces, screenshots y videos de fallos desde CI.
Lighthouse CI usa el build de producción y publica sus reportes.

## Matriz módulo × dispositivo

Leyenda:

- `B`: línea base cubierta por componentes compartidos o shell.
- `V`: verificación visual emulada realizada sobre login y shell autenticado.
- `P`: pendiente de prueba con datos y flujo reales.
- `N/A`: no corresponde como experiencia completa.

| Módulo | 320/360 | Smartphone | Tablet | Laptop | Wide/4K | Wearable | TV/Kiosco |
|---|---|---|---|---|---|---|---|
| Login | V | V | V | V | V | B | B |
| Selección de sede | B | B | B | B | B | N/A | B |
| Dashboard admin | B | B | B | B | B | N/A | P |
| Dashboard multifuncional | B | B | B | B | B | N/A | P |
| Asistencia | B | B | B | B | B | P | P |
| QR público | B | B | B | B | B | B | P |
| Asistente IA | B | B | B | B | B | N/A | N/A |
| Notificaciones | V | V | V | V | V | P | P |
| Ventas | B | B | B | B | B | N/A | P |
| POS | B | B | B | B | B | N/A | P |
| Preformas | B | B | B | B | B | N/A | P |
| Cotizaciones | B | B | B | B | B | N/A | P |
| Devoluciones | B | B | B | B | B | N/A | P |
| Reembolsos | B | B | B | B | B | N/A | N/A |
| Clientes | B | B | B | B | B | N/A | P |
| Mensajes web | B | B | B | B | B | N/A | P |
| Productos | B | B | B | B | B | N/A | P |
| Servicios | B | B | B | B | B | N/A | P |
| Categorías | B | B | B | B | B | N/A | P |
| Catálogo de fracciones | B | B | B | B | B | N/A | P |
| Almacenes | B | B | B | B | B | P | P |
| Stock | B | B | B | B | B | P | P |
| Kardex | B | B | B | B | B | N/A | P |
| Compras | B | B | B | B | B | N/A | P |
| Proveedores | B | B | B | B | B | N/A | P |
| Despachos | B | B | B | B | B | P | P |
| Movilidades | B | B | B | B | B | N/A | P |
| Turnos de caja | B | B | B | B | B | N/A | P |
| Finanzas | B | B | B | B | B | N/A | N/A |
| Cuentas por pagar | B | B | B | B | B | N/A | N/A |
| Facturación electrónica | B | B | B | B | B | N/A | N/A |
| RRHH | B | B | B | B | B | N/A | N/A |
| Reportes | B | B | B | B | B | N/A | P |
| Auditoría | B | B | B | B | B | N/A | P |
| Configuración | B | B | B | B | B | N/A | P |
| Sedes | B | B | B | B | B | N/A | P |
| Usuarios | B | B | B | B | B | N/A | N/A |
| Roles | B | B | B | B | B | N/A | N/A |
| Gestor web | B | B | B | B | B | N/A | P |
| Portafolio | B | B | B | B | B | N/A | P |
| Perfil | B | B | B | B | B | N/A | N/A |

## Pendientes reales

No se marcarán como cumplidos sin evidencia:

1. Ejecutar `npm run e2e:staging` con cuentas dedicadas y datos no productivos.
   Variables requeridas: `E2E_BASE_URL`, `E2E_API_URL`, `E2E_ADMIN_EMAIL`,
   `E2E_ADMIN_PASSWORD`, `E2E_OPERATOR_EMAIL`, `E2E_OPERATOR_PASSWORD`.
2. Ejecutar `npm run lighthouse:staging` y correlacionar con RUM/percentil 75.
3. Certificar Safari/iOS, Edge Android y hardware real. Firefox está verificado;
   WebKit se ejecuta en CI Linux.
4. Probar instalación PWA en una URL HTTPS/staging y comprobar modo standalone.
5. Probar actualización del service worker contra dos despliegues sucesivos.
6. Certificar smartwatch y kiosco físicamente.
7. Migrar sesiones a cookies HttpOnly requiere que frontend y API compartan el
   mismo sitio/host BFF. Hoy el despliegue Vercel y Render son cross-site, por lo
   que una cookie `SameSite=Strict` no sería enviada. No se implementó una cookie
   `SameSite=None` insegura como sustituto.
8. El modo offline operativo, sincronización e idempotencia siguen
   intencionalmente deshabilitados: requieren contrato transaccional aprobado
   para ventas, stock, caja, pagos, devoluciones y SUNAT. No se debe simular
   confirmación.

## Riesgos

### Riesgos técnicos

- Hojas globales superpuestas pueden causar regresiones por especificidad.
- Estilos de componentes exceden presupuestos de 16 kB.
- El código inicial de `qrcode` es CommonJS.
- Modelos 3D y módulos grandes aumentan el trabajo inicial en ciertos dispositivos.
- No existe todavía contrato IndexedDB/idempotencia/conflictos para offline.

### Riesgos de seguridad

- Tokens y perfil se guardan en `localStorage`.
- Frontend y API siguen en orígenes separados; por eso la migración HttpOnly está
  bloqueada hasta desplegar bajo un mismo sitio o incorporar BFF.
- Las notificaciones del sistema operativo pueden exponer texto del payload.
- No se debe usar una presentación 10-foot como control de autorización.
- Los dashboards TV deben ocultar finanzas, nóminas y datos personales según rol y contexto.
- Ningún control responsive sustituye la validación del backend.

## Resultado de verificación actual

- Modal: 4/4 pruebas.
- Servicio PWA: 2/2 pruebas.
- DataTable: 7/7 pruebas.
- Select: 2/2 pruebas.
- Gráfico accesible: 1/1 prueba.
- POS: 17/17 pruebas.
- Modos TV/wearable/kiosco: 3/3 pruebas.
- Sesión de kiosco: 2/2 pruebas.
- Suite frontend: 172/172 pruebas aprobadas.
- Suite backend: 1006 pruebas, 0 fallos, 0 errores, 4 saltadas.
- Playwright local: 27/27 pruebas en Chromium desktop/móvil y Firefox.
- Playwright CI: 30 pruebas declaradas, incluyendo WebKit/iPhone.
- Build: aprobado.
- Manifest: JSON válido; dimensiones reales coinciden.
- Smoke visual: 8/8 perfiles generales y 3/3 modos especiales sin overflow.
- Smoke visual del POS: móvil compacto, móvil estándar, tablet y laptop.
- Capturas automáticas por cada una de las 37 rutas protegidas.
- Firefox desktop: login, shell, POS y modos especiales aprobados.
- Continuidad TV→teléfono: 3 navegadores; token QR de 60 s, hash SHA-256,
  bloqueo pesimista y uso único.
- QR público generado con paquete local; sin scripts CDN/SRI externos.
- Dependencias npm de producción: 0 vulnerabilidades reportadas por npm audit.
- CSP generada por Angular y cabeceras portables sin dependencia de Vercel.
- Notificaciones nativas minimizadas; no muestran detalle privado.
- Lighthouse producción:
  - Rendimiento: 0.80–0.81.
  - Accesibilidad: 1.00.
  - Buenas prácticas: 1.00.
  - SEO: 0.92.
  - LCP local: 0.8 s.
  - TBT local: 750–830 ms.
  - CLS local: 0.
- Advertencias conocidas de build: 3 CSS component style budgets y dependencia CommonJS.

## Revisión de seguridad completada

Security Review Progress:

- [x] Entradas y límites de confianza mapeados: login, JWT, SSE, push, QR,
  caché PWA, endpoints de continuidad, localStorage y datos de API.
- [x] Referencias OWASP y Spring Security revisadas.
- [x] Candidatos recorridos: sesiones, acceso, configuración, datos, cadenas de
  suministro, errores y permisos.
- [x] Hallazgos triados y corregidos cuando eran alcanzables.
- [x] Riesgos residuales documentados como bloqueos externos, no como mitigados.

Correcciones concretas:

- JWT retirado de la URL de SSE; ahora viaja en `Authorization`.
- JWT en query deja de autenticarse en el filtro backend.
- QR de continuidad transporta un token temporal aleatorio, no el JWT.
- Token temporal guardado mediante SHA-256 y consumido bajo bloqueo de base de datos.
- Emisión y redención protegidas por rate limiting.
- Rutas de notificación restringidas al mismo origen.
- Notificaciones nativas muestran texto genérico, no detalles del negocio.
- Scripts QR externos eliminados; QR queda en paquetes locales.
- CSP generada con hashes dentro del artefacto; headers compatibles incluidos
  para Vercel, Netlify, Cloudflare Pages, Azure Static Web Apps, Apache, IIS y nginx.
- Cabeceras y decisiones sensibles conservan autorización backend.

Riesgo residual no explotado:

- Los JWT de aplicación aún se guardan en localStorage por compatibilidad con
  Vercel/Render cross-site. La migración requiere BFF/mismo sitio y cookies
  HttpOnly + CSRF. Cambiar a `SameSite=None` sin esa arquitectura sería menos
  seguro y no se hizo.

## Próximo incremento recomendado

1. Aprovisionar staging y cuentas E2E; ejecutar los dos comandos documentados.
2. Certificar en dispositivos físicos y Safari/Edge/iOS reales.
3. Medir RUM/Core Web Vitals en producción.
4. Diseñar BFF/mismo sitio para cookies HttpOnly.
5. Aprobar contratos offline antes de permitir cualquier escritura local.
