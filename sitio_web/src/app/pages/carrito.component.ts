import { AsyncPipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvisoCompraService } from '../core/aviso-compra.service';
import { CarritoService } from '../core/carrito.service';
import { media, pen } from '../core/portal.api';
import { LineaCarrito } from '../core/models';

@Component({
  selector: 'app-carrito',
  imports: [AsyncPipe, DecimalPipe, RouterLink],
  templateUrl: './carrito.component.html',
})
export class CarritoComponent {
  readonly carrito = inject(CarritoService);
  readonly compra = inject(AvisoCompraService);
  readonly pen = pen;
  readonly media = media;
  readonly porEliminar = signal<number | null>(null);

  hayNoDisponibles(lineas: LineaCarrito[]): boolean {
    return lineas.some((linea) => linea.disponible === false);
  }

  pedirEliminar(indice: number): void {
    this.porEliminar.set(indice);
  }

  cancelarEliminar(): void {
    this.porEliminar.set(null);
  }

  confirmarEliminar(indice: number): void {
    this.carrito.quitar(indice);
    this.porEliminar.set(null);
  }
}
