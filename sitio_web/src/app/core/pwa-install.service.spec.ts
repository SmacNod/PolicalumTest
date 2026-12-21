import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PwaInstallService } from './pwa-install.service';

describe('PwaInstallService', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })));
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });
  it('exposes installation only when the browser provided a deferred prompt', () => {
    TestBed.configureTestingModule({});
    const service = TestBed.inject(PwaInstallService);
    const evento = new Event('beforeinstallprompt');
    Object.assign(evento, { prompt: () => Promise.resolve(), userChoice: Promise.resolve({ outcome: 'accepted' }) });

    window.dispatchEvent(evento);
    expect(service.disponible()).toBe(true);
  });

  it('hides the prompt after successful acceptance', async () => {
    TestBed.configureTestingModule({});
    const service = TestBed.inject(PwaInstallService);
    const evento = new Event('beforeinstallprompt');
    Object.assign(evento, { prompt: () => Promise.resolve(), userChoice: Promise.resolve({ outcome: 'accepted' }) });
    window.dispatchEvent(evento);

    await service.instalar();
    expect(service.disponible()).toBe(false);
  });

  it('offers manual instructions only for an iOS browser outside standalone mode', () => {
    const original = navigator.userAgent;
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 iPhone Version/17.0 Mobile/15E148 Safari/604.1' });
    TestBed.configureTestingModule({});
    const service = TestBed.inject(PwaInstallService);
    expect(service.manual()).toBe(true);
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: original });
  });
});
