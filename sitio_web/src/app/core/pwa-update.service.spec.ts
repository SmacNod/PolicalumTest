import { TestBed } from '@angular/core/testing';
import { SwUpdate, VersionEvent } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { PwaUpdateService } from './pwa-update.service';

describe('PwaUpdateService', () => {
  it('offers a ready update without interrupting the current page', () => {
    const versionUpdates = new Subject<VersionEvent>();
    const sw = {
      isEnabled: true,
      versionUpdates,
      checkForUpdate: vi.fn(() => Promise.resolve(false)),
      activateUpdate: vi.fn(() => Promise.resolve(true)),
    };
    TestBed.configureTestingModule({
      providers: [{ provide: SwUpdate, useValue: sw }],
    });
    const service = TestBed.inject(PwaUpdateService);

    versionUpdates.next({ type: 'VERSION_READY', currentVersion: { hash: 'a' }, latestVersion: { hash: 'b' } } as VersionEvent);
    expect(service.disponible()).toBe(true);
    expect(sw.activateUpdate).not.toHaveBeenCalled();
  });
});
