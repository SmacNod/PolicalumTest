import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '../../../services/auth.service';
import { HeaderComponent } from './header';

describe('HeaderComponent', () => {
  let component: HeaderComponent;
  let fixture: ComponentFixture<HeaderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: AuthService, useValue: { getCurrentUser: () => null, logout: () => undefined } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HeaderComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('shows the ERP summary between the module search and website link', () => {
    fixture.detectChanges();
    const header = fixture.nativeElement as HTMLElement;
    const search = header.querySelector('.search-shell');
    const summary = header.querySelector('.header-context');
    const actions = header.querySelector('.header-actions');

    expect(summary).not.toBeNull();
    expect(summary?.textContent).toContain('Sistema de gestión');
    expect(summary?.textContent).toContain('Ventas, inventario, compras y finanzas');
    expect(search!.compareDocumentPosition(summary!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(summary!.compareDocumentPosition(actions!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('offers profile, password, and sign-out actions in the avatar menu', () => {
    const botonAvatar = fixture.nativeElement.querySelector('.dropdown:last-child > button') as HTMLButtonElement;
    botonAvatar.click();
    fixture.detectChanges();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Mi perfil');
    expect(texto).toContain('Seguridad y contraseña');
    expect(texto).toContain('Cerrar sesión');
  });
});
