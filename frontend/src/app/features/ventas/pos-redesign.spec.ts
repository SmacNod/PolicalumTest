import { Component, ViewEncapsulation, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { PosComponent } from './pos.component';
import { Fraccion, Producto } from './ventas-api.service';
import { VentasApiService } from './ventas-api.service';
import { CajaSessionService } from '../../shared/services/caja-session.service';
import { InventarioSyncService } from '../../shared/services/inventario-sync.service';
import { LookupService } from '../../shared/services/lookup.service';
import { MarcaService } from '../../shared/services/marca.service';
import { ConversacionService } from '../../shared/components/asistente/conversacion.service';
import { CotizacionesApiService } from '../cotizaciones/data-access/cotizaciones.api';
import { FacturacionElectronicaApiService } from '../facturacion-electronica/data-access/facturacion-electronica.api';
import { PreformasApiService } from '../preformas/data-access/preformas.api';
import { VentasApiService as GeneratedVentasApiService } from './data-access/ventas.api';
import { SedeFiltroService } from '../../shared/services/sede-filtro.service';
import { IconComponent } from '../../shared/components/icon/icon.component';

@Component({
  selector: 'pos-global-style-host',
  standalone: true,
  imports: [PosComponent],
  encapsulation: ViewEncapsulation.None,
  template: `
    <main class="app-content" style="--color-text:#172b3a; --color-surface-solid:#fff; --color-border-strong:#667788; --color-primary:#15558a; --color-primary-soft:#e8f1fa">
      <app-pos></app-pos>
    </main>
  `,
})
class PosGlobalStyleHostComponent {}

type OpcionFraccion = {
  etiqueta: string;
  factor: number;
  fraccion?: Fraccion;
  precio: number | null;
  disponible: boolean;
  cantidad: number;
};

type PosRedesignApi = PosComponent & {
  categoriaSeleccionada: string;
  paginaCatalogo: number;
  tamanoPaginaCatalogo: number;
  productosPagina: Producto[];
  totalPaginasCatalogo: number;
  reiniciarPaginaCatalogo(): void;
  fraccionesMostradas(producto: Producto): Fraccion[];
  alternarFracciones(productoId: string): void;
  checkoutAbierto: boolean;
  abrirCheckout(): void;
  opcionesFraccion(producto: Producto): OpcionFraccion[];
  seleccionarOpcionFraccion(producto: Producto, opcion: OpcionFraccion): void;
  iniciarResumenFraccion(producto: Producto, opcion: OpcionFraccion, evento: PointerEvent): void;
  cancelarResumenFraccion(): void;
  resumenFraccion: { productoId: string; etiqueta: string; precio: number | null } | null;
};

function producto(id: string, categoria?: { id: string; nombre: string }, esFraccionable = true): Producto {
  return {
    id,
    nombre: `Producto ${id}`,
    precioVentaBase: 10,
    esFraccionable,
    categoria,
  } as Producto;
}

function crearPos(productos: Producto[] = []): PosRedesignApi {
  const pos = Object.create(PosComponent.prototype) as PosRedesignApi;
  Object.defineProperty(pos, 'cdr', { value: { detectChanges: vi.fn(), markForCheck: vi.fn() } });
  Object.defineProperty(pos, 'fiscalToken', { value: 0, writable: true });
  pos.productos = productos;
  pos.servicios = [];
  pos.catalogo = 'productos';
  pos.busqueda = '';
  pos.paginaCatalogo = 0;
  pos.tamanoPaginaCatalogo = 8;
  pos.favoritos = new Set<string>();
  pos.fracciones = {};
  pos.fraccionesExpandidas = new Set<string>();
  pos.carrito = [];
  pos.stock = {};
  pos.stockListo = true;
  pos.almacenId = 'almacen-1';
  pos.categoriaSeleccionada = '';
  pos.checkoutAbierto = false;
  pos.momentoEmision = 'POSTERIOR';
  pos.error = '';
  pos.mensaje = '';
  return pos;
}

describe('rediseño del catálogo y finalización del POS', () => {
  it('descarta respuestas fiscales de otra sede y conserva el RUC solo en una recarga fallida de la misma sede', () => {
    const pos = crearPos();
    const primera = new Subject<any>();
    const segunda = new Subject<any>();
    const recarga = new Subject<any>();
    Object.defineProperties(pos, {
      destroy$: { value: new Subject<void>() },
      facturacion: { value: { estadoPos: vi.fn().mockReturnValueOnce(primera).mockReturnValueOnce(segunda).mockReturnValueOnce(recarga) } },
    });
    pos.sedeId = 'sede-1';
    pos.cargarEstadoFiscal();
    pos.sedeId = 'sede-2';
    pos.cargarEstadoFiscal();
    primera.next({ sedeId: 'sede-1', ruc: '20000000001', estado: 'CONFIGURADO', mensaje: 'Sandbox' });
    primera.complete();
    expect(pos.rucEmpresa).toBe('');
    segunda.next({ sedeId: 'sede-2', ruc: '20000000002', estado: 'CONFIGURADO', mensaje: 'Sandbox' });
    segunda.complete();
    expect(pos.rucEmpresa).toBe('20000000002');
    pos.cargarEstadoFiscal();
    recarga.error(new Error('sin red'));
    expect(pos.estadoFiscal).toBe('stale');
    expect(pos.rucEmpresa).toBe('20000000002');
  });

  it('muestra un estado de error si la consulta fiscal supera el timeout', () => {
    vi.useFakeTimers();
    try {
      const pos = crearPos();
      Object.defineProperties(pos, {
        destroy$: { value: new Subject<void>() },
        facturacion: { value: { estadoPos: () => new Subject() } },
      });
      pos.sedeId = 'sede-1';
      pos.cargarEstadoFiscal();
      expect(pos.estadoFiscal).toBe('loading');
      vi.advanceTimersByTime(10001);
      expect(pos.estadoFiscal).toBe('error');
      expect(pos.rucEmpresa).toBe('');
    } finally {
      vi.useRealTimers();
    }
  });

  it.each(['DIRECTA', 'POSTERIOR', 'ERROR_DIRECTA'] as const)('actualiza el borrador antes de confirmar con emisión %s', (momento) => {
    const pos = crearPos();
    const put = vi.fn().mockReturnValue(of({ id: 'pre-1' }));
    const confirmar = vi.fn().mockReturnValue(of({
      venta: { id: 'venta-1', serieCorrelativo: 'B001-1', estado: 'COMPLETADA', subtotalNeto: 8.47, totalIgv: 1.53, total: 10 },
    }));
    const emitir = vi.fn().mockReturnValue(momento === 'ERROR_DIRECTA'
      ? throwError(() => new Error('Red interrumpida'))
      : of({ id: 'fiscal-1', estado: 'ACEPTADO', serie: 'B001', correlativo: '1', evidencias: ['pdf'], mensaje: 'Aceptado' }));
    Object.defineProperties(pos, {
      destroy$: { value: new Subject<void>() },
      preformas: { value: { PutApiV1PreformasId: put, PostApiV1PreformasIdConfirmar: confirmar } },
      ventasApi: { value: { PostApiV1Ventas: vi.fn(), GetApiV1VentasId: vi.fn().mockReturnValue(of({})) } },
      inventario: { value: { marcarCambio: vi.fn() } },
      caja: { value: { tocar: vi.fn() } },
      lookup: { value: { invalidate: vi.fn() } },
      facturacion: { value: { emitir } },
    });
    pos.preformaId = 'pre-1';
    pos.clienteId = '';
    pos.clientes = [];
    pos.sedes = [];
    pos.referencia = '';
    pos.comprobante = 'BOLETA';
    pos.momentoEmision = momento === 'POSTERIOR' ? 'POSTERIOR' : 'DIRECTA';
    pos.metodo = 'EFECTIVO';
    pos.turno = { id: 'turno-1', montoInicial: 0, estado: 'ABIERTO', fechaApertura: '' };
    pos.sedeId = 'sede-1';
    pos.stock = { p1: 2 };
    pos.carrito = [{ tipo: 'PRODUCTO', id: 'p1', nombre: 'Producto p1', precio: 10, cantidad: 1 }];

    pos.cobrar();

    expect(put).toHaveBeenCalledWith({ id: 'pre-1' }, expect.objectContaining({
      lineas: [{ productoId: 'p1', fraccionId: undefined, servicioId: undefined, cantidad: 1 }],
    }));
    expect(confirmar).toHaveBeenCalled();
    if (momento === 'DIRECTA') {
      expect(emitir).toHaveBeenCalledWith('venta-1');
      expect(pos.ventaRegistrada?.estadoSunat).toBe('ACEPTADO');
    } else if (momento === 'POSTERIOR') {
      expect(emitir).not.toHaveBeenCalled();
      expect(pos.ventaRegistrada?.estadoSunat).toBe('PENDIENTE');
    } else {
      expect(emitir).toHaveBeenCalledTimes(1);
      expect(confirmar).toHaveBeenCalledTimes(1);
      expect(pos.ventaRegistrada?.estadoSunat).toBe('PENDIENTE');
      expect(pos.mensajeEmision).toContain('Venta registrada');
      expect(pos.carrito).toEqual([]);
    }
  });

  it('notifica al agregar y quitar una línea del ticket', () => {
    const pos = crearPos();
    const toast = { success: vi.fn(), info: vi.fn() };
    Object.defineProperty(pos, 'toast', { value: toast });
    pos.stock = { p1: 10 };

    pos.agregarProducto(producto('p1', undefined, false));
    pos.quitar(0);

    expect(toast.success).toHaveBeenCalledWith('Agregado: Producto p1');
    expect(toast.info).toHaveBeenCalledWith('Quitado: Producto p1');
  });

  it('filtra el catálogo por la categoría seleccionada', () => {
    const pos = crearPos([
      producto('p1', { id: 'cat-a', nombre: 'Planchas' }),
      producto('p2', { id: 'cat-b', nombre: 'Accesorios' }),
    ]);
    pos.categoriaSeleccionada = 'cat-a';

    expect(pos.productosVisibles.map((item) => item.id)).toEqual(['p1']);
  });

  it('pagina los productos filtrados y vuelve a la primera página al cambiar filtros', () => {
    const items = Array.from({ length: 20 }, (_, index) => producto(`p${index}`));
    const pos = crearPos(items);
    pos.paginaCatalogo = 2;

    expect(pos.productosPagina.map((item) => item.id)).toEqual(['p16', 'p17', 'p18', 'p19']);
    expect(pos.totalPaginasCatalogo).toBe(3);

    pos.busqueda = 'Producto 1';
    pos.reiniciarPaginaCatalogo();

    expect(pos.paginaCatalogo).toBe(0);
    expect(pos.productosPagina.map((item) => item.id)).toHaveLength(8);

    pos.paginaCatalogo = 1;
    pos.cambiarTamanoPaginaCatalogo(12);
    expect(pos.paginaCatalogo).toBe(0);
    expect(pos.productosPagina).toHaveLength(11);
  });

  it('reutiliza las opciones de categoría entre detecciones de vista', () => {
    const pos = crearPos([
      producto('p1', { id: 'cat-a', nombre: 'Planchas' }),
      producto('p2', { id: 'cat-a', nombre: 'Planchas' }),
    ]);
    const opciones = pos.categoriasDisponibles;

    expect(opciones).toEqual([{ id: 'cat-a', nombre: 'Planchas' }]);
    expect(pos.categoriasDisponibles).toBe(opciones);
  });

  it('muestra cuatro fracciones y permite expandir las restantes', () => {
    const item = producto('p1');
    const pos = crearPos([item]);
    pos.fracciones['p1'] = Array.from({ length: 6 }, (_, index) => ({
      id: `f${index + 1}`,
      nombreFraccion: `Medida ${index + 1}`,
      precioVenta: (index + 1) * 10,
    }));

    const iniciales = pos.fraccionesMostradas?.(item) ?? [];
    expect(iniciales.map((fraccion) => fraccion.id)).toEqual(['f1', 'f2', 'f3', 'f4']);

    pos.alternarFracciones?.(item.id);

    const expandidas = pos.fraccionesMostradas?.(item) ?? [];
    expect(expandidas.map((fraccion) => fraccion.id)).toEqual(['f1', 'f2', 'f3', 'f4', 'f5', 'f6']);
  });

  it('muestra las cuatro medidas estándar con precio y disponibilidad reales', () => {
    const item = producto('p1');
    const pos = crearPos([item]);
    pos.fracciones['p1'] = [
      { id: 'f1', nombreFraccion: 'Plancha completa', precioVenta: 168, factorDescuentoKardex: 1 },
      { id: 'f2', nombreFraccion: 'Cuarto de plancha', precioVenta: 42, factorDescuentoKardex: 0.25 },
      { id: 'f3', nombreFraccion: 'Media plancha', precioVenta: 84, factorDescuentoKardex: 0.5 },
      { id: 'f4', nombreFraccion: 'Tres cuartos', precioVenta: 126, factorDescuentoKardex: 0.75 },
    ];
    pos.stock['p1'] = 8;

    const opciones = pos.opcionesFraccion?.(item) ?? [];

    expect(opciones.map(({ etiqueta, precio, disponible }) => ({ etiqueta, precio, disponible }))).toEqual([
      { etiqueta: '1', precio: 168, disponible: true },
      { etiqueta: '1/4', precio: 42, disponible: true },
      { etiqueta: '1/2', precio: 84, disponible: true },
      { etiqueta: '3/4', precio: 126, disponible: true },
    ]);

    pos.seleccionarOpcionFraccion?.(item, opciones[1]);

    expect(pos.carrito[0]).toMatchObject({
      detalle: 'Cuarto de plancha',
      precio: 42,
    });
  });

  describe('interfaz compacta del POS', () => {
    let productosApi: Producto[] = [];

    beforeEach(async () => {
      productosApi = [];
      const paginaVacia = () => of({ content: [], number: 0, totalPages: 1 });
      await TestBed.configureTestingModule({
        imports: [PosComponent],
        providers: [
          provideRouter([]),
          { provide: VentasApiService, useValue: { sedes: paginaVacia, productos: () => of({ content: productosApi, number: 0, totalPages: 1 }), servicios: paginaVacia, clientes: paginaVacia } },
          { provide: GeneratedVentasApiService, useValue: {} },
          { provide: CajaSessionService, useValue: { turno: () => null } },
          { provide: InventarioSyncService, useValue: { revision: () => 0 } },
          { provide: LookupService, useValue: {} },
          { provide: PreformasApiService, useValue: {} },
          { provide: CotizacionesApiService, useValue: {} },
          { provide: FacturacionElectronicaApiService, useValue: { estadoPos: (sedeId: string) => of({ sedeId, ruc: null, ambiente: null, estado: 'SIN_EMISOR', mensaje: 'Emisor fiscal sin configurar' }) } },
          { provide: MarcaService, useValue: { logoSrc: () => '', nombre: () => 'Policalum', usarRespaldo: vi.fn() } },
          { provide: SedeFiltroService, useValue: { sedeId: () => null } },
          { provide: ConversacionService, useValue: { actual: () => ({ chat: { seleccion: signal([]) } }) } },
        ],
      }).compileComponents();
    });

    it('pone la acción del asistente junto al estado de caja y reduce el seguimiento a una fila compacta', () => {
      const fixture = TestBed.createComponent(PosComponent);
      fixture.detectChanges();

      const root = fixture.nativeElement as HTMLElement;
      const actions = root.querySelector('.pos-acciones');
      expect(actions?.querySelector('.btn')?.textContent?.trim()).toBe('Usar selección del asistente');
      expect(actions?.querySelector('.caja-pendiente')?.textContent).toContain('Sin turno de caja');
      expect(actions?.querySelector('.caja-pendiente a')?.getAttribute('href')).toBe('/modules/turnos-caja');
      expect(root.textContent).not.toContain('Busca productos por nombre, código o medida y agrégalos al carrito');
      expect(getComputedStyle(root.querySelector('.pasos li button') as HTMLElement).minHeight).toBe('44px');
      fixture.destroy();
    });

    it('muestra el nombre completo del producto en lugar de limitarlo a dos líneas', () => {
      productosApi = [{
        id: 'producto-largo',
        nombre: 'Policarbonato alveolar transparente de cuatro milímetros',
        precioVentaBase: 149,
        esFraccionable: false,
      } as Producto];
      const fixture = TestBed.createComponent(PosComponent);
      fixture.detectChanges();

      const name = fixture.nativeElement.querySelector('.nombre-producto') as HTMLElement;
      expect(name.textContent?.trim()).toBe('Policarbonato alveolar transparente de cuatro milímetros');
      expect(getComputedStyle(name).getPropertyValue('-webkit-line-clamp')).not.toBe('2');
      fixture.destroy();
    });

    it('mantiene la paginación en las vistas de tarjetas y tabla', () => {
      productosApi = Array.from({ length: 10 }, (_, index) => ({
        id: `producto-${index}`,
        nombre: `Producto ${index}`,
        precioVentaBase: 10,
        esFraccionable: false,
      } as Producto));
      const fixture = TestBed.createComponent(PosComponent);
      fixture.detectChanges();

      const root = fixture.nativeElement as HTMLElement;
      expect(root.querySelectorAll('.fichas .ficha')).toHaveLength(8);
      const next = root.querySelector('button[aria-label="Página siguiente"]') as HTMLButtonElement;
      expect(next).not.toBeNull();
      next.click();
      fixture.detectChanges();
      expect(root.querySelectorAll('.fichas .ficha')).toHaveLength(2);
      expect(root.textContent).toContain('9–10 de 10');

      const tableButton = Array.from(root.querySelectorAll('.vista-catalogo button'))
        .find((button) => button.textContent?.includes('Tabla')) as HTMLButtonElement;
      tableButton.click();
      fixture.detectChanges();
      expect(root.querySelector('.fichas.tabla')).not.toBeNull();
      expect(root.querySelectorAll('.fichas .ficha')).toHaveLength(2);
      expect(getComputedStyle(root.querySelector('.fichas.tabla .precio-base') as HTMLElement).gridRow).toBe('1');
      fixture.destroy();
    });

    it('muestra los métodos de pago con icono, nombre visible, nombre accesible y color propio', () => {
      const fixture = TestBed.createComponent(PosComponent);
      fixture.componentInstance.checkoutAbierto = true;
      fixture.detectChanges();

      const buttons = Array.from(fixture.nativeElement.querySelectorAll('.pagos button')) as HTMLButtonElement[];
      expect(buttons.map((button) => button.getAttribute('data-payment-method'))).toEqual([
        'EFECTIVO', 'TARJETA', 'YAPE', 'PLIN', 'TRANSFERENCIA', 'SIP_AGORA',
      ]);
      expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
        'Efectivo', 'Tarjeta (Izipay)', 'Yape', 'Plin', 'Transferencia', 'Agora',
      ]);
      expect(buttons.every((button) => button.querySelector('app-icon') && button.querySelector('span')?.textContent?.trim())).toBe(true);
      expect(fixture.debugElement.queryAll(By.css('.pagos button app-icon')).map((icon) => (icon.componentInstance as IconComponent).name)).toEqual([
        'cash', 'card', 'phone', 'qr', 'building', 'wallet',
      ]);
      fixture.destroy();
    });

    it('deja un solo marco en el buscador y conserva un foco visible con contraste', () => {
      const competingGlobalStyles = document.createElement('style');
      competingGlobalStyles.textContent = `
        .app-content :is(input:not([type="checkbox"]):not([type="radio"]):not([type="file"]), select, textarea) {
          border: 1px solid red !important;
          background: red !important;
          box-shadow: none !important;
        }
        .app-content :is(input, select, textarea):focus-visible {
          outline: 2px solid red !important;
          box-shadow: 0 0 0 3px red !important;
        }
      `;
      document.head.appendChild(competingGlobalStyles);
      const fixture = TestBed.createComponent(PosGlobalStyleHostComponent);
      try {
        fixture.detectChanges();

        const root = fixture.nativeElement as HTMLElement;
        const input = root.querySelector('.busqueda input') as HTMLInputElement;
        const searchBox = root.querySelector('.busqueda') as HTMLElement;
        const selectedTab = root.querySelector('.tabs button.activo') as HTMLElement;

        expect(getComputedStyle(input).borderTopWidth).toBe('0px');
        expect(getComputedStyle(selectedTab).color).toBe('rgb(255, 255, 255)');
        input.focus();
        expect(getComputedStyle(input).outlineStyle).not.toBe('none');
      } finally {
        fixture.destroy();
        competingGlobalStyles.remove();
      }
    });

    it('usa superficies claras, oculta el encabezado antiguo y conserva el carrito lateral', () => {
      const fixture = TestBed.createComponent(PosGlobalStyleHostComponent);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const pos = root.querySelector('.pos') as HTMLElement;
      const head = root.querySelector('.pos-head') as HTMLElement;
      const body = root.querySelector('.cuerpo') as HTMLElement;

      expect(getComputedStyle(head).display).toBe('none');
      expect(getComputedStyle(pos).backgroundColor).toBe('rgb(238, 242, 248)');
      expect(getComputedStyle(body).gridTemplateColumns.split(' ').length).toBeGreaterThanOrEqual(2);
      fixture.destroy();
    });
  });

  it('permite solo la medida completa para productos no fraccionables', () => {
    const item = producto('p1', undefined, false);
    const pos = crearPos([item]);
    pos.stock['p1'] = 8;

    const opciones = pos.opcionesFraccion?.(item) ?? [];

    expect(opciones.map(({ etiqueta, disponible }) => ({ etiqueta, disponible }))).toEqual([
      { etiqueta: '1', disponible: true },
      { etiqueta: '1/4', disponible: false },
      { etiqueta: '1/2', disponible: false },
      { etiqueta: '3/4', disponible: false },
    ]);

    pos.seleccionarOpcionFraccion?.(item, opciones[0]);

    expect(pos.carrito[0]).toMatchObject({ detalle: undefined, precio: 10 });
  });

  it('deshabilita la medida estándar que no existe en el fraccionamiento configurado', () => {
    const item = producto('p1');
    const pos = crearPos([item]);
    pos.stock['p1'] = 8;
    pos.fracciones['p1'] = [
      { id: 'f1', nombreFraccion: 'Plancha completa', precioVenta: 168, factorDescuentoKardex: 1 },
      { id: 'f2', nombreFraccion: 'Cuarto de plancha', precioVenta: 42, factorDescuentoKardex: 0.25 },
      { id: 'f3', nombreFraccion: 'Media plancha', precioVenta: 84, factorDescuentoKardex: 0.5 },
    ];

    expect(pos.opcionesFraccion(item).map(({ etiqueta, disponible }) => ({ etiqueta, disponible }))).toEqual([
      { etiqueta: '1', disponible: true },
      { etiqueta: '1/4', disponible: true },
      { etiqueta: '1/2', disponible: true },
      { etiqueta: '3/4', disponible: false },
    ]);
  });

  it('muestra un resumen de fracción al mantener presionado en móvil', () => {
    vi.useFakeTimers();
    try {
      const item = producto('p1');
      const pos = crearPos([item]);
      pos.fracciones['p1'] = [
        { id: 'f2', nombreFraccion: 'Cuarto de plancha', precioVenta: 42, factorDescuentoKardex: 0.25 },
      ];
      pos.stock['p1'] = 8;
      const opcion = pos.opcionesFraccion?.(item)[1];

      if (opcion) pos.iniciarResumenFraccion?.(item, opcion, { pointerType: 'touch' } as PointerEvent);
      vi.advanceTimersByTime(600);

      expect(pos.resumenFraccion).toMatchObject({ productoId: 'p1', etiqueta: '1/4', precio: 42 });
      if (opcion) {
        pos.seleccionarOpcionFraccion(item, opcion);
        expect(pos.carrito).toHaveLength(0);
        pos.seleccionarOpcionFraccion(item, opcion);
        expect(pos.carrito).toHaveLength(1);
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('abre el modal de finalización con una compra en el carrito', () => {
    const pos = crearPos();
    pos.carrito = [{
      tipo: 'PRODUCTO',
      id: 'p1',
      nombre: 'Producto p1',
      precio: 10,
      cantidad: 1,
    }];

    pos.abrirCheckout?.();

    expect(pos.checkoutAbierto).toBe(true);
  });
});
