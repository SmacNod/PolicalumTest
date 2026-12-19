import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../environments/environment';
import { CmsStore, PaletaPublica } from './cms.store';

describe('ERP palette', () => {
  let http: HttpTestingController;
  let eventSource: FakeEventSource | undefined;
  const palette: PaletaPublica = { acento: '#D85818', fondo: '#FFFFFF', tarjeta: '#FFFFFF', texto: '#222222', textoSuave: '#444444', oferta: '#B00020', franja: '#111111' };
  const response = (colores?: unknown) => ({ colores, primaryColor: '#218048', secondaryColor: '#FDFDFD', baseFontSize: 16 });
  const flush = (body: object) => http.expectOne((r) => r.url.endsWith('/public/cms')).flush(body);
  const css = () => document.getElementById('cms-colores')?.textContent || '';

  beforeEach(() => {
    vi.stubGlobal('EventSource', undefined);
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    environment.apiMode = 'mock';
    http.verify();
    TestBed.resetTestingModule();
    vi.useRealTimers();
    document.getElementById('cms-colores')?.remove();
    document.documentElement.style.removeProperty('--cms-base');
    vi.unstubAllGlobals();
  });

  it('refreshes ERP-backed public data every 30 seconds while the page is visible', () => {
    vi.useFakeTimers();
    const store = TestBed.inject(CmsStore);
    flush(response());

    vi.advanceTimersByTime(29_999);
    expect(store.cambiosPublicos()).toBe(0);

    vi.advanceTimersByTime(1);
    expect(store.cambiosPublicos()).toBe(1);
    flush({ ...response(), banner: 'ERP actualizado' });
    expect(store.paquete()?.banner).toBe('ERP actualizado');
  });

  it('refreshes ERP-backed public data when a hidden page becomes visible', () => {
    let visibility: DocumentVisibilityState = 'hidden';
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
    const store = TestBed.inject(CmsStore);
    flush(response());

    document.dispatchEvent(new Event('visibilitychange'));
    expect(store.cambiosPublicos()).toBe(0);

    visibility = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    expect(store.cambiosPublicos()).toBe(1);
    flush({ ...response(), banner: 'Actualizado al volver' });
    expect(store.paquete()?.banner).toBe('Actualizado al volver');
  });

  it('keeps a hidden CMS invalidation pending until the page becomes visible', () => {
    environment.apiMode = 'real';
    vi.unstubAllGlobals();
    eventSource = new FakeEventSource();
    vi.stubGlobal('EventSource', vi.fn(function () {
      return eventSource as FakeEventSource;
    }));
    let visibility: DocumentVisibilityState = 'hidden';
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
    const store = TestBed.inject(CmsStore);
    flush(response());

    eventSource.emit('cms', { tipo: 'ajustes' });
    expect(store.cambiosPublicos()).toBe(0);

    visibility = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    expect(store.cambiosPublicos()).toBe(1);
    expect(store.invalidacion()?.tipo).toBe('ajustes');
    flush({ ...response(), revision: 'revision-publicada', banner: 'Aplicado al recuperar foco' });
    expect(store.paquete()?.banner).toBe('Aplicado al recuperar foco');
    expect(store.revisionPublica()).toBe('revision-publicada');
  });

  it('revalidates public data when connectivity returns', () => {
    const store = TestBed.inject(CmsStore);
    flush(response());

    window.dispatchEvent(new Event('online'));
    expect(store.cambiosPublicos()).toBe(1);
    flush({ ...response(), banner: 'ERP reconectado' });
    expect(store.paquete()?.banner).toBe('ERP reconectado');
  });

  it('exposes the affected public resource from an SSE invalidation', () => {
    environment.apiMode = 'real';
    vi.unstubAllGlobals();
    eventSource = new FakeEventSource();
    vi.stubGlobal('EventSource', vi.fn(function () {
      return eventSource as FakeEventSource;
    }));
    const store = TestBed.inject(CmsStore);
    flush(response());

    eventSource.emit('cms', { tipo: 'catalogo', revision: 'catalogo-v2' });

    expect(store.invalidacion()).toEqual({ tipo: 'catalogo', secuencia: 1 });
    flush({ ...response(), revision: 'catalogo-v2' });
  });

  it('prefers per-mode ERP colors and derives safe cinematic tokens', () => {
    TestBed.inject(CmsStore);
    flush(response({ dia: palette, noche: { ...palette, acento: '#70C030', fondo: '#111111', tarjeta: '#111111', texto: '#EEEEEE' } }));
    expect(css()).toContain('--accent:#D85818');
    expect(css()).toContain('--brand:#D85818');
    expect(css()).toContain('--accent:#70C030');
    expect(css()).not.toContain('--accent:#218048');
    expect(css()).toContain('--cinema-ink:#222222');
    expect(css()).toContain('--cinema-focus:');
    expect(css()).toContain('--accent-ink:#000000');
  });

  it('uses legacy ERP fields when palette is absent and leaves defaults when all are absent', () => {
    const store = TestBed.inject(CmsStore);
    flush(response());
    expect(css()).toContain('--accent:#218048');
    expect(css()).not.toContain('--paper:#FDFDFD');
    expect(css()).toContain('[data-tema="noche"]');
    expect(css()).not.toContain('[data-tema="noche"] { --paper:#FDFDFD');
    store.cargar();
    flush({ baseFontSize: 16 });
    expect(css()).not.toContain('--accent:');
  });

  it('replaces tokens asynchronously without duplicate style nodes and rejects CSS injection', () => {
    const store = TestBed.inject(CmsStore);
    flush(response({ dia: palette, noche: palette }));
    store.cargar();
    flush(response({ dia: { ...palette, acento: '#008040', textoSuave: '#fff;}body{display:none}' }, noche: palette }));
    expect(css()).toContain('--accent:#008040');
    expect(css()).not.toContain('display:none');
    expect(document.querySelectorAll('#cms-colores')).toHaveLength(1);
    expect(store.revision()).toBe(2);
    expect(store.paquete()?.colores?.dia.acento).toBe('#008040');
  });
});

class FakeEventSource {
  readonly listeners = new Map<string, Array<(evento: MessageEvent) => void>>();
  onerror: (() => void) | null = null;
  addEventListener(nombre: string, callback: (evento: MessageEvent) => void): void {
    this.listeners.set(nombre, [...(this.listeners.get(nombre) ?? []), callback]);
  }
  emit(nombre: string, detalle: unknown): void {
    const evento = new MessageEvent(nombre, { data: JSON.stringify(detalle) });
    this.listeners.get(nombre)?.forEach((callback) => callback(evento));
  }
  close(): void {}
}
