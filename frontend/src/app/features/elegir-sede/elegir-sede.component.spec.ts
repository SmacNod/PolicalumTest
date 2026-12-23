import { describe, expect, it, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import type { Router } from '@angular/router';
import type * as Api from '../../core/api/openapi.types';
import { TokenService } from '../../services/token.service';
import { MarcaService } from '../../shared/services/marca.service';
import { SedeFiltroService } from '../../shared/services/sede-filtro.service';
import { SedeUbicacionApi } from '../sedes/data-access/sede-ubicacion.api';
import { SedesApiService } from '../sedes/data-access/sedes.api';
import type { ChangeDetectorRef } from '@angular/core';
import { ElegirSedeComponent } from './elegir-sede.component';

describe('ElegirSedeComponent', () => {
  it.each([true, false])('navigates to Caja after choosing a sede (admin: %s)', (isAdmin) => {
    const navigateByUrl = vi.fn().mockResolvedValue(true);
    const elegir = vi.fn();
    const component = new ElegirSedeComponent(
      {} as SedesApiService,
      {} as SedeUbicacionApi,
      { navigateByUrl } as unknown as Router,
      { isAdmin: () => isAdmin, getUser: () => ({ sedeId: 'sede-1' }) } as unknown as TokenService,
      { markForCheck: vi.fn() } as unknown as ChangeDetectorRef,
      {} as MarcaService,
      { elegir } as unknown as SedeFiltroService,
    );

    component.elegir({ id: 'sede-1', nombre: 'Sede Centro' } as Api.SedeResponseDTO);

    expect(elegir).toHaveBeenCalledWith('sede-1', 'Sede Centro');
    expect(navigateByUrl).toHaveBeenCalledWith('/modules/turnos-caja');
  });

  it('falls back to the bundled brand image when the configured logo fails', async () => {
    let logoSrc = 'https://api.example.test/logo';
    const marca = {
      cargar: vi.fn(),
      logoSrc: () => logoSrc,
      nombre: () => 'POLICALUM S.A.C.',
      usarRespaldo: () => { logoSrc = '/POLICALUM.png'; },
    };

    await TestBed.configureTestingModule({
      imports: [ElegirSedeComponent],
      providers: [
        provideRouter([]),
        { provide: SedesApiService, useValue: { GetApiV1Sedes: () => of({ content: [] }) } },
        { provide: SedeUbicacionApi, useValue: { mapa: () => of([]), foto: () => of(new Blob()) } },
        { provide: TokenService, useValue: { isAdmin: () => false, getUser: () => null, logout: vi.fn() } },
        { provide: MarcaService, useValue: marca },
        { provide: SedeFiltroService, useValue: {} },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ElegirSedeComponent);
    fixture.detectChanges();
    const logo = fixture.nativeElement.querySelector('.marca-linea .logo') as HTMLImageElement;

    logo.dispatchEvent(new Event('error'));
    fixture.detectChanges();

    expect(logo.getAttribute('src')).toBe('/POLICALUM.png');
    expect(logo.getAttribute('alt')).toBe('');
    fixture.destroy();
  });

  it('loads a stored local photo from the location map when the site list omits its image path', () => {
    const sede = { id: 'sede-1', nombre: 'Sede Principal' } as Api.SedeResponseDTO;
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:sede-principal'),
      revokeObjectURL: vi.fn(),
    });
    const component = new ElegirSedeComponent(
      {
        GetApiV1Sedes: () => of({ content: [sede], totalElements: 1, totalPages: 1, number: 0, size: 200 }),
      } as unknown as SedesApiService,
      {
        mapa: () => of([{ id: 'sede-1', nombre: 'Sede Principal', imagen: 'fotos/sede-principal.jpg' }]),
        foto: () => of(new Blob(['foto local'], { type: 'image/jpeg' })),
      } as unknown as SedeUbicacionApi,
      {} as Router,
      { isAdmin: () => true, getUser: () => ({ nombre: 'Administradora' }), logout: vi.fn() } as unknown as TokenService,
      { markForCheck: vi.fn() } as unknown as ChangeDetectorRef,
      { cargar: vi.fn(), logoSrc: () => '/POLICALUM.png', nombre: () => 'POLICALUM', usarRespaldo: vi.fn() } as unknown as MarcaService,
      {} as SedeFiltroService,
    );

    try {
      component.ngOnInit();
      expect(component.foto(sede)).toBe('blob:sede-principal');
    } finally {
      component.ngOnDestroy();
      vi.unstubAllGlobals();
    }
  });

  it.each([true, false])('navigates to Caja when using consolidated view (admin: %s)', (isAdmin) => {
    const navigateByUrl = vi.fn().mockResolvedValue(true);
    const elegir = vi.fn();
    const component = new ElegirSedeComponent(
      {} as SedesApiService,
      {} as SedeUbicacionApi,
      { navigateByUrl } as unknown as Router,
      { isAdmin: () => isAdmin, getUser: () => ({ sedeId: 'sede-1' }) } as unknown as TokenService,
      { markForCheck: vi.fn() } as unknown as ChangeDetectorRef,
      {} as MarcaService,
      { elegir } as unknown as SedeFiltroService,
    );

    component.todas();

    if (isAdmin) {
      expect(elegir).toHaveBeenCalledWith('', 'Sedes');
      expect(navigateByUrl).toHaveBeenCalledWith('/modules/turnos-caja');
    } else {
      expect(elegir).not.toHaveBeenCalled();
      expect(navigateByUrl).not.toHaveBeenCalled();
    }
  });
});
