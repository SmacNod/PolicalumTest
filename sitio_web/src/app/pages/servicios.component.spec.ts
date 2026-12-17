import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CmsStore } from '../core/cms.store';
import { PortalApi } from '../core/portal.api';
import { ServiciosComponent } from './servicios.component';

describe('ServiciosComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('reloads ERP services when public data changes', () => {
    const cambiosPublicos = signal(0);
    const api = { servicios: vi.fn(() => of([])) };
    TestBed.configureTestingModule({
      providers: [
        { provide: PortalApi, useValue: api },
        { provide: CmsStore, useValue: { cambiosPublicos } },
      ],
    });
    const component = TestBed.runInInjectionContext(() => new ServiciosComponent());
    component.ngOnInit();

    cambiosPublicos.set(1);
    TestBed.flushEffects();

    expect(api.servicios).toHaveBeenCalledTimes(2);
  });
});
