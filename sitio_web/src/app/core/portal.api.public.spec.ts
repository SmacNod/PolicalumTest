import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PortalApi } from './portal.api';

describe('public ERP data', () => {
  let api: PortalApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(PortalApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    TestBed.resetTestingModule();
  });

  it('reads current categories on each refresh instead of keeping a stale snapshot', () => {
    const received: string[] = [];
    api.categorias().subscribe((categorias) => received.push(categorias[0]?.nombre ?? ''));
    http.expectOne((request) => request.url.endsWith('/catalogo/categorias'))
      .flush([{ id: '1', nombre: 'Categoría anterior', slug: 'anterior' }]);

    api.categorias().subscribe((categorias) => received.push(categorias[0]?.nombre ?? ''));
    http.expectOne((request) => request.url.endsWith('/catalogo/categorias'))
      .flush([{ id: '2', nombre: 'Categoría actualizada', slug: 'actualizada' }]);

    expect(received).toEqual(['Categoría anterior', 'Categoría actualizada']);
  });
});
