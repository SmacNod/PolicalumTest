# POLICALUM ERP · IA, documentos y Kardex

## Antes del despliegue

Usar el backend de backend/ que compila backend/Dockerfile y Angular en frontend/. Validar primero con una copia aislada del esquema y datos de prueba. Hacer respaldo y coordinar un despliegue sin escritores de la versión anterior. La configuración de Hibernate por defecto permite actualizar el esquema al iniciar, pero las tablas JDBC requieren scripts explícitos. Para controlar el esquema manualmente, revisar DDL_AUTO antes de arrancar.

Aplicar una vez por base, dentro de una transacción y con parada ante error, los siguientes archivos aditivos de la carpeta sql. El orden sugerido es el siguiente.

1. [Equivalencias](../sql/20261203_equivalencias.sql) guarda la presentación comercial sin rellenar el pasado.
2. [Avisos](../sql/20261203_avisos.sql) añade la sede y las lecturas individuales.
3. [Biblioteca](../sql/20261203_biblioteca.sql) añade documentos, fragmentos y búsqueda textual en español.
4. [Piezas](../sql/20261203_piezas.sql) añade formatos, piezas y eventos. El control queda desactivado por defecto.

El [script vectorial opcional](../sql/20261203_vector_opcional.sql) requiere pgvector instalado en el servidor y privilegios para habilitar la extensión. Omitirlo para operar solo con búsqueda de texto. Si hay que revertir la aplicación, evitar escrituras con la versión anterior en almacenes que ya controlen piezas. Conservar las tablas y conciliar los movimientos antes de reabrir la operación.

## Configuración y privacidad

Usar la [plantilla sin claves](ia-kardex.env.example) en el entorno de Spring. AI_BASE_URL acepta HTTPS en openrouter.ai, con puerto predeterminado o 443. AI_TIMEOUT se expresa en segundos y se limita a 5–120, con 45 por defecto. OPENROUTER_MODEL y OPENROUTER_VISION_MODEL prevalecen sobre AI_MODEL y AI_VISION_MODEL. openrouter/auto puede tener costo y cambiar de modelo. El modelo de texto necesita herramientas para consultas abiertas con datos del ERP. El modelo visual necesita soporte para los adjuntos utilizados.

El chat retiene temporalmente hasta 40 mensajes en la interfaz y cambia de contexto por usuario, rol o sede. Los comandos de la tabla se procesan en el ERP. Una pregunta libre puede enviar el mensaje actual a OpenRouter, junto al rol, alcance general de sede, pantalla e instrucciones del sistema. Los resultados se presentan localmente y se excluyen del historial enviado al proveedor. Evitar pegar información privada en preguntas libres. La acción de interpretar transmite el texto seleccionado y la de analizar transmite el archivo completo y la instrucción. Se admite PNG, JPEG o PDF hasta 2 MB. La voz permanece en el navegador y depende de sus servicios.

Las herramientas del modelo son de lectura. El backend revalida permisos y calcula los indicadores. El contenido de una fuente o una respuesta generada no otorga permisos. La protección depende también de la validación en el servidor y la revisión humana. El límite de chat, interpretación y análisis es de 10 consultas por usuario y minuto por instancia. Las vistas previas de cotización y piezas duran 10 minutos en memoria, son de un solo uso y requieren la misma instancia. Si la conexión se corta al confirmar, consultar el listado antes de generar otra vista.

Los eventos ia_local, ia_tool e ia_proveedor permiten correlacionar la ejecución y duración. El proveedor aporta el estado HTTP y, cuando existen, tokens y costo. Un valor ausente no equivale a costo cero. Con archivos de Logback se configuran 10 MB por archivo, siete periodos y 70 MB en total. Configurar la retención del colector si se usa salida de consola. Se mantienen registros estructurados sin publicar endpoints adicionales de Actuator.

## Comprobación funcional en un entorno de prueba

| Acción | Resultado esperado |
| --- | --- |
| Preguntar «¿Qué puedes hacer?» | Herramientas según permisos, incluso sin clave |
| Escribir «stock PC01» o «fracciones PC01» | Sustituir PC01 por el SKU de prueba. Si hay varias coincidencias se solicita elegir |
| Escribir «stock crítico» o «menor stock» | Hasta 20 saldos por producto y almacén en el alcance permitido |
| Escribir «despacho 2 PC01» | Simulación por almacén en unidades base y conteo por factor cuando existe |
| Abrir Cotizaciones y pulsar Cobertura | Demanda potencial con factores actuales, saldo equivalente, faltante y piezas. No se crea una reserva ni se garantiza el despacho |
| Escribir «cotizaciones pendientes», «seguimiento» o «vencimientos» | Pendientes, emitidas o vigencias de cotizaciones entre hoy y los siguientes siete días según la fecha de Lima |
| Escribir «clientes frecuentes» | Hasta diez clientes con dos o más ventas completadas en 90 días. El trabajador solo ve ventas propias de su sede |
| Escribir «biblioteca devoluciones» | Hasta cuatro extractos de fuentes aprobadas, con título, versión, página y sección |
| Preparar una propuesta y confirmar | El servidor revisa las líneas y precios y crea una cotización EMITIDA. La vista previa no es un borrador persistente |

En Roles, habilitar las lecturas de los módulos necesarios. Para buscar por nombre o SKU se necesita productos.leer además de inventario.leer o fracciones.leer. Cobertura requiere cotizaciones.leer e inventario.leer. Clientes frecuentes requiere ventas.leer y clientes.leer. Los multifuncionales con cotizaciones.leer pueden consultar pendientes web de su propia sede. La aprobación queda en administración. No se envían mensajes a clientes.

