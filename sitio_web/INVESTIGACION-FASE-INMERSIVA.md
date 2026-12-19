# Fase inmersiva de POLICALUM

La dirección adecuada para POLICALUM es una experiencia de materiales guiada por el desplazamiento, con el producto como protagonista y el catálogo como salida comercial. La idea memorable es que la cubierta se arma mientras la persona avanza: soporte, perfil, plancha, unión y terminación.

## Referencias que orientan la solución

El scrollytelling funciona mejor cuando la animación queda vinculada al progreso real del desplazamiento y puede avanzar o retroceder con él. Las Scroll Timelines y View Timelines formalizan este patrón y permiten mover transformaciones sin convertir el scroll en una secuencia bloqueada.[1]

La preferencia `prefers-reduced-motion` debe eliminar o sustituir desplazamientos y escalados no esenciales. POLICALUM mantiene la estructura visible sin depender del movimiento para comprender el contenido.[2]

La documentación de Three.js separa escena, materiales, animación, responsive y liberación de recursos como responsabilidades propias. La escena WebGL existente se conserva como mejora opcional, mientras que el ensamblaje nuevo tiene un fallback HTML/CSS que no necesita WebGL.[3]

Los configuradores de materiales de arquitectura priorizan cambios inmediatos de material, color y acabados, con una lectura visual del resultado y una acción clara para continuar. El laboratorio de POLICALUM aplica ese patrón a transparente, bronce y opal, sin presentar la visualización conceptual como fotografía de una obra ejecutada.[4]

## Mini design system aplicado

- **Base:** azul petróleo y grafito para las escenas inmersivas; blanco mineral para lectura y superficies de catálogo.
- **Acento:** azul hielo para foco, medidas, estados activos y llamadas a la acción.
- **Estados de material:** transparente como cuerpo cristalino, bronce como filtro cálido y opal como superficie difusora.
- **Tipografía:** titulares editoriales con alto contraste y UI sans técnica; los textos de producto se mantienen cortos y descriptivos.
- **Composición:** una escena amplia para la estructura, una lectura lateral de etapas y un laboratorio que conecta con carrito/cotizador.
- **Accesibilidad:** foco visible, botones táctiles, estados con texto además de color y fallback de movimiento reducido.

## Implementación de esta fase

`app-material-lab` añade una escena de ensamblaje progresivo y un laboratorio interactivo. El progreso se calcula con `requestAnimationFrame` para evitar trabajo repetido durante el scroll. Las transformaciones usan `opacity`, `transform` y sombras, sin animar layout pesado.

El laboratorio usa el catálogo mock actual. Cada acabado se transfiere como una línea de carrito con el producto mock de policarbonato alveolar de 6 mm y el nombre del acabado elegido. El precio y la disponibilidad siguen sujetos a confirmación del ERP. El mapeo está concentrado en el componente para sustituirse por un adaptador de catálogo/BFF cuando exista una integración segura.

La escena usa CSS y HTML como fallback universal. En móvil reduce la escala de la composición, mantiene las etapas en una línea desplazable y conserva la selección de materiales. Con `prefers-reduced-motion: reduce`, elimina las transiciones de entrada y deja la composición estable.

## Referencias

[1]: https://developer.chrome.com/docs/css-ui/scroll-driven-animations "Animate elements on scroll with Scroll-driven animations"
[2]: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion "prefers-reduced-motion CSS media feature"
[3]: https://threejs.org/manual/ "Three.js manual"
[4]: https://3dhm.com/product-material-configurator/ "3D Architectural Material Configurator"
