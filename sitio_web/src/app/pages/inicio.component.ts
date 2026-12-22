import { Component, DestroyRef, ElementRef, OnDestroy, OnInit, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subscription } from 'rxjs';
import { RouterLink } from '@angular/router';
import { CmsStore } from '../core/cms.store';
import { entradasCatalogo } from '../core/catalogo-publico';
import { EmpresaStore } from '../core/empresa.store';
import { PortalApi, cortePalabras, media, mensajeError, pen, ritmoObra } from '../core/portal.api';
import { CategoriaPublica, ProductoPublico, ProyectoPublico, SedePublica, ServicioPublico } from '../core/models';
import { TemporadaArteComponent, TemporadaAvisoComponent } from '../components/temporada-hero.component';
import { TemporadaAdvientoComponent } from '../components/temporada-adviento.component';
import { TemporadasStore } from '../core/temporadas.store';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink, TemporadaArteComponent, TemporadaAvisoComponent, TemporadaAdvientoComponent],
  styles: `
    .hero-layout.temporada { z-index: 1; }
    .regalo { margin-block: .75rem; max-inline-size: 26rem; }
    .regalo summary { cursor: pointer; padding: .7rem .9rem; min-height: 44px; border-inline-start: 3px solid var(--material-bronze, #bc805e); background: var(--paper); color: var(--ink); }
    .regalo.animado[open] summary { animation: tapa .34s ease-out; transform-origin: top; }
    .regalo img { display: block; max-height: 14rem; width: 100%; object-fit: contain; background: var(--paper); }
    @keyframes tapa { 50% { transform: perspective(30rem) rotateX(20deg); } }
    @media (prefers-reduced-motion: reduce) { .regalo.animado[open] summary { animation: none; } }
  `,
  templateUrl: './inicio.component.html',
})
export class InicioComponent implements OnInit, OnDestroy {
  private readonly api = inject(PortalApi);
  private readonly destroyRef = inject(DestroyRef);
  private obrasSolicitud?: Subscription;
  private readonly host = inject(ElementRef<HTMLElement>);
  readonly cargaPendiente = signal(6);
  readonly erroresCarga = signal<string[]>([]);
  readonly catalogoCache = signal(false);
  readonly marca = inject(EmpresaStore);
  readonly cms = inject(CmsStore);
  readonly temporadas = inject(TemporadasStore);
  readonly pen = pen;
  readonly media = media;
  heroImagen(): string {
    return this.media(this.cms.paquete()?.heroImagen) || '/images/premium/hero-cubierta-large.webp';
  }
  readonly ofertas = signal<ProductoPublico[]>([]);
  readonly destacados = signal<ProductoPublico[]>([]);
  readonly categorias = signal<CategoriaPublica[]>([]);
  readonly catalogo = signal<ProductoPublico[]>([]);
  readonly entradasCatalogo = computed(() => entradasCatalogo(this.catalogo()));
  readonly catalogoTotal = signal(0);
  readonly servicios = signal<ServicioPublico[]>([]);
  readonly sedes = signal<SedePublica[]>([]);
  readonly obras = signal<ProyectoPublico[]>([]);
  readonly obrasCargando = signal(true);
  readonly obrasError = signal('');
  readonly cine = signal(false);
  readonly breve = cortePalabras;
  readonly ritmo = ritmoObra;
  readonly clips = [
    { id: 'espesor', titulo: 'Espesor', src: '/videos/espesor.mp4', poster: '/videos/espesor-poster.jpg' },
    { id: 'colores', titulo: 'Colores', src: '/videos/colores.mp4', poster: '/videos/colores-poster.jpg' },
    { id: 'conectores', titulo: 'Conectores H', src: '/videos/conectores.mp4', poster: '/videos/conectores-poster.jpg' },
  ];
  readonly banner = signal(0);
  readonly aplicacion = signal(0);
  readonly aplicaciones = [
    {
      titulo: 'Estructura de soporte',
      subtitulo: 'La base que define estabilidad y geometría.',
      descripcion: 'Una solución comienza por el soporte, la separación y los encuentros que recibirán plancha, perfiles y terminación.',
      imagen: '/images/premium-2027/service-precision-large.webp',
      etiqueta: 'VISUALIZACIÓN CONCEPTUAL',
    },
    {
      titulo: 'Plancha de policarbonato',
      subtitulo: 'La superficie que deja pasar la luz y protege.',
      descripcion: 'Espesor, color y formato se seleccionan desde el catálogo publicado para equilibrar luz, resistencia y presentación.',
      imagen: '/images/premium-2027/material-solid-large.webp',
      etiqueta: 'VISUALIZACIÓN CONCEPTUAL',
    },
    {
      titulo: 'Perfiles de unión y cierre',
      subtitulo: 'Las piezas que ordenan el sistema.',
      descripcion: 'Perfiles H, U y terminaciones conectan planchas, cierran encuentros y mantienen una secuencia visual precisa.',
      imagen: '/images/premium-2027/material-profiles-large.webp',
      etiqueta: 'VISUALIZACIÓN CONCEPTUAL',
    },
    {
      titulo: 'Fijaciones y terminación',
      subtitulo: 'El detalle final para terminar con precisión.',
      descripcion: 'Fijaciones, sellos y accesorios completan la instalación según la configuración técnica del material.',
      imagen: '/images/premium-2027/material-fixings-large.webp',
      etiqueta: 'VISUALIZACIÓN CONCEPTUAL',
    },
  ] as const;
  private bannerTimer = 0;
  private readonly cargasIniciales = new Set(['Ofertas', 'Destacados', 'Categorías', 'Catálogo', 'Servicios', 'Sedes']);

