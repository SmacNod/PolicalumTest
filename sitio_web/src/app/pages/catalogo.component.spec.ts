import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CmsStore } from '../core/cms.store';
import { PortalApi } from '../core/portal.api';
import { CatalogoComponent } from './catalogo.component';

describe('CatalogoComponent', () => {
  afterEach(() => {
    document.body.style.overflow = '';
    TestBed.resetTestingModule();
    localStorage.removeItem('policalum-vista');
  });

  it('reloads products when public ERP data changes', () => {
    const cambiosPublicos = signal(0);
    const api = {
      categorias: vi.fn(() => of([])),
      productos: vi.fn(() => of({ content: [], totalPages: 0, totalElements: 0 })),
      destacados: vi.fn(() => of([])),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: PortalApi, useValue: api },
        { provide: CmsStore, useValue: { cambiosPublicos } },
        { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({})) } },
      ],
    });
    const component = TestBed.runInInjectionContext(() => new CatalogoComponent());
    component.ngOnInit();

    cambiosPublicos.set(1);
    TestBed.flushEffects();

    expect(api.productos).toHaveBeenCalledTimes(2);
  });

  it('changes grid and list without depending on View Transitions', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true })));
    const api = {
      categorias: vi.fn(() => of([])),
      productos: vi.fn(() => of({ content: [], totalPages: 0, totalElements: 0 })),
      destacados: vi.fn(() => of([])),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: PortalApi, useValue: api },
        { provide: CmsStore, useValue: { cambiosPublicos: signal(0) } },
        { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({})) } },
      ],
    });
    const component = TestBed.runInInjectionContext(() => new CatalogoComponent());
    component.cambiarVista(true);
    expect(component.vistaLista()).toBe(true);
    expect(localStorage.getItem('policalum-vista')).toBe('lista');
  });

  it('filters products immediately without navigation or reloading', () => {
    const api = {
      categorias: vi.fn(() => of([])),
      productos: vi.fn(() => of({ content: [], totalPages: 0, totalElements: 0 })),
      destacados: vi.fn(() => of([])),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: PortalApi, useValue: api },
        { provide: CmsStore, useValue: { cambiosPublicos: signal(0) } },
        { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({})) } },
      ],
    });
    const c = TestBed.runInInjectionContext(() => new CatalogoComponent());
    c.productos.set([
      { id: '1', nombre: 'Plancha alveolar 6 mm', precioPublico: 100, disponible: true, destacado: false, esFraccionable: false, fracciones: [] },
      { id: '2', nombre: 'Perfil de aluminio', precioPublico: 20, disponible: true, destacado: false, esFraccionable: false, fracciones: [] },
    ]);
    c.tipo.set('Perfil');
    expect(c.visibles().map((item) => item.id)).toEqual(['2']);
    expect(c.filtrosAbiertos()).toBe(false);
  });

  it('bloquea el scroll del documento mientras el sidebar de filtros está abierto', () => {
    const api = {
      categorias: vi.fn(() => of([])),
      productos: vi.fn(() => of({ content: [], totalPages: 0, totalElements: 0 })),
      destacados: vi.fn(() => of([])),
    };
    document.body.style.overflow = 'auto';
    TestBed.configureTestingModule({
      providers: [
        { provide: PortalApi, useValue: api },
        { provide: CmsStore, useValue: { cambiosPublicos: signal(0) } },
        { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({})) } },
      ],
    });
    const c = TestBed.runInInjectionContext(() => new CatalogoComponent());
    c.filtrosAbiertos.set(true);
    TestBed.flushEffects();
    expect(document.body.style.overflow).toBe('hidden');

    c.filtrosAbiertos.set(false);
    TestBed.flushEffects();
    expect(document.body.style.overflow).toBe('auto');
    document.body.style.overflow = '';
  });
});
