import { AsyncPipe, ViewportScroller } from '@angular/common';
import { Component, ElementRef, HostListener, NgZone, OnDestroy, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { AvisoService } from './core/aviso.service';
import { CarritoService } from './core/carrito.service';
import { CmsStore } from './core/cms.store';
import { EmpresaStore } from './core/empresa.store';
import { CategoriaPublica, ProductoPublico, SedePublica } from './core/models';
import { PortalApi, media, pen } from './core/portal.api';
import { TemaService } from './core/tema.service';
import { AsistenteComponent } from './components/asistente.component';
import { SeoService } from './core/seo.service';
import { PwaUpdateService } from './core/pwa-update.service';
import { PwaInstallService } from './core/pwa-install.service';
import { NotificacionesService } from './core/notificaciones.service';
import { ClienteCuentaService } from './core/cliente-cuenta.service';
import { MotionService } from './core/motion.service';
import { ResponsiveExperienceService } from './core/responsive-experience.service';
import { TemporadasStore } from './core/temporadas.store';

interface FraseVoz { transcript: string; }
interface ResultadoVoz extends ArrayLike<FraseVoz> { isFinal: boolean; }
interface Reconocimiento extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((evento: { resultIndex: number; results: ArrayLike<ResultadoVoz> }) => void) | null;
  onerror: ((evento: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AsyncPipe, AsistenteComponent],
  templateUrl: './app.html',
  styles: `
    .temporada-anuncio { box-shadow: inset 0 -2px var(--season-accent); }
    .footer-temporada { box-shadow: inset 0 2px var(--season-accent); }
  `,
})
export class App implements OnDestroy {
  readonly carrito = inject(CarritoService);
  readonly marca = inject(EmpresaStore);
  readonly cms = inject(CmsStore);
  readonly temporadas = inject(TemporadasStore);
  readonly navegacionCms = computed(() =>
    (this.cms.paquete()?.navegacion ?? []).filter((item) => item.visible).sort((a, b) => a.orden - b.orden));
  readonly footerCms = computed(() =>
    (this.cms.paquete()?.footerGrupos ?? []).sort((a, b) => a.orden - b.orden));
  readonly bannerVisible = computed(() => (this.cms.paquete()?.banner ?? '').split('·').map(texto => texto.trim()).filter(texto => !['Stock publicado desde el almacén', 'Cotización formal con RUC', 'Atención B2B desde Trujillo'].includes(texto)).join(' · '));
  readonly avisos = inject(AvisoService);
  readonly tema = inject(TemaService);
  readonly pwa = inject(PwaUpdateService);
  readonly instalacion = inject(PwaInstallService);
  readonly notificaciones = inject(NotificacionesService);
  readonly cuenta = inject(ClienteCuentaService);
  private readonly api = inject(PortalApi);
  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);
  private readonly zona = inject(NgZone);
  private readonly motion = inject(MotionService);
  private readonly responsive = inject(ResponsiveExperienceService);
  private readonly navegacion: Subscription;

  readonly media = media;
  readonly pen = pen;
  readonly menu = signal(false);
  readonly masSecciones = signal(false);
  readonly logoVisible = signal(true);
  readonly desplazando = signal(false);
  readonly enLinea = signal(navigator.onLine);
  readonly modalAviso = signal(false);
  readonly angosto = signal(false);
  private readonly consultaAncho = window.matchMedia('(max-width: 991px)');
  private motor: Reconocimiento | null = null;
  private dictadoFinal = '';
  private readonly alCambiarAncho = () => this.aplicarAncho();
  readonly preguntarCarrito = signal(false);
  readonly anio = new Date().getFullYear();
  readonly redesPublicadas = computed(() => [
    { nombre: 'Facebook', url: this.cms.paquete()?.facebook, clase: 'facebook' },
    { nombre: 'Instagram', url: this.cms.paquete()?.instagram, clase: 'instagram' },
    { nombre: 'LinkedIn', url: this.cms.paquete()?.linkedin, clase: 'linkedin' },
    { nombre: 'YouTube', url: this.cms.paquete()?.youtube, clase: 'youtube' },
  ].filter((item): item is typeof item & { url: string } => !!item.url?.trim()));

  whatsappUrl(numero = this.marca.empresa().whatsapp || this.marca.empresa().telefono || ''): string {
    const limpio = numero.replace(/\D/g, '');
    if (!limpio) return '';
    const peru = limpio.length === 9 ? `51${limpio}` : limpio;
    return `https://wa.me/${peru}`;
  }
  readonly ruta = signal(this.router.url);
  readonly cookiesPendientes = signal(localStorage.getItem('policalum-cookies') === null);
  readonly categorias = signal<CategoriaPublica[]>([]);
  readonly sedes = signal<SedePublica[]>([]);
  readonly vitrina = signal<ProductoPublico[]>([]);
  readonly sugerencias = signal<ProductoPublico[]>([]);
  readonly escuchando = signal(false);
  readonly vozAviso = signal('');
  private espera = 0;
  private timerDesplazamiento = 0;
  private timerVista = 0;
  private readonly alConectar = (): void => this.enLinea.set(true);
  private readonly alDesconectar = (): void => this.enLinea.set(false);
  @ViewChild('caja') caja?: ElementRef<HTMLInputElement>;

  constructor() {
    this.responsive.start();
    inject(ViewportScroller).setOffset(() => [0, (document.querySelector('.header')?.getBoundingClientRect().height ?? 0) + 12]);
    this.cuenta.restaurar().subscribe();
    window.addEventListener('online', this.alConectar);
    window.addEventListener('offline', this.alDesconectar);
    this.navegacion = this.router.events.pipe(
      filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd),
    ).subscribe((evento) => {
      this.ruta.set(evento.urlAfterRedirects);
      this.masSecciones.set(false);
      let snapshot = this.router.routerState.snapshot.root;
      while (snapshot.firstChild) snapshot = snapshot.firstChild;
      this.seo.route(evento.urlAfterRedirects, String(snapshot.title || 'POLICALUM'));
      window.clearTimeout(this.timerVista);
      this.timerVista = window.setTimeout(() => {
        this.timerVista = 0;
        const stage = document.getElementById('contenido');
        if (stage) {
          this.zona.runOutsideAngular(() => this.motion.start(stage, evento.urlAfterRedirects));
          if (!snapshot.fragment) stage.focus({ preventScroll: true });
        }
      }, 0);
      if (this.angosto()) {
        this.menu.set(false);
        this.bloquearFondo();
      }
    });
    this.aplicarAncho();
    this.consultaAncho.addEventListener('change', this.alCambiarAncho);
    this.cargarDatosPublicos();
    effect(() => {
      const secuencia = this.cms.cambiosPublicos();
      const invalidacion = this.cms.invalidacion?.();
      if (secuencia > 0 && (!invalidacion || invalidacion.tipo === 'general' ||
        invalidacion.tipo === 'catalogo' || invalidacion.tipo === 'empresa')) {
        this.cargarDatosPublicos();
      }
    });
    this.preguntarCarrito.set(this.carrito.deOtroDia());
    effect(() => {
      const paquete = this.cms.paquete();
      this.seo.site(paquete, this.ruta());
      const imagen = paquete?.avisoImagen;
      if (!paquete?.avisoActivo || !imagen) {
        this.modalAviso.set(false);
        return;
      }
      this.modalAviso.set(localStorage.getItem('policalum-aviso') !== imagen);
    });
  }

  ngOnDestroy(): void {
    this.navegacion.unsubscribe();
    this.consultaAncho.removeEventListener('change', this.alCambiarAncho);
    window.clearTimeout(this.timerDesplazamiento);
    window.clearTimeout(this.timerVista);
    window.removeEventListener('online', this.alConectar);
    window.removeEventListener('offline', this.alDesconectar);
    this.motion.dispose();
    document.body.style.overflow = '';
  }

  @HostListener('window:scroll')
  alDesplazar(): void {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    document.documentElement.style.setProperty('--scroll', String(window.scrollY / max));
    this.desplazando.set(true);
    window.clearTimeout(this.timerDesplazamiento);
    this.timerDesplazamiento = window.setTimeout(() => this.desplazando.set(false), 900);
  }

  alternarMenu(): void {
    if (!this.angosto()) return;
    this.menu.update((abierto) => !abierto);
    this.bloquearFondo();
  }

  alternarMas(): void {
    this.masSecciones.update((abierto) => !abierto);
  }

  cerrarMas(): void {
    this.masSecciones.set(false);
  }

  private aplicarAncho(): void {
    const angosto = this.consultaAncho.matches;
    this.angosto.set(angosto);
    if (!angosto) this.menu.set(false);
    this.bloquearFondo();
  }

  private bloquearFondo(): void {
    document.body.style.overflow = this.angosto() && this.menu() ? 'hidden' : '';
  }

  private cargarDatosPublicos(): void {
    this.api.categorias().subscribe({ next: (lista) => this.categorias.set(lista), error: () => undefined });
    this.api.sedes().subscribe({ next: (lista) => this.sedes.set(lista), error: () => undefined });
    this.api.productos({ page: 0 }).subscribe({
      next: (pagina) => this.vitrina.set(pagina.content ?? []),
      error: () => undefined,
    });
    for (const productoId of new Set(this.carrito.snapshot().map((linea) => linea.productoId))) {
      this.api.producto(productoId).subscribe({
        next: (producto) => this.carrito.actualizarProducto(producto),
        error: (error: {status?: number}) => {
          if (error.status === 404) this.carrito.marcarNoDisponible(productoId);
        },
      });
    }
  }

  consulta(): URLSearchParams {
    return new URLSearchParams(this.ruta().split('?')[1] ?? '');
  }

  cerrarAviso(): void {
    const imagen = this.cms.paquete()?.avisoImagen;
    if (imagen) localStorage.setItem('policalum-aviso', imagen);
    this.modalAviso.set(false);
  }

  aceptarCookies(): void {
    localStorage.setItem('policalum-cookies', 'aceptadas');
    this.cookiesPendientes.set(false);
  }

  rechazarCookies(): void {
    localStorage.setItem('policalum-cookies', 'rechazadas');
    this.cookiesPendientes.set(false);
  }

  @HostListener('document:keydown.escape')
  cerrarAvisoConTecla(): void {
    if (this.modalAviso()) this.cerrarAviso();
  }

  conservarCarrito(): void {
    this.carrito.confirmarDia();
    this.preguntarCarrito.set(false);
  }

  descartarCarrito(): void {
    this.carrito.vaciar();
    this.preguntarCarrito.set(false);
  }

  esCatalogo(): boolean {
    const path = this.ruta().split('?')[0];
    return path === '/' || path === '/catalogo';
  }

  categoriaActiva(): string {
    return this.consulta().get('categoria') ?? '';
  }

  enProductos(): boolean {
    return this.ruta().split('?')[0] === '/catalogo';
  }

  sugerir(valor: string): void {
    window.clearTimeout(this.espera);
    const q = valor.trim();
    if (q.length < 2) {
      this.sugerencias.set([]);
      return;
    }
    this.espera = window.setTimeout(() => {
      this.api.productos({ q, page: 0, size: 6 }).subscribe({
        next: (pagina) => this.sugerencias.set(pagina.content ?? []),
        error: () => this.sugerencias.set([]),
      });
    }, 220);
  }

  elegirProducto(id: string): void {
    this.sugerencias.set([]);
    if (this.caja) this.caja.nativeElement.value = '';
    this.router.navigate(['/catalogo', id]);
  }

  dictar(): void {
    if (this.escuchando()) {
      this.motor?.stop();
      return;
    }
    void this.empezarDictado();
  }

  private async empezarDictado(): Promise<void> {
    const ventana = window as Window & { SpeechRecognition?: new () => Reconocimiento; webkitSpeechRecognition?: new () => Reconocimiento };
    const Motor = ventana.SpeechRecognition || ventana.webkitSpeechRecognition;
    if (!Motor) {
      this.vozAviso.set('Este navegador no tiene dictado. Escribe el producto en el buscador.');
      return;
    }
    if (!window.isSecureContext) {
      this.vozAviso.set('El dictado solo funciona con https o en esta computadora.');
      return;
    }
    try {
      const flujo = await navigator.mediaDevices.getUserMedia({ audio: true });
      flujo.getTracks().forEach((pista) => pista.stop());
    } catch {
      this.vozAviso.set('Permite el micrófono para buscar por voz.');
      this.escuchando.set(false);
      return;
    }
    const reconocimiento = new Motor();
    this.motor = reconocimiento;
    this.dictadoFinal = '';
    reconocimiento.lang = 'es-PE';
    reconocimiento.interimResults = true;
    reconocimiento.continuous = true;
    reconocimiento.maxAlternatives = 3;
    this.escuchando.set(true);
    this.vozAviso.set('Di el producto que buscas.');
    reconocimiento.onresult = (evento) => {
      let texto = '';
      let cerro = false;
      for (let i = evento.resultIndex ?? 0; i < evento.results.length; i += 1) {
        const frase = evento.results[i];
        texto += frase?.[0]?.transcript ?? '';
        if (frase?.isFinal) cerro = true;
      }
      const dicho = texto.trim();
      if (dicho && this.caja) this.caja.nativeElement.value = dicho;
      if (dicho) this.vozAviso.set(`Escuché “${dicho}”.`);
      if (cerro && dicho) {
        this.dictadoFinal = dicho;
        reconocimiento.stop();
      }
    };
    reconocimiento.onerror = (evento) => {
      const codigo = evento.error ?? '';
      if (codigo === 'aborted' || codigo === 'no-speech') return;
      if (codigo === 'not-allowed' || codigo === 'service-not-allowed') {
        this.vozAviso.set('Permite el micrófono para buscar por voz.');
      } else if (codigo === 'audio-capture') {
        this.vozAviso.set('No encuentro un micrófono en este aparato.');
      } else if (codigo === 'language-not-supported' && reconocimiento.lang !== 'es-ES') {
        reconocimiento.lang = 'es-ES';
        try { reconocimiento.start(); return; } catch { /* el cierre avisa */ }
      } else if (codigo === 'network') {
        this.vozAviso.set('El dictado necesita internet. Escribe el producto.');
      } else {
        this.vozAviso.set('No se escuchó la frase. Intenta de nuevo.');
      }
      this.escuchando.set(false);
    };
    reconocimiento.onend = () => {
      this.escuchando.set(false);
      const dicho = this.dictadoFinal.trim();
      if (dicho) {
        this.vozAviso.set(`Buscando “${dicho}”.`);
        this.irBusqueda(dicho);
        return;
      }
      if (this.vozAviso() === 'Di el producto que buscas.' || this.vozAviso().startsWith('Escuché')) {
        this.vozAviso.set('No se escuchó la frase. Intenta de nuevo.');
      }
    };
    try {
      reconocimiento.start();
    } catch {
      this.escuchando.set(false);
      this.vozAviso.set('No pude abrir el micrófono. Intenta de nuevo.');
    }
  }

  irBusqueda(texto: string): void {
    const q = texto.trim();
    this.sugerencias.set([]);
    if (!q) {
      this.router.navigate(['/catalogo']);
      return;
    }
    this.api.productos({ q, page: 0, size: 8 }).subscribe({
      next: (pagina) => {
        const lista = pagina.content ?? [];
        const exacto = lista.find((producto) =>
          producto.nombre.toLowerCase() === q.toLowerCase() || (producto.codigoSku ?? '').toLowerCase() === q.toLowerCase());
        const destino = exacto ?? (lista.length === 1 ? lista[0] : null);
        if (destino) this.router.navigate(['/catalogo', destino.id]);
        else this.router.navigate(['/catalogo'], { queryParams: { q } });
      },
      error: () => this.router.navigate(['/catalogo'], { queryParams: { q } }),
    });
  }

  enfocarBusqueda(): void {
    if (this.caja?.nativeElement) this.caja.nativeElement.focus();
    else void this.router.navigate(['/materiales']);
  }

  logoError(event: Event): void {
    const image = event.target;
    if (image instanceof HTMLImageElement) image.hidden = true;
    this.logoVisible.set(false);
  }

  sumar(producto: ProductoPublico, evento: Event): void {
    evento.preventDefault();
    evento.stopPropagation();
    if (!producto.disponible || producto.precioVisible === false) return;
    this.carrito.agregar({
      productoId: producto.id,
      nombre: producto.nombre,
      precio: producto.precioPublico,
      cantidad: 1,
      imagenUrl: producto.imagenUrl,
      unidad: producto.unidad || 'unidad',
    });
  }

}
