import { afterEach, describe, expect, it } from 'vitest';
import { CarritoService } from './carrito.service';

describe('CarritoService', () => {
  afterEach(() => {
    localStorage.removeItem('policalum-carrito');
    localStorage.removeItem('policalum-carrito-dia');
  });

  it('updates saved line prices and availability from the ERP product', () => {
    const carrito = new CarritoService();
    carrito.agregar({
      productoId: 'p-1',
      nombre: 'Precio anterior',
      precio: 10,
      cantidad: 2,
      unidad: 'plancha',
    });

    const actualizar = Reflect.get(carrito, 'actualizarProducto');
    if (typeof actualizar === 'function') {
      actualizar.call(carrito, {
        id: 'p-1',
        nombre: 'Precio actualizado',
        precioPublico: 15,
        disponible: false,
        destacado: false,
        esFraccionable: false,
        fracciones: [],
      });
    }

    expect(carrito.snapshot()[0]).toMatchObject({
      nombre: 'Precio actualizado',
      precio: 15,
      disponible: false,
    });
  });
});
