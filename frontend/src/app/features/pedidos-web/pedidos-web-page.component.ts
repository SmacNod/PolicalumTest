import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Routes } from '@angular/router';
import { environment } from '../../../environments/environment';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { ToastService } from '../../shared/services/toast.service';
import { problemText } from '../../shared/utils/feedback';
import { RoleAccessService } from '../../shared/services/role-access.service';
import { RoleGuard } from '../../guards/role.guard';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { TokenService } from '../../services/token.service';
import { LookupService } from '../../shared/services/lookup.service';
import { RouterLink } from '@angular/router';

interface ReembolsoIzipay {
  id: string;
  pagoId: string;
  monto: number;
  motivo: string;
  estado: string;
  refundId: string | null;
}

interface PagoWeb {
  id: string;
  pedidoId: string;
  proveedor: string;
  estado: string;
}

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
  despacho: number;
  ventaId?: string;
  tipoComprobante?: 'FACTURA' | 'BOLETA';
}

@Component({
  standalone: true,
  imports: [PageHeaderComponent, CurrencyPipe, DatePipe, ConfirmDialogComponent, RouterLink],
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
              @if (tokens.isAdmin() && pedido.estadoPago === 'APROBADO' && pedido.estadoPedido !== 'CANCELADO' && !pedido.ventaId) {
                <button class="btn btn-primary" type="button" (click)="abrirFacturacion(pedido)">Facturar pedido</button>
              }
              @if (pedido.ventaId) {
                <a class="btn btn-line" routerLink="/modules/facturacion-electronica">{{ pedido.tipoComprobante }} · Facturación SUNAT</a>
              }
              @if (permisos.permite('ventas', 'editar') && pedido.estadoPedido === 'PENDIENTE_PAGO' && (pedido.estadoPago === 'PENDIENTE' || pedido.estadoPago === 'RECHAZADO')) {
                <button class="btn btn-line" type="button" (click)="pedidoACancelar.set(pedido)">Cancelar pedido</button>
              }
              @if (permisos.permite('ventas', 'editar') && pedido.estadoPedido === 'CONFIRMADO' && pedido.ventaId) {
                <button class="btn btn-primary" type="button" (click)="preparar(pedido)">Iniciar preparación</button>
              }
              @if (permisos.permite('ventas', 'editar') && pedido.estadoPedido === 'EN_PREPARACION') {
                <button class="btn btn-primary" type="button" (click)="estado(pedido, 'LISTO')">Marcar listo</button>
              }
              @if (permisos.permite('ventas', 'editar') && pedido.estadoPedido === 'LISTO') {
                <button class="btn btn-primary" type="button" (click)="estado(pedido, 'EN_ENTREGA')">Despachar</button>
              }
              @if (permisos.permite('ventas', 'editar') && pedido.estadoPedido === 'EN_ENTREGA') {
                <button class="btn btn-primary" type="button" (click)="estado(pedido, 'ENTREGADO')">Registrar entrega</button>
              }
            </div>
            @if (tokens.isAdmin() && permisos.permite('finanzas', 'editar') && (pedido.estadoPedido === 'CONFIRMADO' || pedido.estadoPago === 'REEMBOLSADO')) {
              <button type="button" class="btn btn-line" (click)="abrirReembolso(pedido)">Reembolso Izipay</button>
            }
            @if (pedidoAReembolsar()?.id === pedido.id) {
              <div class="estados">
                <p class="muted">Reembolso total antes de preparar el pedido. Requiere habilitación de producción de Izipay.</p>
                @for (reembolso of reembolsos(); track reembolso.id) {
                  <p>{{ reembolso.monto | currency:'PEN':'symbol':'1.2-2' }} · {{ reembolso.estado }} · {{ reembolso.motivo }}</p>
                  @if (reembolso.estado === 'REGISTRADO') {
                    <button type="button" class="btn btn-line" [disabled]="reembolsando()" (click)="consultarReembolso(reembolso)">Consultar resultado</button>
                  }
                  @if (reembolso.estado === 'INCIERTO') {
                    <p class="muted">Resultado incierto. Verifica la operación con Izipay antes de continuar.</p>
                  }
                }
                @if (pagoReembolso() && pedido.estadoPedido === 'CONFIRMADO' && !reembolsoActivo()) {
                  <label>Motivo<input type="text" maxlength="500" [value]="motivoReembolso()" (input)="motivoReembolso.set($any($event.target).value)"></label>
                  <button type="button" class="btn btn-primary" [disabled]="reembolsando() || !motivoReembolso().trim()" (click)="solicitarReembolso()">Solicitar devolución total</button>
                }
                <button type="button" class="btn btn-line" [disabled]="reembolsando()" (click)="pedidoAReembolsar.set(null)">Cerrar</button>
              </div>
            }
            @if (pedidoAFacturar()?.id === pedido.id) {
              <div class="estados">
                <label>Comprobante <select [value]="tipoFiscal()" (change)="tipoFiscal.set($any($event.target).value)"><option value="BOLETA">Boleta</option><option value="FACTURA">Factura</option></select></label>
                @if (pedido.despacho > 0) {
                  <label>Servicio de despacho <select [value]="servicioDespacho()" (change)="servicioDespacho.set($any($event.target).value)"><option value="">Seleccionar</option>@for (servicio of servicios(); track servicio.id) { <option [value]="servicio.id">{{ servicio.nombre }}</option> }</select></label>
                }
                <button type="button" class="btn btn-primary" [disabled]="facturando() || (pedido.despacho > 0 && !servicioDespacho())" (click)="facturar()">{{ facturando() ? 'Emitiendo…' : 'Registrar y emitir' }}</button>
                <button type="button" class="btn btn-line" [disabled]="facturando()" (click)="pedidoAFacturar.set(null)">Cerrar</button>
              </div>
            }
          </article>
        }
        @if (!pedidos().length) { <p class="muted">Todavía no hay pedidos web.</p> }
      </div>
    </section>
    <app-confirm-dialog [open]="!!pedidoACancelar()" title="Cancelar pedido" message="Se liberará la reserva de inventario de este pedido sin cobro confirmado." confirmLabel="Cancelar pedido" [loading]="cancelando()" (confirm)="cancelar()" (cancel)="pedidoACancelar.set(null)" />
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
  readonly permisos = inject(RoleAccessService);
  readonly tokens = inject(TokenService);
  private readonly lookup = inject(LookupService);
  readonly pedidos = signal<PedidoWeb[]>([]);
  readonly error = signal('');
  readonly pedidoACancelar = signal<PedidoWeb | null>(null);
  readonly cancelando = signal(false);
  readonly pedidoAFacturar = signal<PedidoWeb | null>(null);
  readonly tipoFiscal = signal<'BOLETA' | 'FACTURA'>('BOLETA');
  readonly servicioDespacho = signal('');
  readonly servicios = signal<Array<{ id?: string; nombre?: string }>>([]);
  readonly facturando = signal(false);
  readonly pedidoAReembolsar = signal<PedidoWeb | null>(null);
  readonly pagoReembolso = signal<PagoWeb | null>(null);
  readonly reembolsos = signal<ReembolsoIzipay[]>([]);
  readonly motivoReembolso = signal('');
  readonly reembolsando = signal(false);
  private operacionReembolso = '';

  reembolsoActivo(): boolean {
    return this.reembolsos().some(row => row.estado !== 'RECHAZADO');
  }

  abrirReembolso(pedido: PedidoWeb): void {
    this.pedidoAReembolsar.set(pedido);
    this.reembolsos.set([]);
    this.pagoReembolso.set(null);
    this.motivoReembolso.set('');
    this.operacionReembolso = crypto.randomUUID();
    this.http.get<PagoWeb[]>(environment.apiUrl + '/api/v1/pagos-web').subscribe({
      next: pagos => {
        if (this.pedidoAReembolsar()?.id !== pedido.id) return;
        const pago = pagos.find(p => p.pedidoId === pedido.id && p.proveedor === 'IZIPAY'
          && ['APROBADO', 'REEMBOLSADO'].includes(p.estado));
        if (pago) {
          this.pagoReembolso.set(pago);
          this.cargarReembolsos(pago.id);
        }
      },
      error: error => this.error.set(problemText(error)),
    });
  }

  solicitarReembolso(): void {
    const pago = this.pagoReembolso();
    if (!pago || this.reembolsando() || this.reembolsoActivo() || !this.motivoReembolso().trim()) return;
    this.reembolsando.set(true);
    this.http.post<ReembolsoIzipay>(environment.apiUrl + '/api/v1/pagos-web/' + pago.id + '/reembolsos',
      { operacionId: this.operacionReembolso, motivo: this.motivoReembolso().trim() }).subscribe({
      next: () => { this.reembolsando.set(false); this.cargarReembolsos(pago.id); this.cargar(); },
      error: error => { this.reembolsando.set(false); this.error.set(problemText(error)); this.cargarReembolsos(pago.id); },
    });
  }

  consultarReembolso(row: ReembolsoIzipay): void {
    if (this.reembolsando()) return;
    this.reembolsando.set(true);
    this.http.post<ReembolsoIzipay>(environment.apiUrl + '/api/v1/pagos-web/reembolsos/' + row.id + '/consultar', {}).subscribe({
      next: () => { this.reembolsando.set(false); this.cargarReembolsos(row.pagoId); this.cargar(); },
      error: error => { this.reembolsando.set(false); this.error.set(problemText(error)); },
    });
  }

  private cargarReembolsos(pagoId: string): void {
    this.http.get<ReembolsoIzipay[]>(environment.apiUrl + '/api/v1/pagos-web/' + pagoId + '/reembolsos').subscribe({
      next: rows => { if (this.pagoReembolso()?.id === pagoId) this.reembolsos.set(rows); },
      error: error => this.error.set(problemText(error)),
    });
  }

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

  cancelar(): void {
    const pedido = this.pedidoACancelar();
    if (!pedido || this.cancelando()) return;
    this.cancelando.set(true);
    this.http.patch<PedidoWeb>(`${environment.apiUrl}/api/v1/pedidos-web/${pedido.id}/estado`, { estado: 'CANCELADO' })
      .subscribe({
        next: (actual) => { this.cancelando.set(false); this.pedidoACancelar.set(null); this.reemplazar(actual); },
        error: (error) => { this.cancelando.set(false); this.pedidoACancelar.set(null); this.error.set(problemText(error)); },
      });
  }

  abrirFacturacion(pedido: PedidoWeb): void {
    this.pedidoAFacturar.set(pedido);
    this.tipoFiscal.set('BOLETA');
    this.servicioDespacho.set('');
    if (pedido.despacho > 0) this.lookup.loadServicios().subscribe({
      next: (servicios) => this.servicios.set(servicios.filter((servicio) => servicio.activo && servicio.id)),
      error: (error) => this.error.set(problemText(error)),
    });
  }

  facturar(): void {
    const pedido = this.pedidoAFacturar();
    if (!pedido || this.facturando()) return;
    this.facturando.set(true);
    this.http.post<{ estado: string }>(`${environment.apiUrl}/api/v1/pedidos-web/${pedido.id}/facturar`, {
      tipo: this.tipoFiscal(), servicioDespachoId: this.servicioDespacho() || undefined,
    }).subscribe({
      next: (resultado) => { this.facturando.set(false); this.pedidoAFacturar.set(null); this.toast.success(`Comprobante ${resultado.estado}`); this.cargar(); },
      error: (error) => { this.facturando.set(false); this.error.set(problemText(error)); this.cargar(); },
    });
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
