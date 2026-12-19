import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { CmsStore } from './cms.store';
import { EmpresaStore } from './empresa.store';
import { PortalApi } from './portal.api';
import { of } from 'rxjs';

describe('EmpresaStore', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.querySelectorAll('link[rel="apple-touch-icon"]').forEach((icono) => icono.remove());
  });

  it('preserves the static Apple touch icon when the CMS updates the browser favicon', () => {
    const appleIcon = document.createElement('link');
    appleIcon.rel = 'apple-touch-icon';
    appleIcon.href = 'icons/apple-touch-icon.png';
    document.head.appendChild(appleIcon);

    TestBed.configureTestingModule({
      providers: [
        { provide: PortalApi, useValue: { empresa: () => of({ nombreComercial: 'POLICALUM' }) } },
        { provide: CmsStore, useValue: { revision: signal(0), revisionPublica: signal('') } },
      ],
    });

    TestBed.inject(EmpresaStore);
    TestBed.flushEffects();

    expect(document.head.querySelector('link[rel="apple-touch-icon"]')?.getAttribute('href'))
      .toBe('icons/apple-touch-icon.png');
  });
});
