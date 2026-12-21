# POLICALUM 2027 · Matriz de movimiento

**Existe** se refiere a un patrón localizado en la implementación. **Ajustar** indica una técnica que requiere una comprobación específica de interacción. **Piloto** identifica una idea acotada que depende de la vista o sus recursos. **Reservar** aplaza técnicas que no aportan al flujo actual. La clasificación no implica que se hayan probado los 140 efectos en ejecución.

El sitio usa movimiento editorial y una escena 3D bajo demanda. El ERP pone el énfasis en estados, foco y respuesta a acciones. Los efectos decorativos deben tener un estado estático equivalente con movimiento reducido.

## Transiciones y navegación

| N.º | Efecto | Estado | Vista y aplicación |
|---:|---|---|---|
| 1 | Page Transitions | Ajustar | Router del sitio, transición breve y cancelable. |
| 2 | Clip-path Page Reveal | Piloto | Piloto en Proyectos si mejora el cambio de contexto. |
| 3 | Curtain Reveal | Reservar | Reservar para una presentación editorial puntual. |
| 4 | Directional Wipe | Piloto | Explorar solo en el cambio de una galería. |
| 5 | Crossfade Transition | Existe | Entrada y salida en la navegación del sitio. |
| 6 | Morphing Page Transition | Reservar | Priorizar continuidad legible entre rutas. |
| 7 | Shared Element Transition | Ajustar | Verificar tarjeta y foto de ficha con ambos temas. |
| 8 | Smooth Scroll | Ajustar | Conservar anclas y restaurar el historial del sitio. |
| 9 | Route-based Animation | Existe | Entrada de títulos en héroes del sitio. |
| 10 | Section-to-Section Transition | Piloto | Proyectos o Proceso mediante enlaces de sección. |

## Revelado

| N.º | Efecto | Estado | Vista y aplicación |
|---:|---|---|---|
| 11 | Clip-path Reveal | Existe | Máscaras de las familias de materiales. |
| 12 | Image Mask Reveal | Existe | Fotografías del catálogo editorial. |
| 13 | Circular Reveal | Reservar | Sin tarea asociada en producción. |
| 14 | Diagonal Reveal | Existe | Dirección disponible en los revelados del sitio. |
| 15 | Split Reveal | Piloto | Solo en una comparación de acabados con dos imágenes. |
| 16 | Bottom-to-Top Reveal | Existe | Entrada vertical de tarjetas y bloques. |
| 17 | Left-to-Right Reveal | Existe | Bloques de Contacto. |
| 18 | Stagger Animation | Existe | Grupos de tarjetas y capas. |
| 19 | Fade-in / Fade-out | Existe | Fundidos en navegación y feedback. |
| 20 | Blur-to-Focus Reveal | Reservar | Evitar ocultar texto o fotografías útiles durante la carga. |
| 21 | Scale Reveal | Existe | Escala moderada en entradas e imágenes. |
| 22 | Line Reveal | Piloto | Marcador de etapa en Proceso. |
| 23 | SVG Path Drawing | Piloto | Diagrama técnico de cubierta, si existe un trazado vectorial. |

## Tipografía

| N.º | Efecto | Estado | Vista y aplicación |
|---:|---|---|---|
| 24 | Text Reveal | Existe | Encabezados editoriales mediante revelado de bloque. |
| 25 | Character Reveal | Reservar | Conservar texto estable, seleccionable y legible. |
| 26 | Word-by-Word Reveal | Reservar | Evitar retrasar mensajes y CTA. |
| 27 | Split Text Animation | Reservar | Usar el bloque completo en las pantallas actuales. |
| 28 | Text Mask Animation | Piloto | Probar únicamente con una etiqueta corta editorial. |
| 29 | Kinetic Typography | Reservar | Reservar para material audiovisual separado. |
| 30 | Animated Text Highlight | Piloto | Indicar una característica seleccionada en la ficha. |
| 31 | Scroll-triggered Typography | Existe | Encabezados con ScrollTrigger. |
| 32 | Text Morphing | Reservar | Estados de operación siempre con etiquetas estables. |

