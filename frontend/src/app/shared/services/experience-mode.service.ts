import { Injectable, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

export type ExperienceMode = 'standard' | 'tv' | 'wearable' | 'kiosk';

const STORAGE_KEY = 'policalum_experience_mode';
const MODES: ExperienceMode[] = ['standard', 'tv', 'wearable', 'kiosk'];
const SENSITIVE_ROUTES = [
  '/modules/finanzas',
  '/modules/cuentas-por-pagar',
  '/modules/facturacion-electronica',
  '/modules/rrhh',
  '/modules/auditoria',
  '/modules/users',
  '/modules/roles',
  '/modules/configuracion',
];

@Injectable({ providedIn: 'root' })
export class ExperienceModeService {
  readonly mode = signal<ExperienceMode>(this.readSavedMode());

  constructor(private readonly router: Router) {
    this.applyMode(this.mode());
    window.addEventListener('keydown', this.onKeydown);
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => this.protectSensitiveNavigation());
  }

  setMode(mode: ExperienceMode): void {
    this.mode.set(mode);
    localStorage.setItem(STORAGE_KEY, mode);
    this.applyMode(mode);
    this.protectSensitiveNavigation();
  }

  private readSavedMode(): ExperienceMode {
    const saved = localStorage.getItem(STORAGE_KEY) as ExperienceMode | null;
    return saved && MODES.includes(saved) ? saved : 'standard';
  }

  private applyMode(mode: ExperienceMode): void {
    document.documentElement.dataset['experience'] = mode;
  }

  private protectSensitiveNavigation(): void {
    if (this.mode() === 'standard') return;
    const path = this.router.url.split('?')[0];
    if (SENSITIVE_ROUTES.some((route) => path.startsWith(route))) {
      void this.router.navigateByUrl('/inicio');
    }
  }

  moveSpatialFocus(key: 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown'): void {
    const current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : document.querySelector<HTMLElement>('a[href], button:not([disabled]), input, select, textarea, [tabindex="0"]');
    if (!current || this.mode() !== 'tv') return;

    const origin = current.getBoundingClientRect();
    const candidates = Array.from(document.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]',
    )).filter((element) => element !== current && !element.closest('[aria-hidden="true"]'));

    const directional = candidates
      .map((element) => ({ element, rect: element.getBoundingClientRect() }))
      .filter(({ rect }) => {
        if (key === 'ArrowLeft') return rect.right <= origin.left + 1;
        if (key === 'ArrowRight') return rect.left >= origin.right - 1;
        if (key === 'ArrowUp') return rect.bottom <= origin.top + 1;
        return rect.top >= origin.bottom - 1;
      })
      .map(({ element, rect }) => {
        const dx = key === 'ArrowLeft'
          ? origin.left - rect.right
          : key === 'ArrowRight'
            ? rect.left - origin.right
            : Math.abs((rect.left + rect.width / 2) - (origin.left + origin.width / 2));
        const dy = key === 'ArrowUp'
          ? origin.top - rect.bottom
          : key === 'ArrowDown'
            ? rect.top - origin.bottom
            : Math.abs((rect.top + rect.height / 2) - (origin.top + origin.height / 2));
        return { element, score: Math.abs(dx) + Math.abs(dy) * 3 };
      })
      .sort((a, b) => a.score - b.score);

    directional[0]?.element.focus();
  }

  private readonly onKeydown = (event: KeyboardEvent): void => {
    if (this.mode() !== 'tv') return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      this.moveSpatialFocus(event.key);
    } else if (event.key === 'Escape' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };
}
