import { Component, HostListener, OnDestroy, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CarritoService } from '../core/carrito.service';

export type MaterialId = 'transparente' | 'bronce' | 'opal';

export interface MaterialOption {
  id: MaterialId;
  nombre: string;
  detalle: string;
  luz: string;
  tono: string;
  productoId: string;
  precio: number;
}

export const MATERIAL_OPTIONS: MaterialOption[] = [
  { id: 'transparente', nombre: 'Transparente', detalle: 'Máxima entrada de luz para cubiertas ligeras.', luz: '92%', tono: 'Cuerpo cristalino', productoId: 'mock-alv-06', precio: 189 },
  { id: 'bronce', nombre: 'Bronce', detalle: 'Una sombra cálida para filtrar el sol y marcar presencia.', luz: '48%', tono: 'Cuerpo ámbar', productoId: 'mock-alv-06', precio: 189 },
  { id: 'opal', nombre: 'Opal', detalle: 'Luz difusa para ambientes serenos y uniformes.', luz: '65%', tono: 'Cuerpo blanco', productoId: 'mock-alv-06', precio: 189 },
];

@Component({
  selector: 'app-material-lab',
  imports: [RouterLink],
  template: `
    <section class="assembly-lab" id="laboratorio" aria-labelledby="assembly-title">
      <div class="assembly-intro">
        <p class="kicker">La cubierta se arma mientras avanzas</p>
        <h2 id="assembly-title">De una línea precisa a un espacio lleno de luz.</h2>
        <p class="lead">Una lectura visual del sistema POLICALUM: soporte, perfil, plancha, unión y terminación. Desplázate sin perder el control.</p>
      </div>

      <div class="assembly-track" [style.--assembly-progress.%]="progreso()">
        <div class="assembly-viewport" aria-label="Secuencia conceptual de montaje">
          <div class="assembly-grid" aria-hidden="true"></div>
          <div class="assembly-shadow" [class.is-visible]="progreso() > 18"></div>
          <div class="assembly-support" [class.is-visible]="progreso() > 8"><span>01</span></div>
          <div class="assembly-profile assembly-profile-left" [class.is-visible]="progreso() > 28"><span>02</span></div>
          <div class="assembly-profile assembly-profile-right" [class.is-visible]="progreso() > 35"></div>
          <div class="assembly-sheet" [class.is-visible]="progreso() > 49" [class.material-bronce]="materialActivo().id === 'bronce'" [class.material-opal]="materialActivo().id === 'opal'"><span>03</span><i></i><i></i><i></i></div>
          <div class="assembly-connector" [class.is-visible]="progreso() > 66"><span>04</span></div>
          <div class="assembly-finish" [class.is-visible]="progreso() > 83"><span>05</span></div>
          <div class="assembly-measure measure-width">3.00 m</div>
          <div class="assembly-measure measure-depth">1.20 m</div>
        </div>
        <div class="assembly-steps" aria-label="Etapas de la construcción">
          @for (paso of pasos; track paso.id) {
            <div class="assembly-step" [class.current]="progreso() >= paso.umbral" [attr.aria-current]="progreso() >= paso.umbral && progreso() < paso.siguiente ? 'step' : null">
              <span>{{ paso.numero }}</span><strong>{{ paso.nombre }}</strong><small>{{ paso.descripcion }}</small>
            </div>
          }
        </div>
      </div>

      <div class="material-lab-panel">
        <div class="lab-copy">
          <p class="kicker">Laboratorio de materiales</p>
          <h3>Elige cómo quieres que entre la luz.</h3>
          <p>Visual conceptual para comparar acabados. La disponibilidad, el precio vigente y el corte se confirman con ventas desde el ERP.</p>
          <a class="text-link" routerLink="/catalogo">Ver ficha técnica y catálogo</a>
        </div>
        <div class="lab-stage" [class.material-bronce]="materialActivo().id === 'bronce'" [class.material-opal]="materialActivo().id === 'opal'" aria-live="polite">
          <div class="lab-sample"><span></span><i></i><i></i><i></i></div>
          <div class="lab-reading"><strong>{{ materialActivo().luz }}</strong><span>luz filtrada</span><small>{{ materialActivo().tono }}</small></div>
        </div>
        <div class="lab-controls">
          <div class="lab-options" role="group" aria-label="Acabado de policarbonato">
            @for (material of materiales; track material.id) {
              <button type="button" class="material-option" [class.selected]="materialActivo().id === material.id" (click)="seleccionar(material.id)" [attr.aria-pressed]="materialActivo().id === material.id">
                <span class="material-swatch" [class.swatch-bronce]="material.id === 'bronce'" [class.swatch-opal]="material.id === 'opal'" aria-hidden="true"></span><span><strong>{{ material.nombre }}</strong><small>{{ material.detalle }}</small></span>
              </button>
            }
          </div>
          <button type="button" class="btn btn-primary lab-quote" (click)="agregarAlCotizador()">Pasar {{ materialActivo().nombre.toLowerCase() }} al cotizador</button>
          @if (agregado()) { <p class="lab-confirm" role="status">Material agregado. Revisa tu selección en el cotizador.</p> }
        </div>
      </div>
    </section>
  `,
})
export class MaterialLabComponent implements OnDestroy {
  private readonly carrito = inject(CarritoService);
  readonly materiales = MATERIAL_OPTIONS;
  readonly materialActivoId = signal<MaterialId>('transparente');
  readonly progreso = signal(0);
  readonly agregado = signal(false);
  readonly pasos = [
    { id: 'support', numero: '01', nombre: 'Soporte', descripcion: 'La base recibe la carga.', umbral: 8, siguiente: 28 },
    { id: 'profile', numero: '02', nombre: 'Perfil', descripcion: 'La línea ordena el encuentro.', umbral: 28, siguiente: 49 },
    { id: 'sheet', numero: '03', nombre: 'Plancha', descripcion: 'La luz toma cuerpo.', umbral: 49, siguiente: 66 },
    { id: 'joint', numero: '04', nombre: 'Unión', descripcion: 'Cada módulo encuentra al siguiente.', umbral: 66, siguiente: 83 },
    { id: 'finish', numero: '05', nombre: 'Terminación', descripcion: 'El sistema queda listo para la obra.', umbral: 83, siguiente: 101 },
  ];
  private raf = 0;

  materialActivo(): MaterialOption {
    return this.materiales.find((item) => item.id === this.materialActivoId()) ?? this.materiales[0];
  }

  seleccionar(id: MaterialId): void {
    this.materialActivoId.set(id);
    this.agregado.set(false);
  }

  agregarAlCotizador(): void {
    const material = this.materialActivo();
    this.carrito.agregar({
      productoId: material.productoId,
      nombre: `Policarbonato alveolar 6 mm · ${material.nombre}`,
      precio: material.precio,
      cantidad: 1,
      unidad: 'plancha',
      disponible: true,
    });
    this.agregado.set(true);
  }

  @HostListener('window:scroll')
  alDesplazar(): void {
    if (this.raf) return;
    this.raf = window.requestAnimationFrame(() => {
      this.raf = 0;
      const section = document.querySelector<HTMLElement>('.assembly-lab');
      if (!section) return;
      const rango = Math.max(section.offsetHeight - window.innerHeight, 1);
      const valor = ((window.scrollY - section.offsetTop + window.innerHeight * 0.2) / rango) * 100;
      this.progreso.set(Math.max(0, Math.min(100, valor)));
    });
  }

  ngOnDestroy(): void {
    if (this.raf) window.cancelAnimationFrame(this.raf);
  }
}
