import { signal } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CmsStore } from '../core/cms.store';
import { CarritoService } from '../core/carrito.service';
import { PortalApi } from '../core/portal.api';
import { SeoService } from '../core/seo.service';
import { TemporadasStore } from '../core/temporadas.store';
import { ProductoComponent } from './producto.component';

describe('ProductoComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('reloads product details when ERP data changes', () => {
    const cambiosPublicos = signal(0);
    const producto = {
      id: 'p-1',
      nombre: 'Producto',
      precioPublico: 12,
      disponible: true,
      destacado: false,
      esFraccionable: false,
      fracciones: [],
    };
    const api = {
      producto: vi.fn(() => of(producto)),
      productos: vi.fn(() => of({ content: [] })),
    };
    const route = {
      paramMap: of(convertToParamMap({ id: 'p-1' })),
      snapshot: { paramMap: convertToParamMap({ id: 'p-1' }) },
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: PortalApi, useValue: api },
        { provide: CmsStore, useValue: { cambiosPublicos } },
        { provide: CarritoService, useValue: { agregar: vi.fn() } },
        { provide: TemporadasStore, useValue: { celebrar: vi.fn() } },
        { provide: SeoService, useValue: { product: vi.fn() } },
        { provide: ActivatedRoute, useValue: route },
        { provide: Meta, useValue: { updateTag: vi.fn() } },
        { provide: Title, useValue: { setTitle: vi.fn() } },
      ],
    });
    const component = TestBed.runInInjectionContext(() => new ProductoComponent());
    component.ngOnInit();

    cambiosPublicos.set(1);
    TestBed.flushEffects();

    expect(api.producto).toHaveBeenCalledTimes(2);
  });

  it('calculates a clear percentage for an offer badge', () => {
    const component = Object.create(ProductoComponent.prototype) as ProductoComponent;
    expect(component.descuento({
      id:'p', nombre:'Oferta', precioPublico:75, precioLista:100,
      disponible:true, destacado:false, esFraccionable:false, oferta:true, fracciones:[],
    })).toBe(25);
  });
});
