import { Injectable, signal } from '@angular/core';

export type ThemeName = 'light' | 'dark';

const THEME_PREFERENCE_KEY = 'erp-theme';

/** Respeta la selección manual; si no existe, combina el sistema y la hora local. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<ThemeName>('light');

  constructor() {
    const saved = typeof localStorage === 'undefined'
      ? null
      : localStorage.getItem(THEME_PREFERENCE_KEY);
    const initial = saved === 'light' || saved === 'dark'
      ? saved
      : this.detectInitialTheme();

    this.apply(initial, false);
  }

  toggle(): void {
    this.apply(this.theme() === 'dark' ? 'light' : 'dark');
  }

  apply(theme: ThemeName, persist = true): void {
    this.theme.set(theme);
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme === 'dark' ? 'dark' : 'light';
    if (persist && typeof localStorage !== 'undefined') {
      localStorage.setItem(THEME_PREFERENCE_KEY, theme);
    }
  }

  private detectInitialTheme(): ThemeName {
    const prefersDark = typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const localHour = new Date().getHours();
    const isNight = localHour < 6 || localHour >= 18;

    return prefersDark || isNight ? 'dark' : 'light';
  }
}