## 3D y transformaciones

| N.º | Efecto | Estado | Vista y aplicación |
|---:|---|---|---|
| 33 | 3D Transformations | Existe | Transformaciones del conjunto de cubierta en el visor. |
| 34 | 3D Card Tilt | Reservar | Las tarjetas comerciales y tablas mantienen posición estable. |
| 35 | 3D Parallax | Piloto | Profundidad en una escena con alternativa 2D. |
| 36 | 3D Perspective | Existe | Cámara de perspectiva en Construcción. |
| 37 | 3D Object Rotation | Piloto | Añadir control explícito de orientación si mejora la inspección. |
| 38 | 3D Product Showcase | Piloto | Familia representativa con activos aprobados. |
| 39 | 3D Layer Separation | Existe | Separación de la cubierta en el visor. |
| 40 | 3D Exploded View | Existe | Despiece opcional del montaje. |
| 41 | 3D Assembly Animation | Existe | Etapas del montaje en Construcción. |
| 42 | 3D Morphing | Reservar | La geometría de una pieza debe permanecer reconocible. |
| 43 | 3D Camera Movement | Piloto | Vista de inspección elegida por el usuario. |
| 44 | Depth of Field | Reservar | Las piezas y etiquetas técnicas deben permanecer nítidas. |
| 45 | 3D Interactive Hover | Reservar | Priorizar controles táctiles y de teclado. |
| 46 | Scroll-driven 3D Animation | Reservar | El visor se controla con botones y etapas. |
| 47 | 3D Model Viewer | Existe | Construcción en escritorio compatible. |
| 48 | 3D Material Visualization | Existe | Vista conceptual de policarbonato, metal y fijaciones. |

## Desplazamiento

| N.º | Efecto | Estado | Vista y aplicación |
|---:|---|---|---|
| 49 | Scroll Zoom | Existe | Zoom moderado en tarjetas panorámicas. |
| 50 | Scroll Reveal | Existe | Tarjetas, secciones y pie del sitio. |
| 51 | Scroll Parallax | Existe | Capa de imagen del hero. |
| 52 | Scroll Scrubbing | Existe | Progreso acotado en hero y panorama. |
| 53 | Sticky Horizontal Scroll | Reservar | Mantener desplazamiento convencional en pantallas pequeñas. |
| 54 | Horizontal Scrolling | Existe | Bandas de proyectos o productos cuando corresponde. |
| 55 | Pinned Sections | Piloto | Solo si una secuencia sigue disponible al salir con teclado. |
| 56 | Scroll Progress Animation | Existe | Indicador superior del documento. |
| 57 | Image Sequence Scroll | Piloto | Alternativa ligera a una secuencia de montaje si existen imágenes. |
| 58 | Scroll-controlled Morphing | Reservar | Evitar cambios de forma durante lectura. |
| 59 | Scroll-triggered Background Transition | Piloto | Separar secciones de un proyecto con fotos reales. |
| 60 | Card Stacking | Reservar | Evitar ocultar contenido de tarjetas o acciones. |
| 61 | Horizontal Storytelling | Piloto | Probar una galería narrativa sin secuestrar el scroll. |
| 62 | Scroll-based Camera Movement | Reservar | El recorrido de cámara se controlaría desde el visor. |

## Imágenes y galerías

