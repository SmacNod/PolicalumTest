import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

@Component({
  selector: 'app-aplicacion',
  imports: [RouterLink],
  templateUrl: './aplicacion.component.html',
  styleUrl: './aplicacion.component.css',
})
export class AplicacionComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly slug = toSignal(this.route.paramMap.pipe(map((params) => params.get('slug') ?? '')), { initialValue: '' });

  readonly soluciones = [
    {
      slug: 'cubiertas',
      titulo: 'Cubiertas y terrazas',
      subtitulo: 'Protección, luz y pendiente resueltas como un solo sistema.',
      descripcion: 'Una cubierta eficiente se define antes del montaje: se revisan el recorrido del agua, la separación de apoyos, la orientación de las planchas y los encuentros que evitarán filtraciones.',
      imagen: '/images/premium-2027/hero-architectural-4k.webp',
      etapas: [
        ['01', 'Levantamiento y geometría', 'Se identifica el área, el sentido de la pendiente, apoyos existentes y condiciones de viento o lluvia.'],
        ['02', 'Estructura de soporte', 'La modulación de perfiles establece la estabilidad y el reparto correcto de cargas.'],
        ['03', 'Plancha y transmisión de luz', 'Se selecciona espesor, color, formato y orientación según la cobertura y la iluminación deseada.'],
        ['04', 'Encuentros y protección final', 'Perfiles de unión, tapas, sellos y fijaciones completan el sistema sin comprometer la dilatación.'],
      ],
      componentes: ['Policarbonato alveolar o compacto', 'Perfiles H y U', 'Estructura metálica', 'Fijaciones y arandelas', 'Cintas y sellos compatibles'],
    },
    {
      slug: 'cierres',
      titulo: 'Fachadas y cierres',
      subtitulo: 'Espacios protegidos sin renunciar a la transparencia.',
      descripcion: 'Los cierres organizan límites visuales y térmicos. La selección considera viento, altura, modulación, anclajes y la expansión del material.',
      imagen: '/images/premium-2027/applications-large.webp',
      etapas: [
        ['01', 'Definición del paño', 'Se distribuye el frente en módulos compatibles con las medidas del material.'],
        ['02', 'Anclajes perimetrales', 'La estructura debe recibir los esfuerzos sin forzar la plancha.'],
        ['03', 'Montaje modular', 'Las planchas se colocan con tolerancias, juntas y orientación de fabricación correctas.'],
        ['04', 'Terminaciones', 'Los perfiles perimetrales resuelven bordes, continuidad visual y protección de las uniones.'],
      ],
      componentes: ['Policarbonato compacto o alveolar', 'Perfilería de borde', 'Anclajes', 'Sellos', 'Fijaciones autorizadas'],
    },
    {
      slug: 'iluminacion',
      titulo: 'Iluminación natural',
      subtitulo: 'Luz difusa, protección y confort en la misma decisión.',
      descripcion: 'El color y la textura del policarbonato cambian la cantidad y distribución de luz. La solución se ajusta a la actividad del espacio y al clima local.',
      imagen: '/images/premium-2027/material-solid-large.webp',
      etapas: [
        ['01', 'Lectura del ambiente', 'Se observa orientación solar, horario de uso y nivel de deslumbramiento aceptable.'],
        ['02', 'Selección óptica', 'El material transparente, opal o bronce define transmisión, difusión y tono de la luz.'],
        ['03', 'Espesor y resistencia', 'El espesor se relaciona con la modulación, la carga y el tipo de estructura.'],
        ['04', 'Control de sellos', 'Cintas, tapas y drenajes mantienen el material protegido y permiten la ventilación requerida.'],
      ],
      componentes: ['Plancha compacta o alveolar', 'Cinta antipolvo', 'Cinta de ventilación', 'Perfiles de unión', 'Terminaciones U'],
    },
    {
      slug: 'industrial',
      titulo: 'Protección industrial',
      subtitulo: 'Separaciones resistentes con mantenimiento claro y montaje ordenado.',
      descripcion: 'Una solución industrial debe responder al riesgo, la limpieza, el tránsito y la exposición. La ficha técnica final se confirma según la operación del espacio.',
      imagen: '/images/premium-2027/service-precision-large.webp',
      etapas: [
        ['01', 'Identificación del riesgo', 'Se define qué debe protegerse y qué condiciones de operación afectan al conjunto.'],
        ['02', 'Sistema modular', 'La estructura se dimensiona para anclajes, accesos y futura sustitución de paneles.'],
        ['03', 'Material de protección', 'Se selecciona la configuración compatible con impacto, exposición y visibilidad requeridos.'],
        ['04', 'Acceso y mantenimiento', 'Bordes, fijaciones y puntos de acceso quedan identificados antes de cerrar la instalación.'],
      ],
      componentes: ['Paneles de policarbonato', 'Marcos y perfiles', 'Fijaciones mecánicas', 'Elementos de cierre', 'Accesorios definidos por uso'],
    },
  ] as const;

  readonly solucion = computed(() => this.soluciones.find((item) => item.slug === this.slug()) ?? this.soluciones[0]);
}
