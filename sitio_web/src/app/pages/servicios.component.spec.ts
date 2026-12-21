import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { provideRouter } from '@angular/router';
import { CmsStore } from '../core/cms.store';
import { PortalApi } from '../core/portal.api';
import { ServiciosComponent } from './servicios.component';

describe('ServiciosComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('reloads ERP services when public data changes', () => {
    const cambiosPublicos = signal(0);
    const invalidacion = signal<any>(null);
    const api = {
      servicios: vi.fn(() => of([])),
      categorias: vi.fn(() => of([{ id: '1', nombre: 'Policarbonatos' }])),
      sedes: vi.fn(() => of([{ id: '1', nombre: 'Sede' }])),
      productos: vi.fn(() => of({ content: [], totalElements: 18 })),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: PortalApi, useValue: api },
        { provide: CmsStore, useValue: {
          cambiosPublicos,
          invalidacion,
          afecta: (tipo: string) => invalidacion()?.tipo === tipo || invalidacion()?.tipo === 'general',
        } },
      ],
    });
    const component = TestBed.runInInjectionContext(() => new ServiciosComponent());
    component.ngOnInit();

    cambiosPublicos.set(1);
    TestBed.flushEffects();

    expect(api.servicios).toHaveBeenCalledTimes(2);
    expect(component.categorias()).toHaveLength(1);
    expect(component.productos()).toBe(18);
  });

  it('declares visible service metrics with motion counter hooks', () => {
    const api = {
      servicios: vi.fn(() => of([])),
      categorias: vi.fn(() => of([{ id: '1', nombre: 'Policarbonatos' }])),
      sedes: vi.fn(() => of([{ id: '1', nombre: 'Sede' }])),
      productos: vi.fn(() => of({ content: [], totalElements: 18 })),
    };
    TestBed.configureTestingModule({
      imports: [ServiciosComponent],
      providers: [
        provideRouter([]),
        { provide: PortalApi, useValue: api },
        { provide: CmsStore, useValue: { cambiosPublicos: signal(0), invalidacion: signal(null), afecta: () => false } },
      ],
    });
    const fixture = TestBed.createComponent(ServiciosComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('[data-motion-count]')).toHaveLength(3);
    expect(fixture.nativeElement.querySelector('.services-hero > .viewport-hero-media')).toBeTruthy();
  });

  it('does not reload services for an unrelated catalog invalidation', () => {
    const cambiosPublicos = signal(0);
    const invalidacion = signal<any>(null);
    const api = {
      servicios: vi.fn(() => of([])),
      categorias: vi.fn(() => of([])),
      sedes: vi.fn(() => of([])),
      productos: vi.fn(() => of({ content: [], totalElements: 0 })),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: PortalApi, useValue: api },
        { provide: CmsStore, useValue: {
          cambiosPublicos,
          invalidacion,
          afecta: (tipo: string) => invalidacion()?.tipo === tipo || invalidacion()?.tipo === 'general',
        } },
      ],
    });
    const component = TestBed.runInInjectionContext(() => new ServiciosComponent());
    component.ngOnInit();

    invalidacion.set({ tipo: 'catalogo', secuencia: 1 });
    cambiosPublicos.set(1);
    TestBed.flushEffects();

    expect(api.servicios).toHaveBeenCalledTimes(1);
    expect(api.categorias).toHaveBeenCalledTimes(2);
    expect(api.productos).toHaveBeenCalledTimes(2);
  });
});
