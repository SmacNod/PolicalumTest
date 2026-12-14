import { describe, it, expect, vi } from 'vitest';
import { PosComponent } from './pos.component';

describe('transferencia de selección al POS', () => {
  function pos(cantidad: number, stock: number) {
    const c = Object.create(PosComponent.prototype) as PosComponent;
    Object.defineProperty(c, 'conversacion', {value:{ actual: () => ({chat: {seleccion: Object.assign(() => [{id:'p1',nombre:'Producto',fraccionId:'',cantidad}], {set: vi.fn()})}}) }});
    c.productos = [{id:'p1',nombre:'Producto',esFraccionable:false,precioVentaBase:10,unidad:'UNID'}] as never;
    c.fracciones = {}; c.stock = {p1:stock}; c.stockListo = true; c.almacenId = 'a'; c.carrito = []; c.error = ''; c.mensaje = '';
    (c as unknown as {resaltar: () => void}).resaltar = vi.fn();
    return c;
  }
  it('agrega la cantidad seleccionada cuando existe stock', () => {
    const c = pos(2, 5); c.usarSeleccionAsistente();
    expect(c.carrito).toHaveLength(1); expect(c.carrito[0].cantidad).toBe(2);
  });
  it('rechaza cantidades inválidas sin modificar el carrito', () => {
    const c = pos(0, 5); c.usarSeleccionAsistente();
    expect(c.carrito).toEqual([]); expect(c.error).toContain('cantidades');
  });
  it('no deja una línea parcial cuando la cantidad excede el stock', () => {
    const c = pos(6, 5); c.usarSeleccionAsistente();
    expect(c.carrito).toEqual([]); expect(c.error).toContain('stock');
  });
});
