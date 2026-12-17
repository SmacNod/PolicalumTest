import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  const previousTheme = localStorage.getItem('erp-theme');
  const previousMatchMedia = window.matchMedia;

  function setSystemDark(prefersDark: boolean): void {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: () => ({ matches: prefersDark }),
    });
  }

  function setLocalHour(hour: number): void {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 15, hour, 0, 0));
  }

  afterEach(() => {
    if (previousTheme === null) {
      localStorage.removeItem('erp-theme');
    } else {
      localStorage.setItem('erp-theme', previousTheme);
    }
    document.documentElement.removeAttribute('data-theme');
    vi.useRealTimers();
    if (typeof previousMatchMedia === 'function') {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        writable: true,
        value: previousMatchMedia,
      });
    } else {
      delete (window as unknown as { matchMedia?: typeof window.matchMedia }).matchMedia;
    }
  });

  it('uses Corporate Light in daytime when no manual or system-dark preference exists', () => {
    localStorage.removeItem('erp-theme');
    setSystemDark(false);
    setLocalHour(12);

    const theme = new ThemeService();

    expect(theme.theme()).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('erp-theme')).toBeNull();
  });

  it('uses Anodized Dark at night when no manual preference exists', () => {
    localStorage.removeItem('erp-theme');
    setSystemDark(false);
    setLocalHour(21);

    const theme = new ThemeService();

    expect(theme.theme()).toBe('dark');
    expect(localStorage.getItem('erp-theme')).toBeNull();
  });

  it('honors the operating system dark preference during daytime', () => {
    localStorage.removeItem('erp-theme');
    setSystemDark(true);
    setLocalHour(12);

    const theme = new ThemeService();

    expect(theme.theme()).toBe('dark');
    expect(localStorage.getItem('erp-theme')).toBeNull();
  });

  it('preserves an explicitly saved dark preference', () => {
    localStorage.setItem('erp-theme', 'dark');
    setSystemDark(false);
    setLocalHour(12);

    const theme = new ThemeService();

    expect(theme.theme()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('lets an explicitly saved light preference override night and system dark', () => {
    localStorage.setItem('erp-theme', 'light');
    setSystemDark(true);
    setLocalHour(21);

    const theme = new ThemeService();

    expect(theme.theme()).toBe('light');
  });

  it('persists a user choice made with the manual toggle', () => {
    localStorage.removeItem('erp-theme');
    setSystemDark(false);
    setLocalHour(12);

    const theme = new ThemeService();
    theme.toggle();

    expect(theme.theme()).toBe('dark');
    expect(localStorage.getItem('erp-theme')).toBe('dark');
  });
});