Probar con dos trabajadores de la misma sede y un tercero de otra sede. Con notificaciones.leer y la lectura del módulo correspondiente, verificar los avisos de la sede. Con notificaciones.gestionar, leer o archivar desde una cuenta y comprobar que la otra conserva su estado. Los avisos antiguos de stock o cotización sin sede se restringen a administración.

## Biblioteca interna

En el centro de IA, abrir Biblioteca interna y Administrar documentos como administrador. Registrar título, versión numérica, vigencia, sede opcional y visibilidad para trabajadores. Cargar hasta 50 fragmentos de texto de 2000 caracteres con página y sección. Guardar, revisar y confirmar la aprobación. Para títulos independientes por sede, emplear nombres distintos. El título identifica una familia de versiones en toda la empresa. Se toma la versión aprobada de mayor número cuya fecha inicial ya llegó. Al retirarla o vencer, las previas no se reactivan.

Con biblioteca.leer, un trabajador con sede puede buscar los documentos habilitados para trabajadores de esa sede o de todas. Abrir fuente vuelve a comprobar acceso y vigencia. Probar la retirada y volver a consultar. La búsqueda textual usa PostgreSQL y devuelve extractos verificables. La carga es manual, sin extracción masiva de archivos. El chat usa recuperación textual y responde con fragmentos locales, sin síntesis externa.

Para búsqueda semántica, instalar [pgvector](https://github.com/pgvector/pgvector) para la versión de PostgreSQL utilizada y ejecutar el script opcional después de la biblioteca. Instalar Ollama en el mismo entorno de red local del proceso Java, descargar el modelo con `ollama pull embeddinggemma` y comprobar [la API de embeddings](https://docs.ollama.com/api/embed) en `http://127.0.0.1:11434/api/embed`. Dentro de un contenedor esa dirección corresponde al contenedor. Definir AI_EMBEDDING_LOCAL=embeddinggemma, reiniciar el backend y pulsar Indexar localmente por versión. Buscar con Vector local y verificar las fuentes. Se exigen 768 valores finitos por fragmento. La búsqueda usa distancia coseno y solo fragmentos indexados. Si falta un requisito, dejar desmarcada la opción y usar texto.

## Inventario y piezas

El saldo base admite ocho enteros y cuatro decimales. Se rechaza una conversión que perdería precisión. Las nuevas operaciones guardan el factor histórico. Probar una venta fraccionada, modificar el factor del catálogo y comprobar una devolución parcial. En operaciones antiguas con fracción y factor desconocido, verificar la evidencia histórica antes de completar el dato. Las anulaciones se apoyan en los movimientos originales.

En Piezas y cortes elegir un producto y un almacén que ya tenga saldo. Para un saldo de 1, usar por ejemplo un formato de 100 × 100 cm y registrar una pieza real de esas medidas. Revisar y confirmar el conteo. Solo se activa si la suma coincide exactamente con el saldo. Un saldo cero admite lista vacía. El máximo es 1000 piezas iniciales. La activación es por producto y almacén y no dispone de desactivación desde la interfaz.

Previsualizar y confirmar un corte a 50 cm sobre el largo y luego cortar cada mitad a 50 cm sobre el ancho. El saldo sigue en 1 y quedan cuatro piezas de factor 0,25. La venta de una entera debe fallar. Vender una presentación de un cuarto y devolverla debe restituir la pieza trazada. Los cortes rectos producen dos rectángulos, sin pérdida por espesor de corte. Solo se aceptan factores de área representables a cuatro decimales.

En el control físico, el consumo automático selecciona por factor exacto y cantidad entera de presentaciones, hasta 1000 por movimiento. Verificar manualmente la orientación y las medidas si dos piezas del mismo factor tienen formas distintas. Las entradas ordinarias usan piezas completas. Se rechazan entradas fraccionadas sin dimensiones acreditadas. Las transferencias físicas exigen unidades base enteras y ambos almacenes con el mismo formato y unidad. Los productos sin control de piezas mantienen la operación decimal.

## Pruebas reproducibles

Desde backend/, con Java 17, ejecutar la selección unitaria en PowerShell.

```powershell
.\mvnw.cmd test "-Dtest=EquivalenciaTest,AsistenteServiceTest,PropuestaCotizacionServiceTest,StockServiceImplTest,StockOperacionServiceImplTest,CatalogoFraccionServiceImplTest,CalculoCotizacionTest,CotizacionServiceImplTest,KardexServiceImplTest,CompraServiceImplTest,VentaServiceImplTest,DevolucionServiceImplTest,AvisosTest,CotizacionPermissionControllerTest,NotificacionPermissionControllerTest,ProductoServiceImplTest"
```

Las cuatro pruebas JDBC de OperacionesLocalesTest son optativas y requieren un clúster PostgreSQL desechable exclusivo en 127.0.0.1, puerto 55473, base postgres, usuario erp_pruebas y directorio que contenga policalum-test-. El usuario necesita crear esquemas de prueba. La suite crea tablas mínimas con datos ficticios y ejecuta dos veces los cuatro scripts obligatorios. En ese entorno usar `.\mvnw.cmd test "-Dprueba.local=true" "-Dtest=OperacionesLocalesTest"`. Detener el clúster de prueba al finalizar. No apuntar estas pruebas a una base compartida.

Desde frontend ejecutar `npm test -- --watch=false` y `npm run build`. Completar en una sesión autenticada de pruebas con navegación entre panel y centro, cambio de usuario, temas claro y oscuro y pantalla móvil. La prueba de componentes en DOM simulado no verifica la geometría en navegador.
