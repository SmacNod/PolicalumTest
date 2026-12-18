import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, Output, ViewChild } from '@angular/core';
import { LngLatBounds, Map as MapLibreMap, Marker, NavigationControl, Popup, setWorkerUrl } from 'maplibre-gl';

const OPEN_FREE_MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const MAPLIBRE_WORKER_PATH = 'assets/maplibre/maplibre-gl-worker.mjs';
const MAPLIBRE_STYLESHEET_ID = 'maplibre-gl-styles';

export interface PuntoSede {
  id?: string;
  nombre?: string;
  ciudad?: string;
  direccion?: string;
  latitud?: number | null;
  longitud?: number | null;
  foto?: string;
}

export interface PuntoElegido {
  latitud: number;
  longitud: number;
}

@Component({
  selector: 'app-peru-mapa',
  standalone: true,
  template: `
    <div class="mapa-marco">
      <div #lienzo class="peru-mapa" role="region" [attr.aria-label]="elegir ? 'Mapa para ubicar la sede' : 'Mapa de sedes en el Perú'"></div>
      @if (errorMapa) {
        <div class="mapa-error" role="alert">{{ errorMapa }}</div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .mapa-marco { position: relative; }
    .peru-mapa { position: relative; z-index: 0; isolation: isolate; width: 100%; height: min(26rem, 58vh); min-height: 16rem; border-radius: 14px; border: 1px solid var(--color-border); background: var(--color-bg-subtle); overflow: hidden; }
    :host(.compacto) .peru-mapa { height: 16rem; min-height: 14rem; }
    @media (max-width: 40rem) { .peru-mapa, :host(.compacto) .peru-mapa { height: 15rem; } }
    .mapa-error { position: absolute; inset: auto .75rem .75rem; z-index: 2; margin: 0; padding: .65rem .8rem; border: 1px solid var(--color-border); border-radius: .65rem; color: var(--color-text); background: var(--color-surface); box-shadow: var(--shadow-md); font-size: .85rem; }
    :host ::ng-deep .sede-pin { display: grid; place-items: center; width: 36px; height: 36px; padding: 0; border: 0; border-radius: .7rem; background: transparent; cursor: grab; }
    :host ::ng-deep .sede-pin img { width: 2.25rem; height: 2.25rem; object-fit: contain; background: #fff; border: 2px solid #075591; border-radius: 0.7rem; box-shadow: 0 6px 16px rgba(7, 20, 40, 0.28); display: block; }
    :host ::ng-deep .sede-pin:focus-visible { outline: 3px solid var(--color-primary); outline-offset: 2px; }
    :host ::ng-deep .maplibregl-ctrl-group { overflow: hidden; border: 1px solid var(--color-border); border-radius: .65rem; box-shadow: var(--shadow-md); }
    :host ::ng-deep .maplibregl-ctrl-group button { background-color: var(--color-surface); }
    :host ::ng-deep .maplibregl-ctrl-group button:hover { background-color: var(--color-bg-subtle); }
    :host ::ng-deep .maplibregl-popup-content { color: var(--color-text); background: var(--color-surface); box-shadow: var(--shadow-md); }
    :host ::ng-deep .sede-popup { display: grid; gap: 0.2rem; min-width: 9rem; }
    :host ::ng-deep .sede-popup img { width: 100%; height: 7rem; object-fit: cover; border-radius: 0.6rem; }
    :host ::ng-deep .sede-popup strong { font-size: 0.9rem; }
    :host ::ng-deep .sede-popup span { color: var(--color-text-muted); font-size: 0.78rem; }
  `],
})
export class PeruMapaComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() puntos: PuntoSede[] = [];
  @Input() elegir = false;
  @Input() marca: PuntoElegido | null = null;
  @Input() logo = '/POLICALUM.png';
  @Output() marcaChange = new EventEmitter<PuntoElegido>();
  @ViewChild('lienzo') lienzo?: ElementRef<HTMLDivElement>;

  errorMapa: string | null = null;
  private mapa?: MapLibreMap;
  private readonly marcadores: Marker[] = [];
  private pin?: Marker;
  private resizeObserver?: ResizeObserver;
  private firma = '';
  private destruido = false;

  ngAfterViewInit(): void {
    const elemento = this.lienzo?.nativeElement;
    if (!elemento) return;
    void cargarEstilosMapLibre().then(() => {
      if (this.destruido) return;
      setWorkerUrl(new URL(MAPLIBRE_WORKER_PATH, document.baseURI).toString());
      this.mapa = new MapLibreMap({
        container: elemento,
        style: OPEN_FREE_MAP_STYLE,
        center: [-75.01, -9.19],
        zoom: 5,
        scrollZoom: !this.elegir,
      });
      this.mapa.addControl(new NavigationControl({ showCompass: false }), 'top-right');
      this.mapa.on('error', (evento) => this.reportarError(evento.error));
      if (this.elegir) {
        this.mapa.on('click', (evento) => this.soltar(evento.lngLat.lat, evento.lngLat.lng, false));
      }
      if (typeof ResizeObserver !== 'undefined') {
        this.resizeObserver = new ResizeObserver(() => this.mapa?.resize());
        this.resizeObserver.observe(elemento);
      }
      requestAnimationFrame(() => this.mapa?.resize());
      this.pintar();
    }).catch((error: unknown) => this.reportarError(error));
  }

  ngOnChanges(): void { this.pintar(); }
  ngOnDestroy(): void {
    this.destruido = true;
    this.resizeObserver?.disconnect();
    this.marcadores.forEach((marcador) => marcador.remove());
    this.pin?.remove();
    this.mapa?.remove();
  }

  private pintar(): void {
    if (!this.mapa) return;
    this.marcadores.forEach((marcador) => marcador.remove());
    this.marcadores.length = 0;
    const validos = this.puntos.filter(tieneCoordenadas);
    for (const punto of validos) {
      const marcador = new Marker({ element: this.icono(false, `Ver sede ${punto.nombre || ''}`), anchor: 'center' })
        .setLngLat([punto.longitud, punto.latitud])
        .setPopup(new Popup({ offset: 18 }).setHTML(popup(punto)))
        .addTo(this.mapa);
      this.marcadores.push(marcador);
    }
    if (this.elegir && this.marca) this.soltar(this.marca.latitud, this.marca.longitud, true);
    const firma = validos.map((punto) => `${punto.latitud},${punto.longitud}`).join('|');
    if (firma === this.firma || this.elegir) return;
    this.firma = firma;
    if (validos.length === 1) {
      this.mapa.setCenter([validos[0].longitud, validos[0].latitud]);
      this.mapa.setZoom(13);
    } else if (validos.length > 1) {
      const primero = validos[0];
      const bounds = new LngLatBounds([primero.longitud, primero.latitud], [primero.longitud, primero.latitud]);
      validos.slice(1).forEach((punto) => bounds.extend([punto.longitud, punto.latitud]));
      this.mapa.fitBounds(bounds, { padding: 28, maxZoom: 12 });
    }
  }

  private soltar(latitud: number, longitud: number, desdeDato: boolean): void {
    if (!this.mapa) return;
    const actual = this.pin?.getLngLat();
    const distinto = !actual || Math.abs(actual.lat - latitud) > 0.00001 || Math.abs(actual.lng - longitud) > 0.00001;
    if (!this.pin) {
      this.pin = new Marker({ element: this.icono(true, 'Pin de ubicación. Arrastra o usa las flechas para moverlo.'), anchor: 'center', draggable: true })
        .setLngLat([longitud, latitud])
        .addTo(this.mapa);
      this.pin.on('dragend', () => {
        const punto = this.pin?.getLngLat();
        if (!punto) return;
        this.marcaChange.emit({ latitud: redondear(punto.lat), longitud: redondear(punto.lng) });
      });
    } else if (distinto) {
      this.pin.setLngLat([longitud, latitud]);
    }
    if (distinto) {
      this.mapa.setCenter([longitud, latitud]);
      this.mapa.setZoom(Math.max(this.mapa.getZoom(), 16));
    }
    if (!desdeDato && distinto) this.marcaChange.emit({ latitud: redondear(latitud), longitud: redondear(longitud) });
  }

  private icono(mover: boolean, ariaLabel: string): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sede-pin';
    button.setAttribute('aria-label', ariaLabel);

    const imageUrl = urlSegura(this.logo);
    if (imageUrl) {
      const image = document.createElement('img');
      image.src = imageUrl;
      image.alt = '';
      button.append(image);
    }

    if (mover) {
      button.addEventListener('keydown', (event: KeyboardEvent) => {
        const actual = this.pin?.getLngLat();
        if (!actual) return;
        const paso = event.shiftKey ? 0.001 : 0.0001;
        let lat = actual.lat;
        let lng = actual.lng;
        if (event.key === 'ArrowUp') lat += paso;
        else if (event.key === 'ArrowDown') lat -= paso;
        else if (event.key === 'ArrowRight') lng += paso;
        else if (event.key === 'ArrowLeft') lng -= paso;
        else return;
        event.preventDefault();
        this.soltar(lat, lng, false);
      });
    }
    return button;
  }

  private reportarError(error: unknown): void {
    if (this.errorMapa) return;
    this.errorMapa = 'No se pudo cargar el mapa. Revisa tu conexión y vuelve a intentarlo.';
    console.error('Error al cargar MapLibre/OpenFreeMap:', error);
  }
}

