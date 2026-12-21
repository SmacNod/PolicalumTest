import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClienteCuentaService } from '../core/cliente-cuenta.service';
import { PedidoWeb } from '../core/models';
import { PortalApi, mensajeError, pen } from '../core/portal.api';

@Component({
  selector: 'app-seguimiento',
  templateUrl: './seguimiento.component.html',
  imports: [RouterLink],
  styleUrl: './seguimiento.component.css',
})
export class SeguimientoComponent implements OnInit {
  private readonly api = inject(PortalApi);
  private readonly cuenta = inject(ClienteCuentaService);
  readonly pen = pen;
  readonly pedidos = signal<PedidoWeb[]>([]);
  readonly cotizaciones = signal<Array<{ id: string; estado: string; total: number; fechaVigencia?: string; createdAt: string }>>([]);
  readonly error = signal('');
  readonly cargando = signal(true);

  ngOnInit(): void {
    const token = this.cuenta.token();
    this.api.pedidosCliente(token).subscribe({
      next: (pedidos) => {
        this.pedidos.set(pedidos);
        this.cargando.set(false);
      },
      error: (error: unknown) => {
        this.error.set(mensajeError(error));
        this.cargando.set(false);
      },
    });
    this.api.cotizacionesCliente(token).subscribe({
      next: (cotizaciones) => this.cotizaciones.set(cotizaciones),
      error: () => undefined,
    });
  }

  aceptar(cotizacionId: string): void {
    this.api.aceptarCotizacion(cotizacionId, this.cuenta.token()).subscribe({
      next: () => {
        this.cotizaciones.update((lista) => lista.map((item) =>
          item.id === cotizacionId ? { ...item, estado: 'ACEPTADA' } : item));
      },
      error: (error: unknown) => this.error.set(mensajeError(error)),
    });
  }
}
