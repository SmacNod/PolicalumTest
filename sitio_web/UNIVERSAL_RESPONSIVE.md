# POLICALUM — Sistema responsive universal

## Alcance

La capa universal se implementa sobre Angular standalone existente, sin duplicar rutas, lógica ERP, CMS ni `MotionService`. El sitio mantiene una composición específica para cada capacidad disponible.

## Fases implementadas

### A. Sistema responsive

- `ResponsiveExperienceService` publica `data-experience`, `data-input` y `data-connection` en `html`.
- Modos: `wearable`, `mobile`, `tablet`, `desktop`, `wide`, `tv`.
- Tokens fluidos, safe areas, unidades `dvh`, container queries, `clamp()`, grids y contenedores de lectura.
- Guardas locales en componentes con carruseles o transformaciones deliberadas; no se oculta contenido para evitar overflow.

### B. Atomic Design

- Botones, inputs, selects, chips, tabs y estados conservan targets táctiles mínimos.
- Cards y grids usan `min-width: 0`, lectura fluida y reorganización por contenedor.
- Catálogo: filtros laterales en desktop/tablet y drawer accesible en móvil.
- Proceso: WebGL solo en perfiles potentes; representación CSS ligera en móvil.

### C. Navegación

- Header compacto, menú móvil, dock con safe areas y estados activos.
- Acciones directas de Contacto, Cotización y WhatsApp en wearables.
- Foco visible para teclado y perfiles de control remoto.
- Animaciones no bloquean enlaces ni la disponibilidad inmediata del H1.

### D. Rutas

La matriz cubre:

Inicio, Proceso, Materiales, producto, carrito, cotizar, Servicios, Aplicaciones, detalle de aplicación, Portafolio, Contacto, Reclamaciones, Cuenta, seguimiento, páginas legales, error 500 y 404.

Las rutas protegidas verifican sus redirecciones cuando no existe sesión; no se simulan compras o cotizaciones offline.

### E. PWA

- Manifest `standalone`, scope `/`, start `/`, orientación adaptable.
- Iconos 72, 96, 144, 192, 384 y 512, incluido maskable.
- Prompt nativo solamente cuando el navegador lo entrega.
- Instrucción manual para iPhone/iPad.
- Service Worker con shell, CMS, catálogo, servicios, portafolio y medios públicos.
- Formularios, cotizaciones, contacto, chat y operaciones comerciales no se cachean como respuestas falsas.
- Offline muestra aviso explícito y conserva catálogo público ya válido según la política del Service Worker.

### F. Movimiento

El `MotionService` sigue siendo el único controlador GSAP:

- Wearable y `save-data`: sin GSAP/WebGL ni superficies decorativas pesadas.
- Móvil: fade/reveal breve, sin ocultar títulos.
- Tablet: desplazamientos reducidos, sin parallax intenso.
- Desktop/wide: clip, stagger, scroll reveal y 3D solamente donde aporta valor.
- TV: jerarquía 10-foot, foco remoto y ambientación moderada.
- `prefers-reduced-motion`: contenido final inmediato.

### G. Rendimiento, SEO y accesibilidad

- Imágenes principales con `srcset`/`sizes` cuando existe versión local responsive.
- LCP con carga prioritaria en vistas hero/portafolio.
- Lazy y decoding async para media secundaria.
- Canonical de ruta generado desde el origen real.
- Metadatos, Open Graph, JSON-LD, robots y sitemap existentes se mantienen.
- Contenido, foco, contraste, nombres accesibles, errores y estados de formulario conservan funcionalidad.

## Matriz QA

`npm run verify:universal` ejecuta 23 resoluciones:

160, 240, 280, 320, 360, 375, 390, 414, 430, 600, 768, 820, 1024, 1180, 1280, 1366, 1440, 1600, 1920, 2560, 3440, 3840 y 5120 px.

También verifica:

- orientación horizontal;
- zoom equivalente al 200 %;
- teclado;
- targets táctiles de 44 px;
- wearable;
- drawer de filtros;
- Proceso CSS/WebGL;
- PWA;
- todas las rutas públicas;
- overflow global;
- H1 visible;
- experiencia/capacidad anunciada en `html`.

## Verificación

```powershell
npm test -- --watch=false
npm run verify:universal
npx playwright test e2e/ux-accessibility.spec.ts
npm run build
```

La verificación de build exige CSP, `ngsw-worker.js`, `ngsw.json`, manifest universal y políticas públicas de CMS/catálogo sin cachear operaciones comerciales.
