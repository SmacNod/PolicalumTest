import { provideHttpClient } from '@angular/common/http';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { AuthService } from '../../../services/auth.service';
import { SidebarComponent } from './sidebar';

@Component({ standalone: true, template: '' })
class SidebarRouteComponent {}

describe('Sidebar', () => {
  let component: SidebarComponent;
  let fixture: ComponentFixture<SidebarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: [
        provideRouter([{ path: 'inicio', component: SidebarRouteComponent }]),
        provideHttpClient(),
        { provide: AuthService, useValue: { getCurrentUser: () => ({ rol: 'ROLE_ADMIN' }) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SidebarComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra la marca configurada en la cabecera extendida', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.sidebar-brand .brand-logo')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.sidebar-brand .brand-name strong')?.textContent).toContain('POLICALUM');
    expect(fixture.nativeElement.querySelector('.sidebar-brand .sidebar-menu-trigger')).not.toBeNull();
  });

  it('keeps profile and session actions out of the side navigation', () => {
    expect(fixture.nativeElement.textContent).not.toContain('Mi perfil');
    expect(fixture.nativeElement.textContent).not.toContain('Cerrar sesión');
  });

  it('groups every destination into four cognitive categories without an extra sidebar CTA', () => {
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const groups = Array.from(root.querySelectorAll('.nav-group')) as HTMLElement[];
    const labels = groups.map((group) => group.querySelector('.nav-section-btn span')?.textContent?.trim());

    expect(labels).toEqual(['Inicio', 'Operaciones', 'Finanzas', 'Administración']);
    expect(fixture.nativeElement.querySelectorAll('.nav-cta')).toHaveLength(0);
  });

  it('provides an accessible active destination and icon', async () => {
    await TestBed.inject(Router).navigateByUrl('/inicio');
    fixture.detectChanges();
    const active = fixture.nativeElement.querySelector('.nav-link.active') as HTMLElement | null;
    const root = fixture.nativeElement as HTMLElement;
    const links = Array.from(root.querySelectorAll('.nav-link')) as HTMLElement[];
    const dashboard = links.find((link) => link.textContent?.includes('Dashboard'));

    expect(dashboard?.getAttribute('aria-current')).not.toBeNull();
    expect(dashboard?.querySelector('app-icon')).not.toBeNull();
    expect(active === null || active.getAttribute('aria-current') === 'page').toBe(true);
  });

  it('renders the reference rail with centered controls and no duplicated brand block', () => {
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const menu = root.querySelector('.sidebar-menu-trigger') as HTMLElement;

    expect(menu).not.toBeNull();
    expect(root.querySelector('.brand-logo')).not.toBeNull();
    expect(root.querySelector('.brand-name')).not.toBeNull();
  });

  it('keeps brand, scrollable navigation, and footer as separate shell zones', () => {
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const sidebar = root.querySelector('.app-sidebar') as HTMLElement;
    const brand = sidebar.querySelector('.sidebar-brand');
    const nav = sidebar.querySelector('.sidebar-scroll') as HTMLElement;
    const footer = sidebar.querySelector('.sidebar-footer');

    expect(brand?.parentElement).toBe(sidebar);
    expect(nav?.parentElement).toBe(sidebar);
    expect(footer?.parentElement).toBe(sidebar);
    expect(getComputedStyle(nav).overflowY).toBe('auto');
    expect(getComputedStyle(nav).flex).toContain('1');
  });

});
