import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AvisoCompraService } from '../core/aviso-compra.service';
import { CarritoService } from '../core/carrito.service';
import { CarritoComponent } from './carrito.component';

describe('CarritoComponent', () => {
  it('prevents ordering a product that the ERP has marked unavailable', () => {
    TestBed.configureTestingModule({
      imports: [CarritoComponent],
      providers: [
        provideRouter([]),
        { provide: CarritoService, useValue: {
          lineas: of([{ productoId: 'p-1', nombre: 'Producto', precio: 12, cantidad: 1, unidad: 'unidad', disponible: false }]),
          total: of(12),
          quitar: vi.fn(),
          cambiarCantidad: vi.fn(),
        } },
        { provide: AvisoCompraService, useValue: { enviando: () => false, aviso: () => '', comprar: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(CarritoComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('ya no está disponible');
    expect(fixture.nativeElement.querySelector('.btn-wa')).toHaveProperty('disabled', true);
    expect(fixture.nativeElement.querySelector('a[href="/cotizar"]')).toBeNull();
  });

  it('names the destructive action and requires explicit confirmation', () => {
    const quitar = vi.fn();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [CarritoComponent],
      providers: [
        provideRouter([]),
        { provide: CarritoService, useValue: {
          lineas: of([{ productoId: 'p-1', nombre: 'Plancha 6 mm', precio: 12, cantidad: 1, unidad: 'unidad', disponible: true }]),
          total: of(12), quitar, cambiarCantidad: vi.fn(),
        } },
        { provide: AvisoCompraService, useValue: { enviando: () => false, aviso: () => '', comprar: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(CarritoComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    (root.querySelector('.btn-delete') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(root.querySelector('.remove-confirm')?.textContent).toContain('¿Quitar Plancha 6 mm');
    expect(quitar).not.toHaveBeenCalled();
    (root.querySelector('.btn-danger') as HTMLButtonElement).click();
    expect(quitar).toHaveBeenCalledWith(0);
  });
});
