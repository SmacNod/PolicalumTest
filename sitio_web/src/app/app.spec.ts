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

describe('sitio', () => {
  afterEach(() => { TestBed.resetTestingModule(); vi.unstubAllGlobals(); });

  it('prepara el entorno de pruebas', () => {
    expect(TestBed).toBeTruthy();
  });

  function inicio() {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const paquete = signal<any>(null);
    const api = {
      ofertas: vi.fn(() => of([])),
      destacados: vi.fn(() => of([])),
      categorias: vi.fn(() => of([])),
      productos: vi.fn(() => of({ content: [] })),
      servicios: vi.fn(() => of([])),
      portafolio: vi.fn(() => of([])),
    };
    TestBed.configureTestingModule({
      imports: [InicioComponent],
      providers: [
        provideRouter([]),
        { provide: PortalApi, useValue: api },
        { provide: CmsStore, useValue: { paquete, cambiosPublicos: signal(0) } },
        { provide: EmpresaStore, useValue: { empresa: signal({ nombreComercial: 'POLICALUM' }) } },
      ],
    });
    const fixture = TestBed.createComponent(InicioComponent);
    fixture.detectChanges();
    return { fixture, paquete, api, dom: fixture.nativeElement as HTMLElement };
  }

  function aplicacion() {
    localStorage.removeItem('policalum-cookies');
    localStorage.removeItem('policalum-chat');
    const cambiosPublicos = signal(0);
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
        { provide: CmsStore, useValue: { paquete: signal(null), cambiosPublicos } },
        { provide: EmpresaStore, useValue: { empresa: signal({ nombreComercial: 'POLICALUM' }), logo: () => null } },
        { provide: CarritoService, useValue: carrito },
        { provide: AvisoService, useValue: { texto: signal(''), cerrar: vi.fn() } },
        { provide: AvisoCompraService, useValue: { enlace: () => null, comprar: vi.fn() } },
        { provide: TemaService, useValue: { modo: signal('noche'), alternar: vi.fn() } },
        { provide: SeoService, useValue: { route: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    return { fixture, dom: fixture.nativeElement as HTMLElement, api, carrito, cambiosPublicos };
  }

  it('recupera CMS sin segundo h1 y mantiene el recorrido y conjuntos separados', () => {
    const { fixture, paquete, dom } = inicio();
    paquete.set({ heroKicker: 'CMS kicker', heroTitulo: 'CMS titulo', heroTexto: 'CMS texto' });
    fixture.componentInstance.categorias.set([{ id: 'cat', nombre: 'Categoria publicada' }] as any);
    fixture.componentInstance.destacados.set([{ id: 'dest', nombre: 'Destacado publicado', precio: 20 }] as any);
    fixture.detectChanges();
    expect(dom.querySelectorAll('h1')).toHaveLength(1);
    expect(dom.querySelector('#marca')?.textContent).toContain('CMS titulo');
    expect(dom.querySelector('#marca')?.textContent).toContain('CMS texto');
    const orden = ['producto', 'marca', 'ensamblaje', 'categorias', 'catalogo', 'aplicaciones', 'servicios', 'confianza', 'sedes', 'mapa', 'contacto'];
    for (let i = 1; i < orden.length; i++) {
      expect(dom.querySelector('#' + orden[i - 1])!.compareDocumentPosition(dom.querySelector('#' + orden[i])!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    expect(dom.querySelectorAll('#ofertas, #destacados, #novedades')).toHaveLength(3);
    expect(dom.querySelector('#contacto a')?.getAttribute('href')).toBe('/cotizar');
    expect(dom.querySelector('form')).toBeNull();
  });

  it('conserva carrusel, posters y las seis piezas del visor sin recortar la galeria', () => {
    const { fixture, dom } = inicio();
    const component = fixture.componentInstance;
    expect(dom.querySelectorAll('app-galeria-materiales')).toHaveLength(1);
    expect(dom.querySelectorAll('.reel-item:not([aria-hidden])')).toHaveLength(6);
    expect(dom.querySelector('.hero-banner [role=img]')?.getAttribute('aria-label')).toContain(component.clips[0].titulo);
    component.avanzar(-1);
    fixture.detectChanges();
    expect(component.banner()).toBe(2);
    expect(dom.querySelector('.hero-banner [role=img]')?.getAttribute('aria-label')).toContain(component.clips[2].titulo);
    component.cine.set(true);
    fixture.detectChanges();
    expect(dom.querySelector('.hero-banner video')?.getAttribute('src')).toBe(component.clips[2].src);
    expect(dom.querySelector('.hero-banner video')?.getAttribute('poster')).toBe(component.clips[2].poster);
    component.irBanner(1);
    component.ngOnDestroy();
  });

  it('ofrece una ruta rápida de cotización y contacto de WhatsApp en la home', () => {
    const { dom } = inicio();
    expect(dom.querySelector('#cotizador-rapido')).toBeTruthy();
    expect(dom.querySelector('#cotizador-rapido a[href="/cotizar"]')).toBeTruthy();
    expect(dom.querySelector('#whatsapp-flotante')).toBeNull();
  });

  it('presenta el recorrido comercial del MVP en tres pasos y sin prometer pago real', () => {
    const { dom } = inicio();
    const recorrido = dom.querySelector('#ruta-mvp');
    expect(recorrido).toBeTruthy();
    expect(recorrido?.querySelectorAll('[data-step]')).toHaveLength(3);
    expect(recorrido?.textContent).toContain('Elige tus materiales');
    expect(recorrido?.textContent).toContain('Recibe una cotización');
    expect(recorrido?.textContent).toContain('Coordina despacho o recojo');
    expect(recorrido?.textContent).not.toContain('Compra ahora');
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
    expect(paths).toContain('cookies');
    expect(paths).toContain('seguridad');
    expect(paths).toContain('cambios');
    expect(paths).toContain('seguimiento');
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
    expect(enlaces).toHaveLength(5);
    expect(enlaces.map((enlace) => enlace.querySelector('.dock-label')?.textContent?.trim())).toEqual([
      'Inicio', 'Productos', 'Cotizar', 'Carrito', 'Cuenta',
    ]);
    for (const enlace of enlaces) {
      expect(enlace.firstElementChild?.tagName.toLowerCase()).toBe('svg');
      expect(enlace.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
      expect(enlace.lastElementChild?.classList.contains('dock-label')).toBe(true);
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
