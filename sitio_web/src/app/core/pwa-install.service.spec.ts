import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { PwaInstallService } from './pwa-install.service';

describe('PwaInstallService', () => {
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
});
