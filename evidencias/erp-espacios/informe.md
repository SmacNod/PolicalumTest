# Policalum ERP · Acceso y espacios de trabajo

| Evidencia | Escritorio claro | Móvil oscuro |
| --- | --- | --- |
| Acceso anterior | [1440 px](antes-acceso-1440.jpg) | [390 px](antes-acceso-390.jpg) |
| Acceso actualizado | [1440 px](despues-acceso-1440.jpg) | [390 px](despues-acceso-390.jpg) |
| Acceso en pantalla de poca altura | | [320 × 480 px](acceso-320-desplazado.jpg) |
| Cubierta interactiva | [Despiece Three.js](acceso-tres-d-1440.jpg) | |
| Destino del acceso | [Selección de sede tras el barrido](seleccion-sede-1440.jpg) | |
| Dashboard | [Claro](inicio-1440.jpg) | [Oscuro](inicio-390.jpg) |
| Notificaciones | [Claro](notificaciones-1440.jpg) | [Oscuro](notificaciones-390.jpg) |
| Cotizaciones | [Claro](cotizaciones-1440.jpg) | [Oscuro](cotizaciones-390.jpg) |
| Portafolio web | [Claro](portafolio-1440.jpg) | [Oscuro](portafolio-390.jpg) |
| Stock | [Claro](stock-1440.jpg) | [Oscuro](stock-390.jpg) |
| Compras | [Claro](compras-1440.jpg) | [Oscuro](compras-390.jpg) |
| Centro de Reportes | [Claro](reportes-1440.jpg) | [Oscuro](reportes-390.jpg) |
| Personal | [Claro](personal-1440.jpg) | [Oscuro](personal-390.jpg) |
| Auditoría | [Claro](auditoria-1440.jpg) | [Oscuro](auditoria-390.jpg) |

La navegación, el icono de módulo y el tratamiento de superficies comparten ocho identidades: control, transacciones, relaciones, inventario, logística, análisis, equipo y gobierno. Cada ruta conserva su estructura funcional. El catálogo de reportes y la bandeja de notificaciones tienen composiciones propias.

El login usa una fotografía de referencia que ya existía como recurso de Policalum. La cubierta de Three.js se puede rotar con el puntero o las flechas. La escena vuelve a reposo después de cada cambio. El acceso en pantallas compactas prioriza el formulario. El barrido acompaña la transición a la selección de sede después de autenticarse y se omite con movimiento reducido.

Ante un fallo de conexión, el ingreso queda disponible para reintentar desde el formulario. Se retiraron el temporizador de reintentos y el porcentaje estimado. En el área de trabajo, el aviso de conexión aparece debajo del encabezado. La actualización de la aplicación instalada se aplica a petición.

Las capturas se tomaron en Chromium local con datos de prueba. Consulta las [mediciones de geometría y contraste](mediciones.json).

- Kardex y las demás cuadrículas de módulo limitan sus columnas al espacio disponible. Las tablas anchas conservan su propio desplazamiento.
- El acceso y las pantallas fuera del área de trabajo admiten desplazamiento vertical cuando su contenido supera la altura de la pantalla.
- Axe no detectó fallos de contraste en las 18 combinaciones de vista y tema incluidas en las mediciones. Se corrigió durante la revisión el texto auxiliar de Portafolio Web en claro.
- La matriz recorrió 37 rutas en Chromium de escritorio claro y móvil oscuro. Se aprobaron 26 pruebas de navegador entre la suite del ERP, la verificación de poca altura y la prueba de PWA. Se omitió en móvil la prueba del menú lateral contraído, propia de escritorio. También se aprobaron nueve pruebas unitarias.
- La compilación conserva avisos de tamaño en hojas de estilos existentes y un aviso del paquete QR. La réplica local del ERP contiene 192 capturas. Se abrió y se comprobó el cambio de tema del Centro de Reportes.
