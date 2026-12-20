# Despliegue estático portable

## Artefacto

El frontend es una SPA Angular. El resultado desplegable siempre es:

```text
frontend/dist/poliFront/browser
```

Build estándar, independiente del proveedor:

```powershell
cd frontend
npm ci
npm run build
```

`npm run build` también valida:

- CSP hash para el bootstrap de Angular.
- Permiso de chunks lazy mediante `strict-dynamic`.
- Fallback SPA a `index.html`.
- Configuraciones incluidas para servidores comunes.

## Reglas obligatorias del servidor

1. HTTPS.
2. Publicar solo `dist/poliFront/browser`.
3. Servir archivos existentes normalmente.
4. Reescribir cualquier ruta inexistente a `/index.html`.
5. No sobrescribir ni duplicar la CSP generada dentro de `index.html`.
6. No cachear `index.html` ni `sw.js`.
7. Cachear con hash/inmutable los archivos JS, CSS y WOFF2.
8. Permitir `camera=(self)` para el lector QR.

No aumentar buffers de Git, npm o HTTP para corregir estilos. El problema de
producción observado fue una CSP del servidor que bloqueó el bootstrap de
Angular; la CSP portable se genera con hashes dentro del artefacto.

## Proveedores y servidores incluidos

| Plataforma | Configuración |
|---|---|
| Vercel | `vercel.json` raíz y `frontend/vercel.json` |
| Netlify, Cloudflare Pages | `_redirects` y `_headers` dentro del artefacto |
| Azure Static Web Apps | `staticwebapp.config.json` dentro del artefacto |
| Apache | `.htaccess` dentro del artefacto |
| IIS | `web.config` dentro del artefacto |
| nginx/OpenResty | `frontend/deploy/nginx.conf.example` |

Para otros proveedores, aplicar las reglas de la sección anterior desde su
panel o configuración equivalente.

## API y CORS

La URL del backend se define en:

```text
frontend/src/environments/environment.ts
```

Cada dominio del frontend debe agregarse al CORS del backend mediante
`APP_CORS_ORIGINS`. La configuración del sitio estático no sustituye esa
validación de Spring Security.

## Verificación posterior al despliegue

```powershell
curl -I https://tu-dominio.example
curl https://tu-dominio.example/sw.js
```

Comprobar en DevTools:

- No hay violaciones de Content Security Policy.
- `main-*.js`, `styles-*.css` y chunks lazy responden 200.
- No se sirve `/index.html` para archivos `.js` o `.css`.
- Las rutas profundas responden a `/index.html`.
- `sw.js` responde con caché deshabilitada.
