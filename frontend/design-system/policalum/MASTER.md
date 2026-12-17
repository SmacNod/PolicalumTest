# POLICALUM — Industrial Premium Design System

## Alcance y regla de preservación

Un solo lenguaje visual para los 37 módulos de negocio, el shell autenticado y el login. Rutas, permisos, servicios/API, valores, cálculos, inventario, fracciones comerciales, caja, facturación SUNAT y validaciones permanecen intactos salvo el destino inicial a Caja, solicitado expresamente. No se incorporan datos de muestra como sustituto de datos reales.

La auditoría de 39 unidades encontró patrones reutilizables sólidos —`app-page-header`, `app-filter-bar`, `app-form-field`, `app-select`, `app-data-table`, `app-modal`, `app-confirm-dialog`, `app-stat-card`, gráficos y feedback compartido—, mientras muchas hojas locales no definen estilos. Por ello la base global y esos componentes son el principal punto de cobertura. El POS ya tiene dos zonas y utiliza productos/fracciones reales; el catálogo actual es tabla y reutiliza imágenes reales; el dashboard ya consume servicios reales y no debe inventar métricas ausentes. Los cambios de acciones de tabla conservarán sus handlers, permisos y confirmaciones.

## Dirección visual

**Lenguaje:** POLICALUM Industrial Premium. Una interfaz de control comercial construida en torno a perfiles de aluminio y policarbonato: alineación de precisión, líneas de canto como aluminio cepillado, paneles sólidos y azul de marca. El vidrio arquitectónico se limita a overlays y dropdowns donde aporta separación; no se usa blur decorativo en cada tarjeta. Nada de negro absoluto, gradientes multicolor, sombras flotantes exageradas ni módulos con paletas independientes.

**Elemento distintivo:** el riel de navegación azul grafito, con el módulo activo señalado por un disco azul alrededor del icono y una etiqueta de texto clara; en el modo contraído la misma selección queda reconocible con tooltip. El resto del ERP es plano, bien alineado y calmado.

### Paleta base

| Token | Corporate Light | Anodized Dark |
|---|---|---|
| Fondo de trabajo | `#F1F4F7` | `#151F2A` |
| Superficie | `#FFFFFF` | `#202D3A` |
| Superficie elevada | `#F7F9FB` | `#293846` |
| Texto | `#172635` | `#F1F5F8` |
| Texto secundario | `#526577` | `#B7C3CF` |
| Borde metálico | `#D6DFE7` | `#3A4B5A` |
| Azul POLICALUM | `#2D55AD` | `#8EB5FF` |
| Aluminio cepillado | `#AEBBC7` | `#8293A2` |

Estados semánticos emplean verde, ámbar y rojo con fondos de igual familia, y siempre texto/etiqueta además del color. La primaria es azul; no se añade naranja ni un segundo color de marca.

### Tipografía y datos

Poppins es la única familia visual y se carga con `font-display: swap`. Escala oficial: 12 px metadatos/ayudas, 14 px tablas e información secundaria, 16 px texto y formularios, 20 px encabezados de sección/tarjetas, 28 px cifras/títulos principales. Pesos 400/500/600/700. Cifras financieras usan `tabular-nums`; no se sustituye Poppins por una fuente display distinta.

### Ritmo y superficies

Base de espacio 4 px; unidades preferidas 8, 12, 16, 20, 24 y 32 px. Controles y filas compactos sin reducir objetivos táctiles en interacciones pequeñas: botones táctiles de al menos 44 px en móvil, y toda diana mantiene nombre y foco. Radios: 6 px controles, 8 px tarjetas compactas, 12 px paneles/modales; cápsula solo para chips/badges. Una sombra corta para separación, una sombra modal más profunda y bordes de 1 px. Transiciones de 140–180 ms, nunca necesarias para entender datos; respetar `prefers-reduced-motion`.

## Layout y componentes

- Shell de ancho disponible, sin marco exterior: sidebar 244 px / 72 px contraído, cabecera cercana a 58 px, contenido con padding fluido de 16–28 px.
- Desktop: navegación persistente y layouts de dos/tres columnas según densidad real; móvil: sidebar off-canvas, contenido en flujo vertical, tablas con el fallback existente y sin desbordamiento horizontal del documento.
- Atomic Design sobre componentes ya compartidos: átomos (botón, icono, campo, badge, tooltip), moléculas (búsqueda/filtros/acciones), organismos (sidebar, header, tabla, formulario, modal) y templates por módulo. No duplicar componentes ya existentes.
- Botón primario azul, secundario neutro y terciario contextual. Loading/disabled/focus/error conservan semántica y acciones. Acciones de tabla con icono solo cuando el control mantiene `aria-label`/`title` y el mismo evento.
- El tema manual guardado manda. Sin preferencia guardada, combinar tema oscuro explícito del sistema con hora local; la noche prevalece para respetar el modo nocturno y de día el modo claro. Actualizar tema sin recargar y propagar variables a todos los módulos.

## Wireframes de composición

### Shell desktop

```text
┌────────────┬─────────────────────────────────────────────────────────────┐
│ Marca / RP │ Módulo · ubicación     Búsqueda   Sede  Avisos  Tema  Perfil │
│ Grupos     ├─────────────────────────────────────────────────────────────┤
│  iconos    │ Contenido del módulo (sin marco exterior adicional)          │
│            │                                                               │
└────────────┴─────────────────────────────────────────────────────────────┘
```

### Login

```text
┌───────────────────────────────┬──────────────────────────┐
│ Logo POLICALUM                 │ Iniciar sesión           │
│ Materiales de precisión        │ Correo                   │
│ Ilustración arquitectónica     │ Contraseña / visibilidad │
│ industrial en azul y aluminio  │ Estado · Ingresar        │
└───────────────────────────────┴──────────────────────────┘
```

### POS desktop

```text
┌───────────────────────────────────────┬────────────────────────┐
│ Contexto sede/almacén/cliente         │ Carrito y líneas        │
│ Categorías · búsqueda                 │ Fracciones/cantidades   │
│ Productos con imagen y stock real     │ Cliente/comprobante     │
│                                       │ Pagos · total · Cobrar  │
└───────────────────────────────────────┴────────────────────────┘
```

En móvil el POS cambia a una columna, sin encoger selectores ni controles de pago; se prioriza el catálogo y se conserva accesible el resumen/cobro.

## Revisión del plan

El generador de estilos local sugirió un patrón Swiss/SaaS genérico con Lexend, Source Sans y acento naranja. Se rechazó porque contradice la única Poppins y el azul POLICALUM requeridos y no aporta una identidad material propia. La dirección anterior conserva la base cromática diurna existente, diferencia de forma explícita grafito anodizado y reserva las referencias a material para bordes, textura y estructura, no para efectos cosméticos.

## Criterios de validación

1. Tests y build Angular en verde; verificar cualquier cambio de ruta/tema con pruebas primero.
2. Comprobar caja predeterminada después de elegir sede, `/inicio` aún conserva dashboard y Reportes permanece separado.
3. Comprobar tema manual, preferencia del SO/hora local, POS, catálogo tabla/tarjetas y estilos globales en desktop, tablet y móvil.
4. Preservar rutas, controles, etiquetas, bindings, permisos, eventos, API y confirmaciones en las 39 áreas.
5. Revisar teclado, foco visible, contraste AA de estados y botones icon-only; reportar las brechas que no pueda confirmar automáticamente.
