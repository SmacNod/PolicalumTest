import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { TokenService } from '../../../services/token.service';

import { NavbarComponent } from './navbar';

@Component({
  standalone: true,
  template: '',
})
class NavbarTestPageComponent {}

describe('NavbarComponent', () => {
  let component: NavbarComponent;
  let fixture: ComponentFixture<NavbarComponent>;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [provideRouter([{ path: '**', component: NavbarTestPageComponent }])],
    }).compileComponents();

    TestBed.inject(TokenService).setUser({
      id: 'user-1',
      nombre: 'Usuario de prueba',
      email: 'usuario@example.test',
      rol: 'ROLE_ADMIN',
    });
    fixture = TestBed.createComponent(NavbarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders an icon and label for every quick-link navigation item', () => {
    const root = fixture.nativeElement as HTMLElement;
    const links = Array.from(root.querySelectorAll('.app-navbar > a'));

    expect(links.length).toBeGreaterThan(0);
    expect(links.every((link) => link.querySelector('app-icon') && link.querySelector('.quick-link-label'))).toBe(true);
  });

  it('provides one-word mobile labels without losing the descriptive destination name', () => {
    const root = fixture.nativeElement as HTMLElement;
    const links = Array.from(root.querySelectorAll('.app-navbar > a'));

    expect(links.every((link) => {
      const shortLabel = link.querySelector('.quick-link-short-label')?.textContent?.trim() ?? '';
      return shortLabel.length > 0 && !shortLabel.includes(' ');
    })).toBe(true);
    expect(links[0].getAttribute('aria-label')).toBe('Inicio: Dashboard');
  });

  it('keeps secondary modules reachable from a mobile More menu', () => {
    const root = fixture.nativeElement as HTMLElement;
    const more = root.querySelector<HTMLButtonElement>('.app-navbar-more-trigger');

    expect(more?.textContent).toContain('Más');
    more?.click();
    fixture.detectChanges();
    expect(root.querySelectorAll('.app-navbar-more a').length).toBeGreaterThan(0);
    expect(more?.getAttribute('aria-expanded')).toBe('true');
  });

  it('orders quick links by how often the user visits each module', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/modules/ventas');
    await router.navigateByUrl('/modules/cotizaciones');
    await router.navigateByUrl('/modules/ventas');
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const labels = Array.from(root.querySelectorAll('.app-navbar > a'))
      .map((link) => link.querySelector('.quick-link-label')?.textContent?.trim());
    expect(labels.slice(0, 2)).toEqual(['Ventas', 'Cotizaciones']);
  });

  it('keeps quick-link usage rankings isolated between users', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/modules/ventas');
    await router.navigateByUrl('/modules/cotizaciones');
    await router.navigateByUrl('/modules/ventas');
    fixture.detectChanges();

    TestBed.inject(TokenService).setUser({
      id: 'user-2',
      nombre: 'Otra persona',
      email: 'otra@example.test',
      rol: 'ROLE_ADMIN',
    });
    await router.navigateByUrl('/modules/devoluciones');
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const firstLink = root.querySelector('.app-navbar > a') as HTMLAnchorElement;
    expect(firstLink.querySelector('.quick-link-label')?.textContent?.trim()).toBe('Devoluciones');
  });
});