  constructor() {
    effect(() => {
      const secuencia = this.cms.cambiosPublicos();
      const tipo = this.cms.invalidacion?.()?.tipo;
      if (secuencia <= 0) return;
      if (!tipo || tipo === 'general') {
        this.cargarContenido(true);
      } else if (tipo === 'catalogo') {
        this.cargarCatalogo();
      } else if (tipo === 'servicios') {
        this.cargarServicios();
      } else if (tipo === 'portafolio') {
        this.cargarObras(true);
      }
    });
  }

  ngOnInit(): void {
    this.cargarContenido();
  }

  private cargarContenido(silencioso = false): void {
    this.cargarCatalogo();
    this.cargarServicios();
    this.cargarSedes();
    this.cargarObras(silencioso);
  }

  private cargarCatalogo(): void {
    this.cargarPublicado('Ofertas', this.api.ofertas(), (lista) => this.ofertas.set(lista));
    this.cargarPublicado('Destacados', this.api.destacados(), (lista) => this.destacados.set(lista));
    this.cargarPublicado('Categorías', this.api.categorias(), (lista) => this.categorias.set(lista));
    this.cargarPublicado('Catálogo', this.api.productos({ page: 0, size: 24 }), (pagina) => {
      this.catalogo.set((pagina.content ?? []).slice(0, 6));
      this.catalogoTotal.set(pagina.totalElements ?? pagina.content?.length ?? 0);
      this.catalogoCache.set(!!pagina.enCache);
    });
  }

  private cargarServicios(): void {
    this.cargarPublicado('Servicios', this.api.servicios(), (lista) => this.servicios.set(lista));
  }

  private cargarSedes(): void {
    this.cargarPublicado('Sedes', this.api.sedes(), (lista) => this.sedes.set(lista));
  }

  contenidosCms() {
    return (this.cms.paquete()?.materiales ?? []).filter((item) => item.activo !== false).slice(0, 3);
  }

  seleccionAplicacion(): number {
    return this.aplicacion();
  }

  aplicacionActual() {
    const indice = this.aplicacion();
    const obra = this.obras()[indice];
    const fallback = this.aplicaciones[indice];
    const imagen = obra ? this.foto(obra) : null;
    return {
      ...fallback,
      titulo: obra?.titulo || fallback.titulo,
      subtitulo: obra?.servicio || fallback.subtitulo,
      descripcion: obra?.descripcion || fallback.descripcion,
      imagen: imagen || fallback.imagen,
      etiqueta: obra ? 'PROYECTO PUBLICADO' : fallback.etiqueta,
    };
  }

