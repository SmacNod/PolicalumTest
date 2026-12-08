# Asistente de IA

Consulta primero la [guía de despliegue y prueba de IA y Kardex](IA-KARDEX.md). El asistente usa OpenRouter desde el backend para preguntas abiertas, interpretación de texto y análisis de adjuntos. Desde backend/ en PowerShell, define las variables antes de iniciar Spring Boot en la misma terminal:

```powershell
$env:OPENROUTER_API_KEY = 'TU_CLAVE'
$env:AI_MODEL = 'openrouter/auto'
$env:AI_VISION_MODEL = 'openrouter/auto'
.\mvnw.cmd spring-boot:run
```

Configura las variables en el entorno del backend. Evita guardar claves en Git o Angular. Las consultas locales de inventario, cobertura y biblioteca funcionan sin clave. OpenRouter recibe el texto actual de las preguntas abiertas, el texto que se pide interpretar o el adjunto que se elige analizar. El servidor excluye las respuestas previas y los resultados de las herramientas.

Para conservar el tema de una conversación, el chat envía a OpenRouter hasta tres preguntas anteriores escritas por el usuario, además de la consulta actual. No envía las respuestas ni los resultados del ERP. No escribas datos sensibles en las preguntas si no deseas compartirlos con el proveedor. El historial se mantiene solo en la sesión del navegador y se separa al cambiar de usuario, rol o sede.

El reporte de ventas utiliza el permiso finanzas/ver_reportes y calcula los importes mediante ReporteService. El multifuncional consulta sus propias ventas de su sede. El administrador puede consultar por periodo y, si proporciona identificadores válidos, por sede o vendedor. Las devoluciones no se restan cuando el filtro por vendedor no permite atribuirlas; la respuesta incluye la advertencia. El resumen de cotizaciones muestra hasta diez registros por estado y página. Los nombres de clientes requieren el permiso clientes/leer. Las herramientas son de lectura y aplican de nuevo los permisos antes de ejecutarse.

Una pregunta que solicite más de cinco herramientas presenta las primeras cinco y pide dividir el resto. Para consultas amplias conviene elegir un tema y período, por ejemplo «mis ventas de este mes» o «cotizaciones emitidas, página 2». El modelo puede no interpretar correctamente la intención. Verifica las cifras en los módulos del ERP.

La voz depende del navegador, sus permisos y el contexto seguro. El dictado puede usar servicios del navegador. Al confirmar una propuesta se emite una cotización. Revisa la vista previa y el listado si pierdes la conexión al confirmar.
