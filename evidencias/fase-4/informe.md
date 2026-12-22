# Policalum · Fase 4 de Cómo se construye

[Abrir antes y después](./comparacion.html) para comparar portada y etapas,
en móvil y escritorio, con los dos temas. Son ocho pares de capturas.

El visor de escritorio conserva la selección al cerrar, permite separar
capas, girar la cubierta, cambiar la iluminación y restablecer la vista.
Las capas se incorporan en orden, desde el soporte hasta las fijaciones.
El visor se carga bajo demanda y deja de redibujar cuando se asienta.

En móvil, el esquema SVG acumula las capas con controles táctiles y marca
en bronce la etapa activa. Debajo conserva las cuatro fotos de referencia.
Se usa la guía también con movimiento reducido o si falla WebGL.

En las cuatro configuraciones visuales, axe no detectó problemas de
contraste en la vista y no hubo desbordamiento ni excepciones de página.
Las pruebas del visor incluyeron giro, iluminación, retorno del foco y
alternativa sin WebGL. Las comprobaciones se hicieron en Chromium local
con renderizado WebGL por software. El modelo es una ilustración del montaje.
