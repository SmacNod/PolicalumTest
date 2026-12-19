import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '../../../services/auth.service';
import { AvatarService } from '../../../shared/services/avatar.service';
import { CajaSessionService } from '../../../shared/services/caja-session.service';
import { HeaderComponent } from './header';
import { LayoutService } from '../../../shared/services/layout.service';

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

  it('lays out search first and actions in the requested order without a keyboard hint', () => {
    fixture.detectChanges();
    const header = fixture.nativeElement as HTMLElement;
    const search = header.querySelector('.search-shell');
    const actions = header.querySelector('.header-actions');
    const labels = Array.from(actions?.querySelectorAll('[data-header-action]') ?? [])
      .map((item) => item.getAttribute('data-header-action'));

    expect(search).not.toBeNull();
    expect(search!.compareDocumentPosition(actions!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(labels).toEqual(['portal', 'assistant', 'site', 'theme', 'notifications', 'profile']);
    expect(header.textContent).not.toContain('Ctrl');
    expect(header.textContent).not.toContain('⌘');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('exposes a centered mobile menu control that opens the sidebar drawer', () => {
    const layout = TestBed.inject(LayoutService);
    const trigger = fixture.nativeElement.querySelector('.mobile-sidebar-trigger') as HTMLButtonElement;

    expect(trigger).not.toBeNull();
    trigger.click();
    expect(layout.mobileOpen()).toBe(true);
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

  it('marks the profile avatar with the current cash-register state, even when a photo is set', () => {
    const caja = TestBed.inject(CajaSessionService);
    const avatar = TestBed.inject(AvatarService);
    avatar.url.set('/foto-perfil.png');
    caja.turno.set({ id: 'turno-test', estado: 'ABIERTO' });
    fixture.detectChanges();

    const profileAvatar = fixture.nativeElement.querySelector('.profile-trigger .avatar') as HTMLElement;
    expect(profileAvatar.classList.contains('caja-abierta')).toBe(true);
    expect(profileAvatar.querySelector('img')).not.toBeNull();
    expect(profileAvatar.getAttribute('aria-label')).toBe('Caja abierta');

    caja.turno.set(null);
    fixture.detectChanges();
    expect(profileAvatar.classList.contains('caja-cerrada')).toBe(true);
    expect(profileAvatar.getAttribute('aria-label')).toBe('Caja cerrada');

    caja.turno.set({ id: 'turno-cerrado', estado: 'CERRADO' });
    fixture.detectChanges();
    expect(profileAvatar.classList.contains('caja-cerrada')).toBe(true);
    expect(profileAvatar.getAttribute('aria-label')).toBe('Caja cerrada');
    fixture.destroy();
  });
});
