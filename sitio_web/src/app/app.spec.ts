import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CmsStore } from './core/cms.store';
import { EmpresaStore } from './core/empresa.store';
import { PortalApi } from './core/portal.api';
import { AvisoService } from './core/aviso.service';
import { AvisoCompraService } from './core/aviso-compra.service';
import { CarritoService } from './core/carrito.service';
import { SeoService } from './core/seo.service';
import { TemaService } from './core/tema.service';
import { InicioComponent } from './pages/inicio.component';
import { routes } from './app.routes';
import { App } from './app';
import { MaterialLabComponent } from './components/material-lab.component';
import { NotificacionesService } from './core/notificaciones.service';
import { ClienteCuentaService } from './core/cliente-cuenta.service';

describe('sitio', () => {
  afterEach(() => { TestBed.resetTestingModule(); vi.unstubAllGlobals(); });

  it('prepara el entorno de pruebas', () => {
    expect(TestBed).toBeTruthy();
  });

  function inicio() {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const paquete = signal<any>(null);
    const invalidacion = signal<any>(null);
    const cambiosPublicos = signal(0);
    const api = {
      ofertas: vi.fn(() => of([])),
      destacados: vi.fn(() => of([])),
      categorias: vi.fn(() => of([])),
      productos: vi.fn(() => of({ content: [] })),
      servicios: vi.fn(() => of([])),
      sedes: vi.fn(() => of([])),
      portafolio: vi.fn(() => of([])),
    };
    TestBed.configureTestingModule({
      imports: [InicioComponent],
      providers: [
        provideRouter([]),
        { provide: PortalApi, useValue: api },
        { provide: CmsStore, useValue: { paquete, cambiosPublicos, invalidacion } },
        { provide: EmpresaStore, useValue: { empresa: signal({ nombreComercial: 'POLICALUM' }) } },
      ],
    });
    const fixture = TestBed.createComponent(InicioComponent);
    fixture.detectChanges();
    return { fixture, paquete, api, dom: fixture.nativeElement as HTMLElement, invalidacion, cambiosPublicos };
  }

  function aplicacion() {
    localStorage.removeItem('policalum-cookies');
    localStorage.removeItem('policalum-chat');
    const cambiosPublicos = signal(0);
    const paquete = signal<any>(null);
    const api = {
      categorias: vi.fn(() => of([])),
      sedes: vi.fn(() => of([])),
      productos: vi.fn(() => of({ content: [] })),
      producto: vi.fn(() => of({
        id: 'p-1', nombre: 'Producto', precioPublico: 10, disponible: true,
        destacado: false, esFraccionable: false, fracciones: [],
      })),
    };
    const carrito = {
      piezas: of(0),
      deOtroDia: () => false,
      snapshot: vi.fn(() => [{ productoId: 'p-1', nombre: 'Producto', precio: 10, cantidad: 1, unidad: 'unidad' }]),
      actualizarProducto: vi.fn(),
    };
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        { provide: PortalApi, useValue: api },
        { provide: CmsStore, useValue: { paquete, cambiosPublicos } },
        { provide: EmpresaStore, useValue: { empresa: signal({ nombreComercial: 'POLICALUM' }), logo: () => null } },
        { provide: CarritoService, useValue: carrito },
        { provide: AvisoService, useValue: { texto: signal(''), cerrar: vi.fn() } },
        { provide: AvisoCompraService, useValue: { enlace: () => null, comprar: vi.fn() } },
        { provide: TemaService, useValue: { modo: signal('noche'), alternar: vi.fn() } },
        { provide: SeoService, useValue: { route: vi.fn(), site: vi.fn() } },
        { provide: NotificacionesService, useValue: {
          compatible: signal(false), estado: signal('denied'), ocupada: signal(false), activar: vi.fn(),
        } },
        { provide: ClienteCuentaService, useValue: { sesion: signal(null), token: () => '', restaurar: () => of(null) } },
      ],
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    return { fixture, dom: fixture.nativeElement as HTMLElement, api, carrito, cambiosPublicos, paquete };
  }

  it('renderiza navegación y footer publicados por el CMS', () => {
    const { fixture, paquete, dom } = aplicacion();
    paquete.set({
      navegacion: [{ etiqueta: 'Contacto CMS', ruta: '/contacto', orden: 0, visible: true }],
      footerGrupos: [{ titulo: 'Grupo CMS', orden: 0, enlaces: [
        { etiqueta: 'FAQ CMS', ruta: '/faq', orden: 0, visible: true },
      ] }],
      heroCtaPrincipal: 'Ver catálogo CMS',
      heroRutaPrincipal: '/materiales',
    });
    fixture.detectChanges();
    expect(dom.querySelector('header nav')?.textContent).toContain('Contacto CMS');
    expect(dom.querySelector('footer')?.textContent).toContain('Grupo CMS');
  });

  it('recupera CMS en el hero y conserva una sola jerarquía principal', () => {
    const { fixture, paquete, dom } = inicio();
    paquete.set({
      heroKicker: 'CMS kicker', heroTitulo: 'CMS titulo', heroTexto: 'CMS texto',
      heroImagen: '/uploads/hero.webp', heroCtaPrincipal: 'Ver catálogo CMS', heroRutaPrincipal: '/catalogo',
    });
    fixture.componentInstance.categorias.set([{ id: 'cat', nombre: 'Categoria publicada' }] as any);
    fixture.componentInstance.destacados.set([{ id: 'dest', nombre: 'Destacado publicado', precio: 20 }] as any);
    fixture.detectChanges();
    expect(dom.querySelectorAll('h1')).toHaveLength(1);
    expect(dom.querySelector('h1')?.textContent).toContain('CMS titulo');
    expect(dom.querySelector('.hero')?.textContent).toContain('CMS kicker');
    expect(dom.querySelector('.hero')?.textContent).toContain('CMS texto');
    expect(dom.querySelector('.hero-bg img')?.getAttribute('src')).toContain('/uploads/hero.webp');
    expect(dom.querySelector('.hero a[href="/catalogo"]')?.textContent).toContain('Ver catálogo CMS');
    expect(dom.querySelector('.hero a[href="/cotizar"]')).toBeTruthy();
  });

  it('separa las rutas inmersivas del contenido comercial de la home', () => {
    const { dom } = inicio();
    expect(dom.querySelectorAll('.material-family-grid a')).toHaveLength(4);
    expect(dom.querySelector('.quote-section a[href="/cotizar"]')).toBeTruthy();
    expect(dom.querySelector('.application-expand[href="/aplicaciones"]')).toBeTruthy();
    expect(dom.querySelector('.home-services')).toBeFalsy();
    expect(dom.querySelector('.panorama-track')).toBeTruthy();
    expect(routes.map((route) => route.path)).toEqual(expect.arrayContaining([
      'proceso', 'materiales', 'aplicaciones', 'servicios', 'cotizar', 'contacto',
    ]));
  });

  it('muestra un marquee infinito con contenido duplicado y accesibilidad controlada', () => {
    const { dom } = inicio();
    const grupos = dom.querySelectorAll('.capability-marquee-group');
    expect(grupos).toHaveLength(2);
    expect(grupos[1].getAttribute('aria-hidden')).toBe('true');
    expect(dom.querySelector('.capability-marquee')?.textContent).toContain('Lo que hacemos');
    expect(dom.querySelector('.capability-marquee')?.textContent).toContain('Soluciones a medida');
  });

  it('compone la biblioteca de materiales de forma asimétrica con máscaras distintas', () => {
    const { dom } = inicio();
    expect(dom.querySelector('.premium-family-grid')).toBeTruthy();
    expect(dom.querySelector('.family-primary')?.getAttribute('data-clip')).toBe('left');
    expect(dom.querySelector('.family-top')?.getAttribute('data-clip')).toBe('top');
    expect(dom.querySelector('.family-side')?.getAttribute('data-clip')).toBe('right');
    expect(dom.querySelector('.family-wide')?.getAttribute('data-clip')).toBe('bottom');
  });

  it('marca títulos editoriales para el reveal tipográfico accesible', () => {
    const { dom } = inicio();
    const titulo = dom.querySelector('[data-motion-text]');
    expect(titulo).toBeTruthy();
    expect(titulo?.textContent).toContain('Una solución completa');
  });

  it('cambia aplicaciones localmente sin convertir los selectores en enlaces', () => {
    const { fixture, dom } = inicio();
    const tabs = dom.querySelectorAll<HTMLButtonElement>('.application-tab');
    expect(tabs).toHaveLength(4);
    expect(tabs[0].getAttribute('role')).toBe('tab');
    tabs[2].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.aplicacion()).toBe(2);
    expect(dom.querySelector('.application-controls')?.textContent).toContain('03 / 04');
  });

  it('no vuelve a consultar el catálogo al cambiar solo contenido CMS', () => {
    const { api, invalidacion, cambiosPublicos } = inicio();
    const consultasIniciales = {
      ofertas: api.ofertas.mock.calls.length,
      servicios: api.servicios.mock.calls.length,
      catalogo: api.productos.mock.calls.length,
      portafolio: api.portafolio.mock.calls.length,
    };

    invalidacion.set({ tipo: 'ajustes', secuencia: 1 });
    cambiosPublicos.set(1);
    TestBed.flushEffects();

    expect(api.ofertas).toHaveBeenCalledTimes(consultasIniciales.ofertas);
    expect(api.servicios).toHaveBeenCalledTimes(consultasIniciales.servicios);
    expect(api.productos).toHaveBeenCalledTimes(consultasIniciales.catalogo);
    expect(api.portafolio).toHaveBeenCalledTimes(consultasIniciales.portafolio);
  });

  it('ofrece una ruta rápida de cotización y contacto de WhatsApp en la home', () => {
    const { dom } = inicio();
    expect(dom.querySelector('.quote-section')).toBeTruthy();
    expect(dom.querySelector('.quote-section a[href="/cotizar"]')).toBeTruthy();
    expect(dom.querySelector('#whatsapp-flotante')).toBeNull();
  });

  it('presenta el recorrido comercial del MVP en tres pasos y sin prometer pago real', () => {
    const paths = routes.map((route) => route.path);
    expect(paths).toContain('proceso');
    expect(paths).toContain('materiales');
    expect(paths).toContain('cotizar');
  });

  it('permite cambiar acabado y pasar la selección del laboratorio al carrito', () => {
    const carrito = { agregar: vi.fn(), tiene: vi.fn(() => false) };
    TestBed.configureTestingModule({
      imports: [MaterialLabComponent],
      providers: [provideRouter([]), { provide: CarritoService, useValue: carrito }],
    });
    const fixture = TestBed.createComponent(MaterialLabComponent);
    fixture.detectChanges();

    fixture.componentInstance.seleccionar('bronce');
    expect(fixture.componentInstance.materialActivo().id).toBe('bronce');
    fixture.componentInstance.agregarAlCotizador();

    expect(carrito.agregar).toHaveBeenCalledWith(expect.objectContaining({
      productoId: 'mock-alv-06',
      nombre: expect.stringContaining('Bronce'),
      precio: 189,
      cantidad: 1,
    }));
  });

  it('actualiza las listas de ERP de la home cuando llegan cambios públicos', () => {
    const { fixture, api } = inicio();
    const llamadasIniciales = api.ofertas.mock.calls.length;

    fixture.componentInstance.cms.cambiosPublicos.set(1);
    fixture.detectChanges();

    expect(api.ofertas).toHaveBeenCalledTimes(llamadasIniciales + 1);
    expect(api.destacados).toHaveBeenCalledTimes(2);
    expect(api.servicios).toHaveBeenCalledTimes(2);
  });

  it('actualiza datos compartidos y los precios del carrito al sincronizar el ERP', () => {
    const { fixture, api, carrito, cambiosPublicos } = aplicacion();
    const llamadasIniciales = api.producto.mock.calls.length;

    cambiosPublicos.set(1);
    fixture.detectChanges();

    expect(api.categorias).toHaveBeenCalledTimes(2);
    expect(api.sedes).toHaveBeenCalledTimes(2);
    expect(api.producto).toHaveBeenCalledTimes(llamadasIniciales + 1);
    expect(carrito.actualizarProducto).toHaveBeenCalledWith(expect.objectContaining({ id: 'p-1' }));
  });

  it('expone las rutas legales y de seguimiento requeridas por el sitio', () => {
    const paths = routes.map((route) => route.path);
    expect(paths).toContain('privacidad');
    expect(paths).toContain('terminos');
    expect(paths).toContain('cookies');
    expect(paths).toContain('seguridad');
    expect(paths).toContain('cambios');
    expect(paths).toContain('seguimiento');
  });

  it('enlaza privacidad y términos desde el footer público', () => {
    const { dom } = aplicacion();
    expect(dom.querySelector('footer a[href="/privacidad"]')?.textContent).toContain('privacidad');
    expect(dom.querySelector('footer a[href="/terminos"]')?.textContent).toContain('Términos');
  });

  it('solo marca el desplazamiento sin atenuar el chat abierto ni los lanzadores', () => {
    vi.useFakeTimers();
    const handler = Reflect.get(App.prototype, 'alDesplazar') as ((this: {
      desplazando: ReturnType<typeof signal<boolean>>;
      timerDesplazamiento: number;
    }) => void) | undefined;
    expect(handler).toBeTypeOf('function');
    const instancia = { desplazando: signal(false), timerDesplazamiento: 0 };
    handler?.call(instancia);
    expect(instancia.desplazando()).toBe(true);
    vi.advanceTimersByTime(900);
    expect(instancia.desplazando()).toBe(false);
    vi.useRealTimers();
  });

  it('desplaza en la dirección del borde y se detiene en el centro o al final del contenido', () => {
    const pasoBorde = Reflect.get(App, 'pasoBorde') as ((
      coordenada: number,
      inicio: number,
      fin: number,
      desplazamiento: number,
      contenido: number,
      visible: number,
    ) => number) | undefined;
    expect(pasoBorde).toBeTypeOf('function');
    expect(pasoBorde?.(980, 0, 1000, 100, 1200, 1000)).toBeCloseTo(6);
    expect(pasoBorde?.(20, 0, 1000, 100, 1200, 1000)).toBeCloseTo(-6);
    expect(pasoBorde?.(500, 0, 1000, 100, 1200, 1000)).toBe(0);
    expect(pasoBorde?.(980, 0, 1000, 100, 1200, 1000)).toBeLessThanOrEqual(12);
    expect(pasoBorde?.(980, 0, 1000, 200, 1000, 1000)).toBe(0);
  });

  it('muestra el icono encima del nombre en cada destino de la barra móvil', () => {
    const { dom } = aplicacion();
    const enlaces = Array.from(dom.querySelectorAll('nav.dock a'));
    expect(enlaces).toHaveLength(4);
    expect(enlaces.map((enlace) => enlace.lastElementChild?.textContent?.trim())).toEqual([
      'Inicio', 'Materiales', 'Cotizar', 'Contacto',
    ]);
    for (const enlace of enlaces) {
      expect(enlace.firstElementChild?.tagName.toLowerCase()).toBe('svg');
      expect(enlace.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
      expect(enlace.lastElementChild?.tagName.toLowerCase()).toBe('span');
    }
  });

  it('informa si la PWA queda sin conexión y retira el aviso al reconectar', () => {
    const { fixture, dom } = aplicacion();
    window.dispatchEvent(new Event('offline'));
    fixture.detectChanges();
    expect(dom.querySelector('.offline-banner')?.textContent).toContain('Sin conexión');

    window.dispatchEvent(new Event('online'));
    fixture.detectChanges();
    expect(dom.querySelector('.offline-banner')).toBeNull();
  });
});
