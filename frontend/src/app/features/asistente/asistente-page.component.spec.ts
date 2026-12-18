import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TokenService } from '../../services/token.service';
import { AsistentePageComponent } from './asistente-page.component';

const session = signal<{ id: string; sedeId: string; sedeNombre: string } | null>(null);
const sessionGeneration = signal(0);

describe('AsistentePageComponent', () => {
  beforeEach(async () => {
    session.set({ id: 'usuario-prueba', sedeId: 'sede-prueba', sedeNombre: 'Sede de prueba' });
    sessionGeneration.set(0);
    await TestBed.configureTestingModule({
      imports: [AsistentePageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: TokenService,
          useValue: {
            session,
            sessionGeneration,
            getUser: () => session(),
            isAdmin: () => false,
          },
        },
      ],
    }).compileComponents();
  });

  it('prioriza el chat en una columna y mantiene accesos a recursos internos', () => {
    const fixture = TestBed.createComponent(AsistentePageComponent);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).not.toContain('Acceso según tus permisos');
    expect(root.querySelector('.workspace-layout > .workspace-main .intro h1')?.textContent?.trim()).toBe('¿Qué necesitas resolver?');
    expect(root.querySelector('.workspace-layout > aside')).toBeNull();
    expect(root.querySelector('.workspace-layout > .workspace-main app-recursos')).not.toBeNull();
    expect(root.querySelector('.workspace-layout > .workspace-main app-asistente')).not.toBeNull();
    expect(root.querySelector('.workspace-layout > .workspace-main app-recursos + app-asistente')).not.toBeNull();
    fixture.destroy();
  });
});
