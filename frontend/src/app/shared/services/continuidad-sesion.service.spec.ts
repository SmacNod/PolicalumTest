import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { ContinuidadSesionService } from './continuidad-sesion.service';

describe('ContinuidadSesionService', () => {
  it('emits and redeems short-lived one-time continuity codes', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const service = TestBed.inject(ContinuidadSesionService);
    const http = TestBed.inject(HttpTestingController);

    const emitted = service.emitir().toPromise();
    http.expectOne(`${environment.apiUrl}/api/v1/sesiones/continuidad/emitir`).flush({
      token: 'a'.repeat(43),
      expiraEnSegundos: 60,
    });
    await expect(emitted).resolves.toMatchObject({ expiraEnSegundos: 60 });

    const redeemed = service.redimir('a'.repeat(43)).toPromise();
    const request = http.expectOne(`${environment.apiUrl}/api/v1/sesiones/continuidad/redimir`);
    expect(request.request.body).toEqual({ token: 'a'.repeat(43) });
    request.flush({
      token: 'access',
      usuarioId: '1',
      nombre: 'Admin',
      email: 'admin@test.local',
      rol: 'ROLE_ADMIN',
      totpConfigurado: false,
    });
    await expect(redeemed).resolves.toMatchObject({ token: 'access' });
    http.verify();
  });
});
