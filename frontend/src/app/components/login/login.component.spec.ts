import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from '../../services/auth.service';
import { MarcaService } from '../../shared/services/marca.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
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
});
