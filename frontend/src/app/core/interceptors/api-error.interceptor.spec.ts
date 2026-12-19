import { HttpClient, HttpContext, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { apiErrorInterceptor, HTTP_SILENCIOSO } from './api-error.interceptor';
import { ToastService } from '../../shared/services/toast.service';
import { TokenService } from '../../services/token.service';

describe('apiErrorInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  const logout = vi.fn();
  const toastError = vi.fn();
  let refresh: string | null;

  beforeEach(() => {
    logout.mockReset();
    toastError.mockReset();
    refresh = null;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: TokenService, useValue: { getRefresh: () => refresh, logout, setToken: vi.fn(), setRefresh: vi.fn(), setUser: vi.fn() } },
        { provide: ToastService, useValue: { error: toastError } },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    TestBed.resetTestingModule();
  });

  it('handles a non-string error message and closes the expired session', () => {
    let fallo: unknown;
    http.get('/api/v1/stock/almacen/test').subscribe({ error: (error: unknown) => { fallo = error; } });

    httpTesting.expectOne('/api/v1/stock/almacen/test').flush(
      { message: 401 },
      { status: 401, statusText: 'Unauthorized' },
    );

    expect(fallo).toMatchObject({ status: 401, message: 'Tu sesión expiró. Vuelve a iniciar sesión.' });
    expect(logout).toHaveBeenCalledOnce();
    expect(toastError).not.toHaveBeenCalled();
  });

  it('no cierra sesión cuando la renovación funciona y el reintento responde 404', () => {
    refresh = 'refresh-test';
    let fallo: unknown;
    http.get('/api/v1/rrhh/legajos/me').subscribe({ error: (error: unknown) => { fallo = error; } });
    httpTesting.expectOne('/api/v1/rrhh/legajos/me').flush({}, { status: 401, statusText: 'Unauthorized' });
    const solicitudRefresh = httpTesting.expectOne(r => r.url.endsWith('/api/v1/auth/refresh'));
    solicitudRefresh.flush({ token: 'nuevo-token', refreshToken: 'nuevo-refresh', usuarioId: '1', nombre: 'Usuario', email: 'u@example.test', rol: 'ROLE_ADMIN', sedeId: 'sede-1' });
    httpTesting.expectOne('/api/v1/rrhh/legajos/me').flush({ message: 'No hay legajo' }, { status: 404, statusText: 'Not Found' });
    expect(fallo).toMatchObject({ status: 404 });
    expect(logout).not.toHaveBeenCalled();
  });

  it('keeps silent background failures from showing a global error toast', () => {
    http.get('/api/v1/configuracion/publica', {
      context: new HttpContext().set(HTTP_SILENCIOSO, true),
    }).subscribe({ error: () => undefined });

    httpTesting.expectOne('/api/v1/configuracion/publica').flush(
      { message: 'Backend unavailable' },
      { status: 500, statusText: 'Server Error' },
    );

    expect(toastError).not.toHaveBeenCalled();
  });
});
