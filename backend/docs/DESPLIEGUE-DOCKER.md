La aplicacion ya dispone de Dockerfile con compilacion Maven y ejecucion Java 17. La imagen ejecuta el backend con el usuario erp, UID 10001, y permite escribir en /app/uploads. La compilacion de la imagen omite las pruebas. Ejecutarlas por separado antes de publicar.

El backend vigente esta en backend/src/, junto a backend/pom.xml y backend/Dockerfile, tanto en el checkout de trabajo organizado como en main. Angular esta en frontend/. La carpeta backend/ anterior se retiro y fue reemplazada por el codigo actualizado. Una copia local de respaldo queda en target/backend-anterior-20261204/, excluida de Git y del contexto Docker. backend/ es ahora una carpeta normal del repositorio y deja de ser un submodulo. El archivo .env local se conserva en backend/.env y no se publica.

Construir desde la carpeta que contiene el pom.xml vigente y este Dockerfile.

```powershell
# Desde la raiz del repositorio, en ambas ramas organizadas.
docker build --file backend/Dockerfile --tag policalum-erp:local backend

# Para Maven local, entrar primero al backend.
Set-Location backend
.\mvnw.cmd spring-boot:run
```

La lista permitida de backend/.dockerignore incorpora pom.xml y src/ al contexto. Excluye frontend, node_modules, caches, uploads, archivos .env y configuraciones application-local.properties y application-dev.properties. Las claves se entregan al contenedor como variables de entorno durante la ejecucion.

Para una prueba local completa con una base destinada a pruebas, usar las variables existentes del backend. Dentro del contenedor localhost apunta al propio contenedor. Para PostgreSQL en Windows con Docker Desktop, DB_URL debe apuntar a jdbc:postgresql://host.docker.internal:5433/ERPpoli o a la base de pruebas correspondiente. Con Neon conservar la URL JDBC de Neon y sus requisitos SSL. No cambiar las credenciales de produccion por valores locales.

```powershell
# Desde la raiz del repositorio.
docker run --rm --name policalum-erp-local --publish 8080:8080 --env-file backend/.env --env PORT=8080 --env DB_URL=jdbc:postgresql://host.docker.internal:5433/ERPpoli policalum-erp:local
```

Ese comando usa el archivo .env local como entrada de configuracion y no lo incorpora a la imagen. No ejecutarlo contra una base compartida sin revisar DDL_AUTO, los inicializadores y tareas programadas. El archivo tambien debe contener las variables obligatorias del perfil seleccionado. No es necesario definir JAVA_HOME para Java dentro de la imagen.

Para Render con la rama main publicada, configurar el servicio Docker con Root Directory backend, Dockerfile Path ./Dockerfile y Docker Build Context Directory . relativos a esa raiz. Otra configuracion equivalente es dejar Root Directory vacio y utilizar Dockerfile Path ./backend/Dockerfile y Docker Build Context Directory ./backend. No mezclar ambas opciones. Conservar las variables DB_*, JWT_SECRET, TOTP_PUBLIC_SECRET, APP_CORS_ORIGINS y OPENROUTER_API_KEY en Render. AI_BASE_URL, AI_MODEL, AI_VISION_MODEL y AI_TIMEOUT son configurables segun la plantilla de IA. El servidor ya escucha en 0.0.0.0 y en PORT, con 8080 como valor predeterminado.

En el perfil `prod`, Spring Boot ejecuta los scripts aditivos de adelantos (`20261220_adelantos_preforma.sql`) y temporadas (`20261223_cms_temporadas.sql`) antes de que Hibernate valide el esquema. Se incluyen en el JAR y admiten ejecuciones repetidas sobre una base previamente migrada. Si alguno falla, el backend detiene el arranque. Los demás scripts SQL siguen el procedimiento de migración de Neon y deben aplicarse según sus dependencias.

Para el ERP, publicar `frontend/dist/poliFront/browser` como sitio estático. El
comando portable es `cd frontend && npm ci && npm run build`. La salida incluye
CSP con hashes, fallback SPA y configuración para Vercel, Netlify, Cloudflare
Pages, Azure Static Web Apps, Apache e IIS. La guía completa está en
`frontend/DEPLOYMENT.md`. Para nginx existe
`frontend/deploy/nginx.conf.example`.

En Vercel, la Production Branch debe ser `main` y el Root Directory
`frontend`; `frontend/vercel.json` conserva las rutas Angular. En cualquier
otro servidor se aplican las reglas de reescritura y caché documentadas.
`environment.ts` contiene la URL pública de Render y
`environment.development.ts` conserva localhost. Las claves de OpenRouter se
configuran solamente en Render. `APP_CORS_ORIGINS` debe incluir el origen
público de cada frontend. El sitio `sitio_web` conserva su propia configuración.

Estas opciones de Root Directory y Production Branch son ajustes de los servicios ya existentes. El commit no modifica los paneles de Render o Vercel. Revisarlos antes de publicar y comprobar que los despliegues automaticos esten habilitados.

UPLOADS_BASE_PATH permite cambiar la ruta de archivos. Para conservar archivos entre despliegues se requiere almacenamiento persistente configurado y escribible por UID 10001. El directorio /app/uploads incluido en la imagen es escribible, pero por si solo no aporta persistencia.

Referencias oficiales de configuracion de Render y contextos Docker.

- https://render.com/docs/docker
- https://render.com/docs/monorepo-support
- https://docs.docker.com/build/concepts/context/
- https://vercel.com/docs/monorepos
- https://angular.dev/tools/cli/environments
