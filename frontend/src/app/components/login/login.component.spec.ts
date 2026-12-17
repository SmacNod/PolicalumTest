import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from '../../services/auth.service';
import { MarcaService } from '../../shared/services/marca.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  it('renders the decorative 3D canopy in the login hero', async () => {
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

    const artwork = fixture.nativeElement.querySelector('.login-story .industrial-visual .canopy-model');

    expect(artwork).toBeTruthy();
    expect(artwork.closest('[aria-hidden="true"]')).toBeTruthy();
  });
});
