import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, describe, expect, it } from 'vitest';
import { CarritoService } from '../core/carrito.service';
import { PortalApi } from '../core/portal.api';
import { TemporadasStore } from '../core/temporadas.store';
import { CalculadoraComponent } from './calculadora.component';

describe('CalculadoraComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('actualiza visualmente las medidas antes de calcular y muestra solo resultados backend', async () => {
    const carrito = { agregar: () => undefined };
    TestBed.configureTestingModule({
      imports: [CalculadoraComponent],
      providers: [
        provideRouter([]),
        { provide: CarritoService, useValue: carrito },
        { provide: TemporadasStore, useValue: { celebrar: vi.fn() } },
        { provide: PortalApi, useValue: {
          productos: () => of({ content: [{
            id: 'p1', nombre: 'Policarbonato alveolar 6 mm', unidad: 'PLANCHA',
            disponible: true, precioPublico: 195, fracciones: [], esFraccionable: true,
            destacado: false,
          }] }),
          calcularCobertura: () => of({
            productoId: 'p1', productoNombre: 'Policarbonato alveolar 6 mm',
            planchas: 2, filas: 1, columnas: 2, orientacion: 'HORIZONTAL',
            areaSolicitadaMetros: 48, areaCubiertaMetros: 51.6,
            mermaEstimadaPorcentaje: 8, subtotalReferencial: 390, estimacion: true,
          }),
        } },
      ],
    });
    const fixture = TestBed.createComponent(CalculadoraComponent);
    fixture.detectChanges();
    fixture.componentInstance.form.patchValue({ largo: 4, ancho: 6 });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.sheet-measure').textContent).toContain('6.00 × 4.00 m');
    expect(fixture.nativeElement.querySelector('.calculator-result-grid')).toBeNull();
    fixture.componentInstance.calcular();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.calculator-result-grid').textContent).toContain('2');
  });
});
