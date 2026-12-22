# Policalum · Temporadas

[Comparar Inicio estándar y Navidad](./comparacion.html) en móvil o en
escritorio con los temas claro y oscuro.

Dashboard con Navidad activa en [móvil claro](./erp-navidad-movil-light.jpg)
y [escritorio oscuro](./erp-navidad-escritorio-dark.jpg).

El Gestor Web del ERP contiene el módulo Temporadas, con calendario anual
y mensual, avisos de coincidencia, editor, perfiles por dispositivo y
vista previa. El botón de publicación muestra la revisión elegida antes
de enviarla. El historial conserva borradores, publicaciones, controles
temporales y transiciones detectadas por el servidor.

## Composición

El sitio conserva su portada arquitectónica, las llamadas de acción y la
paleta base. La temporada añade un tratamiento detrás del contenido y un
aviso secundario. En Navidad aparecen el contador, la nieve, el calendario
de 24 días y una revelación adicional de un material existente. El
confeti se dispara después de añadir una línea al carrito. El ERP aplica
un borde de color y una etiqueta en Dashboard. El sistema mantiene los
colores de alertas y las superficies de operación.

El movimiento ambiental usa patrones distintos de luz, líneas, cinta,
ondas, plano, flores, hojas y corazones. La vista respeta el movimiento
reducido y limita efectos en pantallas compactas, acceso de datos limitado
y dispositivos con menos recursos. La nieve se carga bajo demanda, se
detiene fuera del área visible y se retira al cambiar de tema. La
configuración se conserva durante una desconexión hasta su vencimiento.

## Calendario y publicación

- El servidor resuelve los intervalos inclusivos usando `America/Lima`.
- Las reglas incluyen fechas anuales y cruzadas de año, una ocurrencia
  configurable de cualquier día de la semana dentro de un mes, Semana Santa,
  Día de la Madre, Día del Padre, Arquitectura y la campaña de Black Friday
  a Cyber Monday. También admite campañas de fecha única o intervalo manual.
- Una campaña manual publicada tiene precedencia sobre la recurrencia.
  La prioridad ordena coincidencias dentro de cada grupo. El estado
  temporal permite adelantar una campaña, restaurar el tema estándar
  o suspender el movimiento con fecha de vencimiento.
- La web usa la señal SSE del CMS y consulta solo la configuración
  estacional al recibirla. La base conserva el evento en la misma
  transacción de publicación. Los clientes también tienen actualización
  por vencimiento, regreso a la pestaña y reconexión.
- El servidor entrega únicamente las puertas ya habilitadas. Los códigos
  requieren aprobación editorial y fecha de vencimiento. Los precios y
  promociones siguen sujetos al flujo comercial existente.

## Validación local

- 37 casos del calendario, precedencia, Adviento y controles temporales.
- 2 pruebas de integración con PostgreSQL 17 local y 6 del publicador,
  los ajustes y los permisos del CMS.
- 12 pruebas de navegador del sitio, con flujos previos de Construcción,
  Materiales y Cotización. Se verificaron el modo PWA, movimiento reducido,
  expiración, desconexión y reconexión. También pasaron las 30 pruebas
  unitarias focalizadas de Inicio, CMS, ficha y calculadora.
- 2 pruebas de navegador del editor ERP en móvil y escritorio. Editan
  una regla, verifican la vista previa, guardan borrador y publican
  en dos pasos. Las 8 pruebas unitarias focalizadas del ERP también pasaron.
- Dashboard en modo claro móvil y oscuro de escritorio conserva la acción
  de actualizar indicadores. Axe pasó el contraste con Navidad activa.
- 8 combinaciones de Inicio con perfiles de móvil, tablet, escritorio y
  pantalla amplia. Los resultados automatizados de contraste y geometría
  están en `validacion.json`.
- La compilación pública se sirvió por HTTPS local y se verificó una
  recarga sin conexión, controlada por el service worker, con el tema de
  Navidad recuperado desde la última configuración publicada.

## Puesta en servicio

Aplicar `backend/migrations/20261223_cms_temporadas.sql` antes de iniciar
el backend con validación de esquema. Luego desplegar el servidor y ambos
clientes. El seguimiento siembra el calendario inicial en PostgreSQL y
registra las transiciones. Las comprobaciones de este informe se ejecutaron
en una base local aislada y Chromium. Los estados de la réplica HTML usan
datos de demostración.

## Seguimiento visual y de producción

- La suite unitaria completa del sitio ya pasa sus 86 pruebas en 27
  archivos. El objetivo `test` de Angular carga la configuración
  de Vitest con un solo trabajador mediante `runnerConfig`.
- La migración se ejecutó dos veces en la base aislada
  `erppoli_it_temporadas`. Se verificaron la tabla y los tres índices.
  La aplicación del SQL de producción corresponde a la rama coordinada
  por el equipo.
- La dirección pública documentada de Vercel devuelve la aplicación
  del ERP. Render devolvió HTTP 503 tanto en su ruta de salud como en
  la consulta pública de temporadas. La verificación de la versión
  publicada depende del despliegue del equipo.
- `/?vista-temporada=navidad` en la web y
  `/login?vista-temporada=navidad` en el ERP muestran una vista previa
  señalizada aunque la API esté caída. Se puede salir por el enlace
  que elimina la consulta. La muestra es visual y temporal, sin
  cuenta regresiva, puertas ni cambios en los datos publicados.
- La vista previa pasó ocho comprobaciones de tamaño y tema en el
  ERP y la web, con contraste automatizado y sin desbordamientos.
  También se comprobó la recarga de la PWA compilada sin conexión
  bajo HTTPS local con el service worker activo.
- Capturas móviles de la vista previa en [ERP claro](./previa-erp-claro.jpg),
  [ERP oscuro](./previa-erp-oscuro.jpg), [web clara](./previa-web-claro.jpg)
  y [web oscura](./previa-web-oscuro.jpg).
