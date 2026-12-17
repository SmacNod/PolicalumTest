import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '../../../services/auth.service';
import { SidebarComponent } from './sidebar';

describe('Sidebar', () => {
  let component: SidebarComponent;
  let fixture: ComponentFixture<SidebarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: AuthService, useValue: { getCurrentUser: () => null } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SidebarComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra POLICALUM sin el sufijo societario en la marca del sidebar', () => {
    fixture.detectChanges();
    const marca = fixture.nativeElement.querySelector('.brand-name strong') as HTMLElement;
    expect(marca.textContent?.trim()).toBe('POLICALUM');
  });

  it('keeps profile and session actions out of the side navigation', () => {
    expect(fixture.nativeElement.textContent).not.toContain('Mi perfil');
    expect(fixture.nativeElement.textContent).not.toContain('Cerrar sesión');
  });
});