| N.º | Efecto | Estado | Vista y aplicación |
|---:|---|---|---|
| 63 | Image Zoom | Existe | Imágenes de familia y panoramas. |
| 64 | Image Expansion | Piloto | Ampliación explícita de foto de producto. |
| 65 | Image Parallax | Existe | Imagen del hero con recorrido según dispositivo. |
| 66 | Image Wipe | Piloto | Cambio entre dos vistas comparables. |
| 67 | Image Crossfade | Ajustar | Comprobar el cambio de fotos del visor de proyectos. |
| 68 | Image Sequence | Piloto | Usar recursos reales del mismo montaje. |
| 69 | Image Comparison Slider | Piloto | Solo con dos fotos comparables y control por teclado. |
| 70 | Image Stacking | Reservar | Conservar visibles las miniaturas y el contenido. |
| 71 | Image-to-Image Morphing | Reservar | Evitar interpolar formas reales del producto. |
| 72 | Interactive Image Gallery | Existe | Proyectos y detalle de producto. |
| 73 | Cinematic Image Transition | Piloto | Una demostración en Proyectos con alternativa estática. |
| 74 | Full-screen Image Reveal | Piloto | Galería a pantalla completa por acción explícita. |

## Interfaz

| N.º | Efecto | Estado | Vista y aplicación |
|---:|---|---|---|
| 75 | Magnetic Buttons | Reservar | Los objetivos táctiles y el puntero permanecen previsibles. |
| 76 | Hover Lift | Existe | Tarjetas públicas, reservado para puntero preciso cuando se ajuste. |
| 77 | Animated Underline | Existe | Indicador en enlaces de navegación del sitio. |
| 78 | Border Animation | Existe | Respuesta de borde en controles y KPI del ERP. |
| 79 | Button Morphing | Reservar | Conservar anchura y nombre de las acciones. |
| 80 | Ripple Effect | Reservar | Resaltar con cambio breve de superficie. |
| 81 | Cursor Follow | Reservar | El cursor se mantiene nativo. |
| 82 | Custom Cursor | Reservar | El cursor se mantiene nativo. |
| 83 | Animated Navigation Indicator | Existe | Estado activo en la navegación pública. |
| 84 | Menu Reveal | Ajustar | Validar aperturas repetidas y Escape en el menú móvil. |
| 85 | Modal Morphing | Piloto | Solo cuando exista continuidad clara entre disparador y detalle. |
| 86 | Drawer Transition | Ajustar | Filtro de Materiales y futuro detalle lateral del ERP. |
| 87 | Accordion Animation | Ajustar | FAQ, conservar foco y acceso al contenido. |
| 88 | Tab Transition | Ajustar | Pestañas de aplicaciones y ERP con cambio de estado breve. |
| 89 | Toggle Animation | Existe | Retroalimentación visual de selección en controles. |
| 90 | Loading Animation | Existe | Indicadores de carga de las aplicaciones. |
| 91 | Skeleton Reveal | Existe | Estados de carga en módulos existentes. |
| 92 | Cart Animation | Existe | Feedback de líneas y operaciones del carrito. |
| 93 | Form Feedback Animation | Existe | Feedback visual y pasos de solicitud. |
| 94 | Toast Notification Animation | Ajustar | Verificar persistencia y lectura de avisos. |
| 95 | Interactive Hover States | Existe | Controles y tarjetas con estado de foco en el piloto. |

## Profundidad y ambiente

| N.º | Efecto | Estado | Vista y aplicación |
|---:|---|---|---|
| 96 | Multi-layer Parallax | Piloto | Una fotografía y una segunda capa sobria en Inicio. |
| 97 | Floating Elements | Ajustar | Accesos flotantes existentes, revisar superposición antes de animar. |
| 98 | Ambient Motion | Reservar | Pantallas de lectura y de trabajo con fondo estable. |
| 99 | Animated Gradients | Reservar | Degradados estáticos en el piloto visual. |
| 100 | Background Movement | Existe | Desplazamiento de imagen del hero. |
| 101 | Light Sweep | Existe | Efecto breve al apuntar a un botón del sitio. |
| 102 | Glassmorphism Transition | Reservar | Priorizar superficies legibles y coste bajo. |
| 103 | Animated Shadows | Existe | Feedback breve de KPI del ERP. |
| 104 | Perspective Depth | Existe | Profundidad en el visor optativo. |
| 105 | Particle Effects | Reservar | Sin propósito operativo ni comercial inmediato. |
| 106 | SVG Line Animation | Piloto | Usar en el esquema técnico de etapas. |
| 107 | Architectural Wireframe Animation | Piloto | Una vista esquemática verificable de la cubierta. |