function cargarEstilosMapLibre(): Promise<void> {
  const existente = document.getElementById(MAPLIBRE_STYLESHEET_ID) as HTMLLinkElement | null;
  if (existente?.dataset['loaded'] === 'true' || existente?.sheet) return Promise.resolve();
  if (existente) {
    return new Promise((resolve, reject) => {
      existente.addEventListener('load', () => resolve(), { once: true });
      existente.addEventListener('error', () => reject(new Error('No se pudo cargar el estilo de MapLibre.')), { once: true });
    });
  }

  const link = document.createElement('link');
  link.id = MAPLIBRE_STYLESHEET_ID;
  link.rel = 'stylesheet';
  link.href = new URL('assets/maplibre/maplibre-gl.css', document.baseURI).toString();
  return new Promise((resolve, reject) => {
    link.addEventListener('load', () => {
      link.dataset['loaded'] = 'true';
      resolve();
    }, { once: true });
    link.addEventListener('error', () => {
      link.remove();
      reject(new Error('No se pudo cargar el estilo de MapLibre.'));
    }, { once: true });
    document.head.append(link);
  });
}

function tieneCoordenadas(punto: PuntoSede): punto is PuntoSede & { latitud: number; longitud: number } {
  return typeof punto.latitud === 'number'
    && Number.isFinite(punto.latitud)
    && typeof punto.longitud === 'number'
    && Number.isFinite(punto.longitud);
}

function redondear(valor: number): number {
  return Math.round(valor * 1e6) / 1e6;
}

function popup(punto: PuntoSede): string {
  const foto = urlSegura(punto.foto);
  const imagen = foto ? `<img src="${escapar(foto)}" alt="" />` : '';
  return `<div class="sede-popup">${imagen}<strong>${escapar(punto.nombre || 'Sede')}</strong><span>${escapar(punto.direccion || punto.ciudad || '')}</span><span>${escapar(punto.ciudad || '')}</span></div>`;
}

function urlSegura(url?: string): string {
  if (!url) return '';
  if (url.startsWith('blob:') || url.startsWith('data:image/') || url.startsWith('/') || url.startsWith('http://') || url.startsWith('https://')) return url;
  return '';
}

function escapar(valor: string): string {
  return valor.replace(/[&<>"']/g, (caracter) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[caracter] ?? caracter));
}
