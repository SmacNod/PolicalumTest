import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { sedeInterceptor } from '../../../core/interceptors/sede.interceptor';
import { SedeFiltroService } from '../../../shared/services/sede-filtro.service';
import { FacturacionElectronicaApiService } from './facturacion-electronica.api';

describe('FacturacionElectronicaApiService', () => {
  let api: FacturacionElectronicaApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(withInterceptors([sedeInterceptor])),
      provideHttpClientTesting(),
      { provide: SedeFiltroService, useValue: { sedeId: () => '10000000-0000-4000-8000-000000000001' } },
    ] });
    api = TestBed.inject(FacturacionElectronicaApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('permite ver los emisores de todas las sedes aunque el ERP tenga una sede global activa', () => {
    api.panel().subscribe();
    const req = http.expectOne(request => request.url.endsWith('/facturacion-electronica/panel'));
    expect(req.request.params.has('sedeId')).toBe(false);
    req.flush({ piloto: true, emisores: [] });
  });

  it('consulta un resultado incierto por ID de documento después de enviar la venta', () => {
    api.emitir('venta-1', 'RESPUESTA_PERDIDA').subscribe(row => {
      expect(row.estado).toBe('INCIERTO');
      api.consultar(row.id).subscribe(consulta => expect(consulta.estado).toBe('ACEPTADO'));
    });
    const emision = http.expectOne(req => req.url.endsWith('/facturacion-electronica/emitir'));
    expect(emision.request.body).toEqual({ ventaId: 'venta-1', escenario: 'RESPUESTA_PERDIDA' });
    emision.flush({ id: 'documento-1', estado: 'INCIERTO' });
    const consulta = http.expectOne(req => req.url.endsWith('/facturacion-electronica/documento-1/consultar'));
    expect(consulta.request.method).toBe('POST');
    consulta.flush({ id: 'documento-1', estado: 'ACEPTADO' });
  });

  it('descarga el CDR como archivo mediante una solicitud HTTP del ERP', () => {
    api.evidencia('documento-1', 'cdr').subscribe(blob => expect(blob.type).toBe('application/xml'));
    const req = http.expectOne(request => request.url.endsWith('/documento-1/evidencias/cdr'));
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['<constanciaSimulada />'], { type: 'application/xml' }));
  });
});
