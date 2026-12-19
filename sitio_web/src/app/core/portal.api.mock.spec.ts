import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PortalApi } from './portal.api';
import { portalMockInterceptor } from './portal.mock';

describe('PortalApi en modo mock', () => {
  let api: PortalApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(withInterceptors([portalMockInterceptor])), provideHttpClientTesting()] });
    api = TestBed.inject(PortalApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    TestBed.resetTestingModule();
  });

  it('devuelve categorías sintéticas sin llamar a un backend externo', () => {
    let nombre = '';
    api.categorias().subscribe((categorias) => { nombre = categorias[0]?.nombre ?? ''; });

    expect(nombre).toBe('Policarbonato alveolar');
    http.expectNone(() => true);
  });
});
