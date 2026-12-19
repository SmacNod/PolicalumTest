import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { ClienteCuentaService } from './cliente-cuenta.service';

describe('ClienteCuentaService', () => {
  let http: HttpTestingController;
  afterEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
  });

  it('restores session from HttpOnly cookie without storing tokens in localStorage', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    const service = TestBed.inject(ClienteCuentaService);
    let resultado: unknown;
    service.restaurar().subscribe((sesion) => resultado = sesion);
    const request = http.expectOne((req) => req.url.endsWith('/public/clientes/sesion'));
    expect(request.request.withCredentials).toBe(true);
    request.flush({
      clienteId: 'cliente-1', nombre: 'Cliente', email: 'cliente@correo.test',
      documento: '12345678', telefono: '999999999', expiresAt: null,
    });

    expect(resultado).toBeTruthy();
    expect(service.activa()).toBe(true);
    expect(localStorage.getItem('policalum-cliente-token')).toBeNull();
    http.verify();
  });
});
