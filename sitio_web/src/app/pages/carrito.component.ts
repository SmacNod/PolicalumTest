import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvisoCompraService } from '../core/aviso-compra.service';
import { CarritoService } from '../core/carrito.service';
import { media, pen } from '../core/portal.api';
import { LineaCarrito } from '../core/models';

@Component({
  selector: 'app-carrito',
  imports: [AsyncPipe, RouterLink],
  templateUrl: './carrito.component.html',
})
export class CarritoComponent {
  readonly carrito = inject(CarritoService);
  readonly compra = inject(AvisoCompraService);
  readonly pen = pen;
  readonly media = media;

  hayNoDisponibles(lineas: LineaCarrito[]): boolean {
    return lineas.some((linea) => linea.disponible === false);
  }
}