  elegirAplicacion(indice: number): void {
    const siguiente = Math.max(0, Math.min(this.aplicaciones.length - 1, indice));
    if (siguiente === this.aplicacion()) return;
    const root = this.host.nativeElement as HTMLElement;
    const photo = root.querySelector<HTMLElement>('.application-photo-wrap img');
    const caption = root.querySelector<HTMLElement>('.application-caption');
    const detail = root.querySelector<HTMLElement>('.application-detail');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const aplicar = () => {
      this.aplicacion.set(siguiente);
      requestAnimationFrame(() => {
        if (reduce) return;
        photo?.animate([
          { opacity: .18, transform: 'scale(1.08) translateX(28px)', clipPath: 'inset(0 100% 0 0)' },
          { opacity: 1, transform: 'scale(1.01) translateX(0)', clipPath: 'inset(0 0 0 0)' },
        ], { duration: 680, easing: 'cubic-bezier(.2,.75,.2,1)' });
        caption?.animate([
          { opacity: 0, transform: 'translateY(24px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ], { duration: 480, delay: 130, easing: 'cubic-bezier(.2,.75,.2,1)', fill: 'both' });
        detail?.animate([
          { opacity: 0, transform: 'translateX(18px)' },
          { opacity: 1, transform: 'translateX(0)' },
        ], { duration: 420, delay: 90, easing: 'cubic-bezier(.2,.75,.2,1)', fill: 'both' });
      });
    };
    if (reduce || !photo || typeof photo.animate !== 'function') return aplicar();
    const salida = photo.animate([
      { opacity: 1, transform: 'scale(1.01) translateX(0)', clipPath: 'inset(0 0 0 0)' },
      { opacity: .08, transform: 'scale(1.04) translateX(-24px)', clipPath: 'inset(0 0 0 100%)' },
    ], { duration: 240, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' });
    caption?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-in' });
    detail?.animate([{ opacity: 1, transform: 'translateX(0)' }, { opacity: 0, transform: 'translateX(-12px)' }], { duration: 160, easing: 'ease-in' });
    salida.finished.then(() => {
      salida.cancel();
      aplicar();
    }).catch(aplicar);
  }

  moverAplicacion(delta: number): void {
    const total = this.aplicaciones.length;
    this.elegirAplicacion((this.aplicacion() + delta + total) % total);
  }

  private cargarPublicado<T>(nombre: string, solicitud: Observable<T>, aplicar: (valor: T) => void): void {
    solicitud.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (valor) => {
        aplicar(valor);
        this.erroresCarga.update((lista) => lista.filter((error) => !error.startsWith(`${nombre}:`)));
      },
      error: (error: unknown) => {
        this.erroresCarga.update((lista) => [
          ...lista.filter((item) => !item.startsWith(`${nombre}:`)),
          `${nombre}: ${mensajeError(error)}`,
        ]);
        this.resolverCargaInicial(nombre);
      },
      complete: () => this.resolverCargaInicial(nombre),
    });
  }

  private resolverCargaInicial(nombre: string): void {
    if (this.cargasIniciales.delete(nombre)) {
      this.cargaPendiente.update((total) => Math.max(0, total - 1));
    }
  }

  ngOnDestroy(): void {
    this.pausarBanner();
    this.obrasSolicitud?.unsubscribe();
  }

  avanzar(delta: number): void {
    this.banner.update((actual) => (actual + delta + this.clips.length) % this.clips.length);
  }

  irBanner(indice: number): void {
    this.banner.set(indice);
    this.reanudarBanner();
  }

  pausarBanner(): void {
    if (this.bannerTimer) window.clearInterval(this.bannerTimer);
    this.bannerTimer = 0;
  }

  reanudarBanner(): void {
    this.pausarBanner();
    if (!this.cine()) return;
    this.bannerTimer = window.setInterval(() => this.avanzar(1), 7000);
  }

  silenciar(event: Event): void {
    const video = event.target;
    if (!(video instanceof HTMLVideoElement)) return;
    video.defaultMuted = true;
    video.muted = true;
    video.volume = 0;
    void video.play().catch(() => undefined);
  }

  foto(obra: ProyectoPublico): string | null {
    return media(obra.imagenes?.[0] || obra.imagenUrl);
  }

  cargarObras(silencioso = false): void {
    if (!silencioso) {
      this.obrasCargando.set(true);
      this.obrasError.set('');
    }
    this.obrasSolicitud?.unsubscribe();
    this.obrasSolicitud = this.api.portafolio().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (lista) => {
        this.obras.set(lista ?? []);
        this.obrasError.set('');
        this.obrasCargando.set(false);
      },
      error: (error: unknown) => {
        if (!silencioso || !this.obras().length) {
          this.obras.set([]);
          this.obrasError.set(mensajeError(error));
        }
        this.obrasCargando.set(false);
      },
    });
  }

  imagenFallida(event: Event): void {
    const imagen = event.target;
    if (imagen instanceof HTMLImageElement) {
      imagen.hidden = true;
      imagen.closest('.obra')?.classList.add('sin-imagen');
    }
  }
}
