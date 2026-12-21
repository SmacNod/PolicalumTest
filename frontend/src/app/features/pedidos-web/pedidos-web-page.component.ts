import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Routes } from '@angular/router';
import { environment } from '../../../environments/environment';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { ToastService } from '../../shared/services/toast.service';
import { problemText } from '../../shared/utils/feedback';
import { RoleGuard } from '../../guards/role.guard';

interface PedidoWeb {
  id: string;
  numero: string;
  clienteNombre: string;
  estadoPedido: string;
  estadoPago: string;
  estadoInventario: string;
  estadoDespacho: string;
  estadoComprobante: string;
  total: number;
  modalidadEntrega: string;
  reservaExpira?: string;
  createdAt: string;
}

@Component({
  standalone: true,
  imports: [PageHeaderComponent, CurrencyPipe, DatePipe],
  template: `
    <section class="stack">
      <app-page-header title="Pedidos web" subtitle="Pago, inventario, preparación, despacho y comprobante separados." />
      <div class="kpis">
        <article><span>Pedidos</span><strong>{{ pedidos().length }}</strong></article>
        <article><span>Pagados</span><strong>{{ contar('estadoPago', 'APROBADO') }}</strong></article>
        <article><span>Por preparar</span><strong>{{ contar('estadoPedido', 'CONFIRMADO') }}</strong></article>
        <article><span>En tránsito</span><strong>{{ contar('estadoDespacho', 'EN_TRANSITO') }}</strong></article>
      </div>
      @if (error()) { <p class="alert error" role="alert">{{ error() }}</p> }
      <div class="panel">
        @for (pedido of pedidos(); track pedido.id) {
          <article class="pedido">
            <header><div><strong>{{ pedido.numero }}</strong><span>{{ pedido.clienteNombre }}</span></div><b>{{ pedido.total | currency:'PEN':'symbol':'1.2-2' }}</b></header>
            <div class="estados">
              <span>Pedido: {{ pedido.estadoPedido }}</span><span>Pago: {{ pedido.estadoPago }}</span>
              <span>Inventario: {{ pedido.estadoInventario }}</span><span>Despacho: {{ pedido.estadoDespacho }}</span>
              <span>Comprobante: {{ pedido.estadoComprobante }}</span>
            </div>
            <p class="muted">{{ pedido.modalidadEntrega }} · {{ pedido.createdAt | date:'short' }}</p>
            @if (pedido.reservaExpira && pedido.estadoPago !== 'APROBADO') {
              <p class="muted">Reserva: {{ pedido.reservaExpira | date:'short' }}</p>
            }
            <div class="actions">
              @if (pedido.estadoPedido === 'CONFIRMADO') {
                <button class="btn btn-primary" type="button" (click)="preparar(pedido)">Iniciar preparación</button>
              }
              @if (pedido.estadoPedido === 'EN_PREPARACION') {
                <button class="btn btn-primary" type="button" (click)="estado(pedido, 'LISTO')">Marcar listo</button>
              }
              @if (pedido.estadoPedido === 'LISTO') {
                <button class="btn btn-primary" type="button" (click)="estado(pedido, 'EN_ENTREGA')">Despachar</button>
              }
              @if (pedido.estadoPedido === 'EN_ENTREGA') {
                <button class="btn btn-primary" type="button" (click)="estado(pedido, 'ENTREGADO')">Registrar entrega</button>
              }
            </div>
          </article>
        }
        @if (!pedidos().length) { <p class="muted">Todavía no hay pedidos web.</p> }
      </div>
    </section>
  `,
  styles: `
    .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.kpis article,.panel,.pedido{border:1px solid var(--color-border);border-radius:16px;background:var(--color-surface)}
    .kpis article{display:grid;gap:6px;padding:16px}.kpis strong{font-size:1.8rem}.kpis span,.muted{color:var(--color-text-muted)}
    .panel{display:grid;gap:10px;padding:12px}.pedido{padding:14px}.pedido header{display:flex;justify-content:space-between;gap:14px}.pedido header div{display:grid}.estados{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.estados span{padding:5px 8px;border-radius:999px;background:var(--color-bg-subtle);font-size:.78rem}.actions{display:flex;gap:8px}
    @media(max-width:720px){.kpis{grid-template-columns:1fr 1fr}}
  `,
})
export class PedidosWebPageComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  readonly pedidos = signal<PedidoWeb[]>([]);
  readonly error = signal('');

  ngOnInit(): void {
    this.cargar();
  }

  contar(campo: keyof PedidoWeb, valor: string): number {
    return this.pedidos().filter((pedido) => pedido[campo] === valor).length;
  }

  preparar(pedido: PedidoWeb): void {
    this.http.post<PedidoWeb>(`${environment.apiUrl}/api/v1/pedidos-web/${pedido.id}/preparar`, {})
      .subscribe({ next: (actual) => this.reemplazar(actual), error: (error) => this.error.set(problemText(error)) });
  }

  estado(pedido: PedidoWeb, estado: string): void {
    this.http.patch<PedidoWeb>(`${environment.apiUrl}/api/v1/pedidos-web/${pedido.id}/estado`, { estado })
      .subscribe({ next: (actual) => this.reemplazar(actual), error: (error) => this.error.set(problemText(error)) });
  }

  private cargar(): void {
    this.http.get<PedidoWeb[]>(`${environment.apiUrl}/api/v1/pedidos-web`).subscribe({
      next: (pedidos) => this.pedidos.set(pedidos),
      error: (error) => this.error.set(problemText(error)),
    });
  }

  private reemplazar(actual: PedidoWeb): void {
    this.pedidos.update((lista) => lista.map((pedido) => pedido.id === actual.id ? actual : pedido));
    this.error.set('');
    this.toast.success('Operación actualizada y auditada.');
  }
}

export const PEDIDOS_WEB_ROUTES: Routes = [
  {
    path: '',
    component: PedidosWebPageComponent,
    canActivate: [RoleGuard],
    data: { expectedRoles: ['ROLE_ADMIN', 'ROLE_MULTIFUNCIONAL'] },
  },
];
