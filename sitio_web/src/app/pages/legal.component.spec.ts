import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { afterEach, describe, expect, it } from 'vitest';
import { CmsStore } from '../core/cms.store';
import { EmpresaStore } from '../core/empresa.store';
import { PrivacidadComponent } from './legal.component';

describe('Legal public documents', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('uses published CMS privacy text instead of the provisional fallback', () => {
    TestBed.configureTestingModule({
      imports: [PrivacidadComponent],
      providers: [
        provideRouter([]),
        { provide: CmsStore, useValue: { paquete: signal({ textoPrivacidad: '## Datos publicados\nTexto real del ERP' }) } },
        { provide: EmpresaStore, useValue: { empresa: signal({ nombreComercial: 'POLICALUM' }) } },
      ],
    });
    const fixture = TestBed.createComponent(PrivacidadComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('Datos publicados');
    expect(root.textContent).toContain('Texto real del ERP');
    expect(root.querySelectorAll('.legal-index button').length).toBe(1);
    expect(root.textContent).not.toContain('Borrador provisional');
  });
});
