import { Component, ElementRef, HostListener, OnInit, effect, inject, signal, viewChild } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CmsStore } from '../core/cms.store';
import { ProyectoPublico } from '../core/models';
import { PortalApi, cortePalabras, media, mensajeError, ritmoObra } from '../core/portal.api';

@Component({
  selector: 'app-portafolio',
  standalone: true,
  imports: [DecimalPipe, RouterLink],
  templateUrl: './portafolio.component.html',
  styleUrls: ['./portafolio.component.css'],
})
export class PortafolioComponent implements OnInit {
  private readonly api = inject(PortalApi);
  private readonly cms = inject(CmsStore);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly visor = viewChild<ElementRef<HTMLDialogElement>>('visor');
  private abiertoPorRuta = false;
  readonly obras = signal<ProyectoPublico[]>([]);
  readonly cargando = signal(true);
  readonly error = signal('');
  readonly seleccion = signal<ProyectoPublico | null>(null);
  readonly fotoIndice = signal(0);
  readonly breve = cortePalabras;
  readonly ritmo = ritmoObra;
  readonly aplicaciones = [
    { slug: 'cubiertas', numero: '01', titulo: 'Cubiertas y terrazas', texto: 'Protección solar, paso de luz y configuración de perfiles para áreas exteriores.', etiqueta: 'Cubiertas', imagen: '/images/premium-2027/hero-architectural-4k.webp' },
    { slug: 'cierres', numero: '02', titulo: 'Fachadas y cierres', texto: 'Soluciones livianas que ordenan espacios, controlan vistas y mantienen luminosidad.', etiqueta: 'Cierres', imagen: '/images/premium-2027/applications-large.webp' },
    { slug: 'iluminacion', numero: '03', titulo: 'Iluminación natural', texto: 'Selección de policarbonato por espesor, color y nivel de transparencia requerido.', etiqueta: 'Iluminación', imagen: '/images/premium-2027/material-solid-large.webp' },
    { slug: 'industrial', numero: '04', titulo: 'Protección industrial', texto: 'Separaciones, estructuras, accesorios y materiales adaptados al uso del proyecto.', etiqueta: 'Industrial', imagen: '/images/premium-2027/service-precision-large.webp' },
  ] as const;
  readonly aplicacionActiva = signal(0);
  readonly esAplicaciones = this.route?.snapshot.routeConfig?.path === 'aplicaciones';

  constructor() {
    effect(() => {
      const secuencia = this.cms.cambiosPublicos();
      const invalidacion = this.cms.invalidacion?.();
      if (secuencia > 0 && (!invalidacion || this.cms.afecta('portafolio'))) this.cargar();
    });
  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.api.portafolio().subscribe({
      next: (lista) => {
        this.obras.set(lista ?? []);
        this.cargando.set(false);
        const id = this.route?.snapshot.queryParamMap.get('obra');
        const obra = id ? this.obras().find((item) => item.id === id) : undefined;
        if (obra && !this.abiertoPorRuta) {
          this.abiertoPorRuta = true;
          this.abrir(obra);
        }
      },
      error: (fallo: unknown) => {
        this.obras.set([]);
        this.error.set(mensajeError(fallo));
        this.cargando.set(false);
      },
    });
  }

  galeria(obra: ProyectoPublico): string[] {
    const crudas = obra.imagenes?.length ? obra.imagenes : obra.imagenUrl ? [obra.imagenUrl] : [];
    return crudas.map((ruta) => media(ruta)).filter((ruta): ruta is string => !!ruta);
  }

  portada(obra: ProyectoPublico): string | null {
    return this.galeria(obra)[0] ?? null;
  }

  meta(obra: ProyectoPublico): string {
    return [obra.cliente, obra.lugar, obra.anio].filter((item) => !!item?.trim()).join(' · ');
  }

  amplia(indice: number): boolean {
    const ritmo = this.ritmo(indice);
    return ritmo === 'hero' || ritmo === 'ancha';
  }

  tituloColeccion(): string {
    return this.esAplicaciones ? 'Aplicaciones posibles' : 'Proyectos realizados';
  }

  descripcionColeccion(): string {
    return this.esAplicaciones
      ? 'Elige el tipo de solución y explora referencias publicadas por POLICALUM.'
      : 'Casos y obras publicadas desde el ERP. Revisa imágenes, contexto, materiales y detalles.';
  }

  abrir(obra: ProyectoPublico): void {
    this.seleccion.set(obra);
    this.fotoIndice.set(0);
    setTimeout(() => {
      const dialog = this.visor()?.nativeElement;
      if (dialog && !dialog.open) dialog.showModal();
    });
  }

  cerrar(): void {
    this.visor()?.nativeElement.close();
    this.seleccion.set(null);
  }

  alCerrar(): void {
    this.seleccion.set(null);
  }

  mover(paso: number): void {
    const obra = this.seleccion();
    if (!obra) return;
    const total = this.galeria(obra).length;
    if (total < 2) return;
    this.fotoIndice.update((actual) => (actual + paso + total) % total);
  }

  irFoto(indice: number): void {
    this.fotoIndice.set(indice);
  }

  fotoActual(): string | null {
    const obra = this.seleccion();
    if (!obra) return null;
    return this.galeria(obra)[this.fotoIndice()] ?? null;
  }

  /** HLS/DASH primero y MP4 como fallback; el navegador descarta fuentes no soportadas. */
  fuentesVideo(obra: ProyectoPublico): { url: string; tipo: string }[] {
    return [
      obra.hlsUrl?.trim() ? { url: obra.hlsUrl.trim(), tipo: 'application/vnd.apple.mpegurl' } : null,
      obra.dashUrl?.trim() ? { url: obra.dashUrl.trim(), tipo: 'application/dash+xml' } : null,
      obra.videoUrl?.trim() ? { url: obra.videoUrl.trim(), tipo: 'video/mp4' } : null,
    ].filter((fuente): fuente is { url: string; tipo: string } => !!fuente);
  }

  tieneVideo(obra: ProyectoPublico): boolean {
    return this.fuentesVideo(obra).length > 0;
  }

  imagenFallida(event: Event): void {
    const imagen = event.target;
    if (imagen instanceof HTMLImageElement) {
      imagen.hidden = true;
      imagen.closest('.obra')?.classList.add('sin-imagen');
    }
  }

  @HostListener('document:keydown', ['$event'])
  tecla(event: KeyboardEvent): void {
    if (!this.seleccion()) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.mover(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.mover(-1);
    }
  }
}
