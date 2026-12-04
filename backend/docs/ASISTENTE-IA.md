# Asistente de IA

Consulta primero la [guía de despliegue y prueba de IA y Kardex](IA-KARDEX.md). El asistente usa OpenRouter desde el backend para preguntas abiertas, interpretación de texto y análisis de adjuntos. Desde backend/ en PowerShell, define las variables antes de iniciar Spring Boot en la misma terminal:

```powershell
$env:OPENROUTER_API_KEY = 'TU_CLAVE'
$env:AI_MODEL = 'openrouter/auto'
$env:AI_VISION_MODEL = 'openrouter/auto'
.\mvnw.cmd spring-boot:run
```

Configura las variables en el entorno del backend. Evita guardar claves en Git o Angular. Las consultas locales de inventario, cobertura y biblioteca funcionan sin clave. OpenRouter recibe el texto actual de las preguntas abiertas, el texto que se pide interpretar o el adjunto que se elige analizar. El servidor excluye los turnos previos y los resultados de las herramientas.

La voz depende del navegador, sus permisos y el contexto seguro. El dictado puede usar servicios del navegador. Al confirmar una propuesta se emite una cotización. Revisa la vista previa y el listado si pierdes la conexión al confirmar.
