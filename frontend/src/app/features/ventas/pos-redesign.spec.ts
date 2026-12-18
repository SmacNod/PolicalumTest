import { describe, expect, it, vi } from 'vitest';
import { PosComponent } from './pos.component';
import { Fraccion, Producto } from './ventas-api.service';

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
  pos.productos = productos;
  pos.servicios = [];
  pos.catalogo = 'productos';
  pos.busqueda = '';
  pos.favoritos = new Set<string>();
  pos.fracciones = {};
  pos.fraccionesExpandidas = new Set<string>();
  pos.carrito = [];
  pos.stock = {};
  pos.stockListo = true;
  pos.almacenId = 'almacen-1';
  pos.categoriaSeleccionada = '';
  pos.checkoutAbierto = false;
  pos.error = '';
  pos.mensaje = '';
  return pos;
}

describe('rediseño del catálogo y finalización del POS', () => {
  it('filtra el catálogo por la categoría seleccionada', () => {
    const pos = crearPos([
      producto('p1', { id: 'cat-a', nombre: 'Planchas' }),
      producto('p2', { id: 'cat-b', nombre: 'Accesorios' }),
    ]);
    pos.categoriaSeleccionada = 'cat-a';

    expect(pos.productosVisibles.map((item) => item.id)).toEqual(['p1']);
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
