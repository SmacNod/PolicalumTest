import { describe, it, expect, vi } from 'vitest';
import { AsistenteComponent } from './asistente.component';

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
});
