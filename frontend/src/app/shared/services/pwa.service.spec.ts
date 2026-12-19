import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PwaService } from './pwa.service';

describe('PwaService', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('only offers direct installation after a compatible browser event', () => {
    const service = TestBed.inject(PwaService);
    const prompt = vi.fn().mockResolvedValue(undefined);
    const event = new Event('beforeinstallprompt', { cancelable: true });
    Object.assign(event, {
      prompt,
      userChoice: Promise.resolve({ outcome: 'accepted', platform: 'web' }),
    });

    expect(service.canInstall()).toBe(false);
    window.dispatchEvent(event);
    expect(service.canInstall()).toBe(true);
    expect(event.defaultPrevented).toBe(true);
  });

  it('clears the install prompt after the application is installed', () => {
    const service = TestBed.inject(PwaService);
    const event = new Event('beforeinstallprompt', { cancelable: true });
    Object.assign(event, {
      prompt: vi.fn().mockResolvedValue(undefined),
      userChoice: Promise.resolve({ outcome: 'dismissed', platform: 'web' }),
    });
    window.dispatchEvent(event);

    window.dispatchEvent(new Event('appinstalled'));

    expect(service.canInstall()).toBe(false);
    expect(service.installed()).toBe(true);
  });

  it('activates an update only after the user requests it', () => {
    const service = TestBed.inject(PwaService);
    const postMessage = vi.fn();
    (service as unknown as { registration: { waiting: { postMessage: typeof postMessage } } }).registration = {
      waiting: { postMessage },
    };

    expect(postMessage).not.toHaveBeenCalled();
    service.activateUpdate();

    expect(postMessage).toHaveBeenCalledOnce();
    expect(postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
  });
});
