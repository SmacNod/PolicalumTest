La aplicacion ya dispone de Dockerfile con compilacion Maven y ejecucion Java 17. La imagen ejecuta el backend con el usuario erp, UID 10001, y permite escribir en /app/uploads. La compilacion de la imagen omite las pruebas. Ejecutarlas por separado antes de publicar.

El backend vigente del checkout HOTFIX/last se encuentra en src/ junto a pom.xml. La carpeta local backend/ corresponde a una version anterior registrada como submodulo y carece del asistente actual. No usar esa carpeta local para construir la imagen. En la rama main publicada el mismo codigo vigente esta organizado bajo backend/. Esta diferencia de rutas depende de la rama, no de Docker. No se han borrado ni sincronizado las carpetas locales duplicadas.

Construir desde la carpeta que contiene el pom.xml vigente y este Dockerfile.

```powershell
# En HOTFIX/last, desde ERP.
docker build --tag policalum-erp:local .

# En un checkout de main, desde la raiz del repositorio.
docker build --file backend/Dockerfile --tag policalum-erp:local backend
```

La lista permitida de .dockerignore incorpora pom.xml y src/ al contexto. Excluye backend duplicado, frontend, node_modules, caches, uploads, archivos .env y configuraciones application-local.properties y application-dev.properties. Las claves se entregan al contenedor como variables de entorno durante la ejecucion.

Para una prueba local completa con una base destinada a pruebas, usar las variables existentes del backend. Dentro del contenedor localhost apunta al propio contenedor. Para PostgreSQL en Windows con Docker Desktop, DB_URL debe apuntar a jdbc:postgresql://host.docker.internal:5433/ERPpoli o a la base de pruebas correspondiente. Con Neon conservar la URL JDBC de Neon y sus requisitos SSL. No cambiar las credenciales de produccion por valores locales.

```powershell
docker run --rm --name policalum-erp-local --publish 8080:8080 --env-file .env --env PORT=8080 --env DB_URL=jdbc:postgresql://host.docker.internal:5433/ERPpoli policalum-erp:local
```

Ese comando usa el archivo .env local como entrada de configuracion y no lo incorpora a la imagen. No ejecutarlo contra una base compartida sin revisar DDL_AUTO, los inicializadores y tareas programadas. El archivo tambien debe contener las variables obligatorias del perfil seleccionado. No es necesario definir JAVA_HOME para Java dentro de la imagen.

Para Render con la rama main publicada, configurar el servicio Docker con Root Directory backend, Dockerfile Path ./Dockerfile y Docker Build Context Directory . relativos a esa raiz. Otra configuracion equivalente es dejar Root Directory vacio y utilizar Dockerfile Path ./backend/Dockerfile y Docker Build Context Directory ./backend. No mezclar ambas opciones. Conservar las variables DB_*, JWT_SECRET, TOTP_PUBLIC_SECRET, APP_CORS_ORIGINS y OPENROUTER_API_KEY en Render. AI_BASE_URL, AI_MODEL, AI_VISION_MODEL y AI_TIMEOUT son configurables segun la plantilla de IA. El servidor ya escucha en 0.0.0.0 y en PORT, con 8080 como valor predeterminado.

El contenedor no aplica automaticamente los scripts SQL. Comprobar el esquema de Neon ya migrado antes de desplegar y, si se selecciona el perfil prod, recordar que Hibernate valida el esquema. No ejecutar migraciones de nuevo solo para construir la imagen.

UPLOADS_BASE_PATH permite cambiar la ruta de archivos. Para conservar archivos entre despliegues se requiere almacenamiento persistente configurado y escribible por UID 10001. El directorio /app/uploads incluido en la imagen es escribible, pero por si solo no aporta persistencia.

Referencias oficiales de configuracion de Render y contextos Docker.

- https://render.com/docs/docker
- https://render.com/docs/monorepo-support
- https://docs.docker.com/build/concepts/context/
