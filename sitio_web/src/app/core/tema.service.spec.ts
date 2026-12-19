import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CmsStore } from './cms.store';
import { TemaService } from './tema.service';

describe('TemaService', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })));
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    delete document.documentElement.dataset['tema'];
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('uses the visitor system preference before CMS arrives', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: CmsStore, useValue: { paquete: signal(null) } }],
    });

    const tema = TestBed.inject(TemaService);
    expect(tema.modo()).toBe('noche');
    expect(document.documentElement.dataset['tema']).toBe('noche');
  });

  it('uses CMS light default without overriding the visitor manual choice', () => {
    const paquete = signal<any>(null);
    TestBed.configureTestingModule({
      providers: [{ provide: CmsStore, useValue: { paquete } }],
    });
    const tema = TestBed.inject(TemaService);

    paquete.set({ themeMode: 'claro' });
    TestBed.tick();
    expect(tema.modo()).toBe('dia');

    tema.alternar();
    paquete.set({ themeMode: 'aether' });
    TestBed.tick();
    expect(tema.modo()).toBe('noche');
    expect(localStorage.getItem('policalum-tema')).toBe('noche');
  });
});
