import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from '../../services/auth.service';
import { MarcaService } from '../../shared/services/marca.service';
import { TemporadaErpService } from '../../shared/services/temporada-erp.service';
import { LoginComponent } from './login.component';
import { ApiProblem } from '../../core/api/openapi.types';
import { Subject } from 'rxjs';

describe('LoginComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({
    providers: [{ provide: TemporadaErpService, useValue: { acento: () => null } }],
  }));
  it('renders the configured brand, interactive 3D roof, and no demo inspector', async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { login: vi.fn() } },
        {
          provide: MarcaService,
          useValue: {
            logoSrc: () => '/POLICALUM.png',
            nombre: () => 'POLICALUM S.A.C.',
            usarRespaldo: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const artwork = root.querySelector('.roof-canvas');
    const logo = root.querySelector<HTMLImageElement>('.brand-logo');

    expect(artwork).toBeTruthy();
    expect(logo?.src).toContain('/POLICALUM.png');
    expect(root.textContent).not.toContain('Probar vistas');
    expect(root.textContent).not.toContain('Vista del sistema');
    expect(root.querySelectorAll('.roof-finish-btn')).toHaveLength(3);
  });

  it('shows specific inline login errors while the user completes the fields', async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { login: vi.fn() } },
        { provide: MarcaService, useValue: { logoSrc: () => '/POLICALUM.png', nombre: () => 'POLICALUM', usarRespaldo: vi.fn() } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.componentInstance.emailTouched = true;
    fixture.componentInstance.passwordTouched = true;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#email-error')?.textContent).toContain('correo');
    expect(fixture.nativeElement.querySelector('#password-error')?.textContent).toContain('contraseña');
    expect(fixture.nativeElement.querySelector('#email')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('keeps the form editable and waits for an explicit retry after an outage', async () => {
    const respuesta = new Subject<never>();
    const login = vi.fn(() => respuesta);
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { login } },
        { provide: MarcaService, useValue: { logoSrc: () => '/POLICALUM.png', nombre: () => 'POLICALUM', usarRespaldo: vi.fn() } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;
    component.email = 'admin@example.test';
    component.password = '12345678';

    component.onSubmit();
    respuesta.error({ status: 0, message: 'Backend unavailable' } as ApiProblem);
    component.onOffline();
    component.onOnline();

    expect(component.isLoading).toBe(false);
    expect(login).toHaveBeenCalledTimes(1);
    expect(component.email).toBe('admin@example.test');
    expect(component.error).toContain('Pulsa Ingresar');
    component.onSubmit();
    expect(login).toHaveBeenCalledTimes(2);
  });

  it('ignores duplicate submissions until the user cancels the current attempt', async () => {
    const login = vi.fn(() => new Subject<any>());
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { login } },
        { provide: MarcaService, useValue: { logoSrc: () => '/POLICALUM.png', nombre: () => 'POLICALUM', usarRespaldo: vi.fn() } },
      ],
    }).compileComponents();
    const component = TestBed.createComponent(LoginComponent).componentInstance;
    component.email = 'admin@example.test';
    component.password = '12345678';

    component.onSubmit();
    component.onSubmit();
    expect(login).toHaveBeenCalledTimes(1);
    component.cancelarConexion();
    component.onSubmit();

    expect(login).toHaveBeenCalledTimes(2);
  });
});
