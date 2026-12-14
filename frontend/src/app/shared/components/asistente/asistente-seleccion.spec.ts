import { describe, it, expect, vi } from 'vitest';
import { AsistenteComponent } from './asistente.component';
import { signal } from '@angular/core';
import { PosComponent } from '../../../features/ventas/pos.component';

describe('selección del asistente', () => {
  it('elimina la selección compartida al limpiar la cotización', () => {
    const c = Object.create(AsistenteComponent.prototype) as AsistenteComponent;
    const set = vi.fn();
    Object.defineProperty(c, 'chat', { value: { seleccion: { set } } });
    c.limpiarCotizacion();
    expect(set).toHaveBeenCalledWith([]);
    expect(c.lineas).toHaveLength(1);
  });
  it('avisa si se intenta transferir servicios en lugar de omitirlos', () => {
    const c = Object.create(AsistenteComponent.prototype) as AsistenteComponent;
    const agregar = vi.fn(), set = vi.fn();
    Object.defineProperty(c, 'chat', { value: { seleccion: { set }, agregar } });
    c.lineas = [{ tipo:'servicio', id:'s1', fraccionId:'', cantidad:1 }];
    c.compartirSeleccion();
    expect(set).not.toHaveBeenCalled();
    expect(agregar).toHaveBeenCalledWith(expect.objectContaining({ texto: expect.stringContaining('servicios') }));
  });
  it('prepara una coincidencia exacta y el POS la incorpora con stock disponible', () => {
    const seleccion = signal<any[]>([]);
    const chat = { seleccion, agregar: vi.fn() };
    const a = Object.create(AsistenteComponent.prototype) as AsistenteComponent;
    Object.defineProperty(a, 'chat', {value:chat});
    a.lineas = [{tipo:'producto',id:'',fraccionId:'',cantidad:1}];
    a.sugerencias = [{busqueda:'SKU-1',cantidad:2,candidatos:[{id:'p1',nombre:'Producto',sku:'SKU-1',fraccionable:false}]}];
    (a as any).agregarCoincidenciasExactas();
    expect(seleccion()).toEqual([{id:'p1',nombre:'Producto',fraccionId:'',cantidad:2}]);
    const pos = Object.create(PosComponent.prototype) as PosComponent;
    Object.defineProperty(pos, 'conversacion', {value:{actual:()=>({chat})}});
    pos.productos = [{id:'p1',nombre:'Producto',esFraccionable:false,precioVentaBase:10,unidad:'UNID'}] as never;
    pos.fracciones={}; pos.stock={p1:5}; pos.stockListo=true; pos.almacenId='a'; pos.carrito=[]; pos.error=''; pos.mensaje='';
    (pos as any).resaltar=vi.fn();
    (pos as any).aplicarSeleccionAutomatica();
    expect(pos.carrito[0].cantidad).toBe(2); expect(seleccion()).toEqual([]);
  });
});
