import { WritableSignal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CarritoService } from '../core/carrito.service';
import { CmsStore } from '../core/cms.store';
import { EmpresaStore } from '../core/empresa.store';
import { FormatoCotizacion, LineaCarrito, VistaCotizacion } from '../core/models';
import { PortalApi } from '../core/portal.api';
import { CotizarComponent } from './cotizar.component';
import { ClienteCuentaService } from '../core/cliente-cuenta.service';

describe('CotizarComponent', () => {
  let component: CotizarComponent;
  let lineas: LineaCarrito[];
  let api: {
    formatoCotizacion: ReturnType<typeof vi.fn>;
    vistaCotizacion: ReturnType<typeof vi.fn>;
    cotizar: ReturnType<typeof vi.fn>;
  };
  let carrito: { snapshot: () => LineaCarrito[]; vaciar: ReturnType<typeof vi.fn> };
  let cambiosPublicos: WritableSignal<number>;

  beforeEach(() => {
    cambiosPublicos = signal(0);
    lineas = [{
      productoId: 'producto-1',
      nombre: 'Producto',
      precio: 10,
      cantidad: 2,
      unidad: 'unidad',
    }];
    const vista: VistaCotizacion = { total: 20, cargos: { distrito: 'Trujillo' }, lineas: [] };
    const formato: FormatoCotizacion = { utilidadPorcentaje: 10, distritos: [], conceptos: [] };
    api = {
      formatoCotizacion: vi.fn(() => of(formato)),
      vistaCotizacion: vi.fn(() => of(vista)),
      cotizar: vi.fn(() => of({ id: 'cotizacion-1', estado: 'PENDIENTE', total: 20, lineas: [] })),
    };
    carrito = { snapshot: () => lineas, vaciar: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: PortalApi, useValue: api },
        { provide: CarritoService, useValue: carrito },
        { provide: EmpresaStore, useValue: {} },
        { provide: CmsStore, useValue: { cambiosPublicos } },
        { provide: ClienteCuentaService, useValue: { token: () => 'customer-token', sesion: () => null } },
      ],
    });
    component = TestBed.runInInjectionContext(() => new CotizarComponent());
    component.form.setValue({
      ruc: '20123456789',
      razonSocial: 'Empresa',
      correo: 'empresa@example.com',
      telefono: '123456789',
      distrito: 'Trujillo',
      observaciones: '',
      website: '',
    });
  });

  it('requires a new preview if the district changes', () => {
    component.realizar();
    component.form.controls.distrito.setValue('Víctor Larco');

    component.enviar();

    expect(api.cotizar).not.toHaveBeenCalled();
    expect(component.vista()).toBeNull();
    expect(component.error()).toContain('Realiza la cotización nuevamente');
  });

  it('requires a new preview if cart quantities change', () => {
    component.realizar();
    lineas[0].cantidad = 3;

    component.enviar();

    expect(api.cotizar).not.toHaveBeenCalled();
    expect(component.vista()).toBeNull();
  });

  it('submits when the preview payload still matches', () => {
    component.realizar();

    component.enviar();

    expect(api.cotizar).toHaveBeenCalledWith(expect.objectContaining({
      distrito: 'Trujillo',
      lineas: [{ productoId: 'producto-1', fraccionId: undefined, cantidad: 2 }],
    }), 'customer-token');
    expect(carrito.vaciar).toHaveBeenCalled();
  });

  it('invalidates a quote preview when ERP pricing rules change', () => {
    const actualizacion: FormatoCotizacion = { utilidadPorcentaje: 12, distritos: [], conceptos: [] };
    component.ngOnInit();
    component.realizar();
    api.formatoCotizacion.mockReturnValue(of(actualizacion));

    cambiosPublicos.set(1);
    TestBed.flushEffects();

    expect(api.formatoCotizacion).toHaveBeenCalledTimes(2);
    expect(component.formato()?.utilidadPorcentaje).toBe(12);
    expect(component.vista()).toBeNull();
    expect(component.error()).toContain('Recalcula antes de enviar');
  });

  it('keeps form values when moving from review back to data', () => {
    component.realizar();
    component.revisarDatos();
    expect(component.paso()).toBe(1);
    expect(component.form.controls.razonSocial.value).toBe('Empresa');
  });
});