## Datos y contenido

| N.º | Efecto | Estado | Vista y aplicación |
|---:|---|---|---|
| 108 | Count-up Animation | Existe | Contadores del hero con datos del sitio. |
| 109 | Number Morphing | Reservar | Conservar dígitos exactos en el ERP. |
| 110 | Animated Statistics | Piloto | Evaluar una transición de gráfico al cambiar período. |
| 111 | Progress Bar Animation | Existe | Progreso de lectura y pasos. |
| 112 | Circular Progress Animation | Reservar | Las tareas actuales ya tienen indicadores lineales o textuales. |
| 113 | Timeline Animation | Piloto | Secuencia explícita de instalación en Proceso. |
| 114 | Sequential Content Reveal | Existe | Capas, tarjetas y etapas del sitio. |
| 115 | Data-driven Animation | Existe | Contadores alimentados por datos publicados. |
| 116 | Dynamic Counter Transition | Ajustar | Probar actualización del dato sin dejar una cifra intermedia obsoleta. |

## Policalum

| N.º | Efecto | Estado | Vista y aplicación |
|---:|---|---|---|
| 117 | Exploded Assembly de estructuras | Existe | Visor optativo de Construcción. |
| 118 | Montaje progresivo de cubiertas | Existe | Etapas ilustradas y escena opcional. |
| 119 | Separación de capas de policarbonato | Existe | Control de separación del conjunto. |
| 120 | Ensamblaje de perfiles de aluminio | Existe | Etapa de perfiles del modelo conceptual. |
| 121 | Transparencia progresiva de materiales | Piloto | Explorar un selector, conservando la etiqueta del acabado. |
| 122 | Simulación de incidencia de luz | Piloto | Vista conceptual con una luz seleccionable, sin prometer prestaciones. |
| 123 | Reflejos dinámicos sobre superficies | Piloto | Solo en un modelo representativo y con prueba de rendimiento. |
| 124 | Visualización 3D de policarbonato | Existe | Plancha translúcida del visor conceptual. |
| 125 | Transformación de estructuras arquitectónicas | Piloto | Variantes de montaje con geometría verificada. |
| 126 | Recorrido 3D por proyectos | Piloto | Depende de disponer de un modelo del proyecto. |
| 127 | Comparación visual antes/después | Piloto | Depende de fotografías del mismo trabajo. |
| 128 | Despiece interactivo de componentes | Existe | Componentes visibles por etapas. |
| 129 | Animación de instalación por etapas | Existe | Etapas del visor y sus alternativas ilustradas. |
| 130 | Visualización de materiales bajo distintas iluminaciones | Existe | Controles de luz del visor conceptual. |

## Avanzadas

| N.º | Efecto | Estado | Vista y aplicación |
|---:|---|---|---|
| 131 | WebGL Effects | Existe | Renderizado acotado al visor de Construcción. |
| 132 | Three.js 3D Experience | Existe | Motor 3D existente de la escena. |
| 133 | Interactive 3D Model | Existe | Controles de etapas, separación e iluminación. |
| 134 | Real-time Material Rendering | Existe | Materiales del visor conceptual. |
| 135 | Environment Mapping | Piloto | Solo con un entorno útil y optimizado. |
| 136 | 3D Scroll Storytelling | Reservar | La historia debe poder recorrerse con botones y lectura. |
| 137 | WebGL Image Distortion | Reservar | Mantener fotos de materiales fieles. |
| 138 | Shader-based Transitions | Reservar | La transición CSS actual cubre la navegación. |
| 139 | Fluid Distortion Effects | Reservar | Evitar efectos que oculten estructura o texto. |
| 140 | Interactive 3D Product Configurator | Piloto | Piloto después de validar activos, combinaciones y alternativa 2D. |
