import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, describe, expect, it } from 'vitest';
import { EmpresaStore } from '../core/empresa.store';
import { PortalApi } from '../core/portal.api';
import { ContactoInmersivoComponent } from './contacto-inmersivo.component';

describe('ContactoInmersivoComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('alternates map and data positions while keeping both interactive', () => {
    TestBed.configureTestingModule({
      imports: [ContactoInmersivoComponent],
      providers: [
        provideRouter([]),
        { provide: EmpresaStore, useValue: { empresa: signal({ nombreComercial: 'POLICALUM' }) } },
        { provide: PortalApi, useValue: {
          sedes: () => of([
            { id: '1', nombre: 'Sede principal', ciudad: 'Trujillo', direccion: 'Santa Cruz 217', telefono: '932884516' },
            { id: '2', nombre: 'Las Quintanas', ciudad: 'Trujillo', direccion: 'Elvira García y García 711', telefono: '932884516' },
          ]),
        } },
      ],
    });
    const fixture = TestBed.createComponent(ContactoInmersivoComponent);
    fixture.detectChanges();
    const items = fixture.nativeElement.querySelectorAll('.branch-feature');
    expect(items).toHaveLength(2);
    expect(items[0].classList.contains('reverse')).toBe(false);
    expect(items[1].classList.contains('reverse')).toBe(true);
    expect(items[0].querySelector('iframe')?.getAttribute('title')).toContain('Sede principal');
    expect(items[1].querySelector('a[href*=\"google.com/maps\"]')).toBeTruthy();
  });
});
