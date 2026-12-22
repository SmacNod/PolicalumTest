import { CommonModule } from '@angular/common';
import { Component, OnDestroy, effect, untracked, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OperatorFunction, Subject, forkJoin, of, takeUntil } from 'rxjs';
import { catchError } from 'rxjs/operators';
import * as Api from '../../../core/api/openapi.types';
import { PenPipe } from '../../../shared/pipes/format.pipes';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { SedeFiltroService } from '../../../shared/services/sede-filtro.service';
import { CajaSessionService } from '../../../shared/services/caja-session.service';
import { DashboardPeriodo, obtenerRangoDashboard } from './dashboard-date-range';
import { ClientesApiService } from '../../clientes/data-access/clientes.api';
import { CotizacionesApiService } from '../../cotizaciones/data-access/cotizaciones.api';
import { PreformasApiService } from '../../preformas/data-access/preformas.api';
import { ReportesApiService } from '../../reportes/data-access/reportes.api';
import { StockApiService } from '../../stock/data-access/stock.api';
import { TemporadaErpService } from '../../../shared/services/temporada-erp.service';
import { AccionDeTrabajo, ColaTrabajoComponent } from './cola-trabajo.component';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-dashboard-admin-page',
  standalone: true,
  imports: [CommonModule, RouterLink, PenPipe, IconComponent, ColaTrabajoComponent],
  templateUrl: './dashboard-admin-page.component.html',
  styleUrls: ['./dashboard-admin-page.component.css'],
})
export class DashboardAdminPageComponent implements OnDestroy {
  readonly temporadas = inject(TemporadaErpService);
  tipoGrafico: 'linea' | 'barras' = 'linea';
  readonly periodos: Array<{ valor: DashboardPeriodo; etiqueta: string }> = [
    { valor: '7D', etiqueta: '7 días' },
    { valor: '30D', etiqueta: '30 días' },
    { valor: '90D', etiqueta: '90 días' },
    { valor: '7M', etiqueta: '7 meses' },
  ];
  periodo: DashboardPeriodo = '30D';
  cargando = true;
  error: string | null = null;
  resumen: Api.VentasResumenDTO | null = null;
  stock: Api.StockDashboardDTO | null = null;
  ingresos: number[] = [];
  gastos: number[] = [];
  etiquetas: string[] = [];
  sedeId = '';
  clientes = 0;
  estrella: Api.RentabilidadItemDTO[] = [];
  pendientes = 0;
  borradoresPos = 0;
  puntoSeleccionado = 0;
  private readonly destroy$ = new Subject<void>();
  private carga = 0;

  constructor(
    private readonly reportes: ReportesApiService,
    private readonly stockApi: StockApiService,
    private readonly clientesApi: ClientesApiService,
    private readonly cotizacionesApi: CotizacionesApiService,
    private readonly preformasApi: PreformasApiService,
    readonly cajaSession: CajaSessionService,
    private readonly sedeFiltro: SedeFiltroService,
  ) {
    effect(() => {
      const sedeId = this.sedeFiltro.sedeId();
      untracked(() => this.cargar(sedeId));
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get sedeNombre(): string {
    const nombre = this.sedeFiltro.nombre();
    return nombre === 'Sedes' || !nombre ? 'Todas las sedes' : nombre;
  }

  get maximoProducto(): number {
    return Math.max(0, ...this.estrella.map((item) => Number(item.ingresoNetoReal ?? item.ingresoNeto ?? 0)));
  }

  get maximoEje(): number {
    return Math.max(0, ...this.ingresos);
  }

  get turnoActivo(): boolean {
    const turno = this.cajaSession.turno();
    return !!turno?.id && turno.estado !== 'CERRADO';
  }

  get colaTrabajo(): AccionDeTrabajo[] {
    return [
      { ruta: '/modules/preformas', icono: 'file', etiqueta: 'Ver borradores',
        cantidad: this.borradoresPos, detalle: `${this.borradoresPos} ${this.borradoresPos === 1 ? 'borrador POS' : 'borradores POS'}` },
      { ruta: '/modules/cotizaciones', icono: 'clipboard', etiqueta: 'Revisar cotizaciones',
        cantidad: this.pendientes, detalle: `${this.pendientes} ${this.pendientes === 1 ? 'cotización abierta' : 'cotizaciones abiertas'}` },
      { ruta: '/modules/turnos-caja', icono: 'cash', etiqueta: 'Ir a Caja', activo: this.turnoActivo,
        detalle: this.turnoActivo ? 'Turno activo' : 'Consultar estado de caja' },
    ];
  }

  get posicionSeleccionada(): number {
    if (this.tipoGrafico === 'barras') {
      const barra = this.barrasGrafico()[this.puntoSeleccionado];
      return barra ? barra.x + barra.ancho / 2 : 0;
    }
    return this.puntos(this.ingresos)[this.puntoSeleccionado]?.[0] ?? 0;
  }

  get porcentajeNeto(): number {
    const total = Number(this.resumen?.total ?? 0);
    if (!total) return 0;
    return Math.max(0, Math.min(100, (Number(this.resumen?.neto ?? 0) / total) * 100));
  }

  get etiquetasVisibles(): string[] {
    if (this.etiquetas.length <= 5) return this.etiquetas;
    const ultimo = this.etiquetas.length - 1;
    const indices = new Set([0, 1, 2, 3, 4].map((paso) => Math.round((ultimo * paso) / 4)));
    return [...indices].map((indice) => this.etiquetas[indice]);
  }

  get variacion(): string {
    const neto = Number(this.resumen?.neto ?? 0);
    const total = Number(this.resumen?.total ?? 0);
    if (!total) return '0%';
    return `${((neto / total) * 100).toFixed(2)}%`;
  }

  puntos(valores: number[]): Array<[number, number]> {
    if (!valores.length) return [];
    const series = [...this.ingresos, ...this.gastos, ...valores, 0];
    const max = Math.max(...series);
    const min = Math.min(...series);
    const span = Math.max(max - min, 1);
    return valores.map((valor, indice) => {
      const x = valores.length === 1 ? 50 : (indice / (valores.length - 1)) * 100;
      const y = 92 - ((valor - min) / span) * 78;
      return [x, y];
    });
  }

  polilinea(valores: number[]): string {
    return this.puntos(valores).map((punto) => punto.join(',')).join(' ');
  }

  area(valores: number[]): string {
    const puntos = this.puntos(valores);
    if (!puntos.length) return '';
    return `${puntos[0][0]},100 ${puntos.map((punto) => punto.join(',')).join(' ')} ${puntos[puntos.length - 1][0]},100`;
  }

  mesCorto(periodo: string): string {
    const match = /^(\d{4})-(\d{2})/.exec(periodo);
    if (!match) return periodo.slice(0, 3);
    const fecha = new Date(Number(match[1]), Number(match[2]) - 1, 1);
    return new Intl.DateTimeFormat('es-PE', { month: 'short' }).format(fecha).replace('.', '');
  }

  ticks(valores: number[]): string[] {
    const max = Math.max(...valores, 0);
    const tope = max > 0 ? max : 0;
    return [1, 0.5, 0].map((factor) => new Intl.NumberFormat('es-PE', { maximumFractionDigits: 0 }).format(tope * factor));
  }

  cambiarPeriodo(periodo: DashboardPeriodo): void {
    if (periodo === this.periodo) return;
    this.periodo = periodo;
    this.cargar(this.sedeId);
  }

  cambiarTipoGrafico(tipo: 'linea' | 'barras'): void {
    this.tipoGrafico = tipo;
  }

  barrasGrafico(valores: number[] = this.ingresos): Array<{ x: number; y: number; ancho: number; alto: number }> {
    if (!valores.length) return [];
    const inicio = 4;
    const anchoUtil = 92;
    const espacio = anchoUtil / valores.length;
    const ancho = Math.min(12, espacio * 0.55);
    const maximo = Math.max(0, ...valores.map((valor) => Number.isFinite(valor) ? valor : 0));

    return valores.map((valor, indice) => {
      const importe = Math.max(0, Number.isFinite(valor) ? valor : 0);
      const alto = maximo === 0 ? 0 : (importe / maximo) * 78;
      return {
        x: inicio + (indice * espacio) + ((espacio - ancho) / 2),
        y: 92 - alto,
        ancho,
        alto,
      };
    });
  }

  anchoBarra(valor: number, maximo: number): number {
    if (!Number.isFinite(valor) || !Number.isFinite(maximo) || valor <= 0 || maximo <= 0) return 0;
    return Math.min(100, Math.round((valor / maximo) * 100));
  }

  cargar(sedeId = this.sedeFiltro.sedeId()): void {
    const ticket = ++this.carga;
    this.cargando = true;
    this.error = null;
    this.sedeId = sedeId;
    const sede = sedeId ? { sedeId } : {};
    const seleccion = obtenerRangoDashboard(this.periodo);
    const fechas = { ...sede, desde: seleccion.desde, hasta: seleccion.hasta };
    const rango = { ...fechas, agrupacion: seleccion.agrupacion };
    forkJoin({
      resumen: this.reportes.GetApiV1ReportesVentasResumen(rango)
        .pipe(this.conError<Api.VentasResumenDTO | null>(ticket, null)),
      stock: this.stockApi.GetApiV1StockDashboard(sede)
        .pipe(this.conError<Api.StockDashboardDTO | null>(ticket, null)),
      clientes: this.clientesApi.GetApiV1Clientes({ ...sede, page: 0, size: 1 })
        .pipe(this.conError<Api.PageClienteResponseDTO | null>(ticket, null)),
      pendientes: this.cotizacionesApi.GetApiV1CotizacionesDashboard()
        .pipe(this.conError<Record<string, unknown> | null>(ticket, null)),
      borradores: this.preformasApi.GetApiV1PreformasDashboard(fechas)
        .pipe(this.conError<Api.PreformaDashboardDTO | null>(ticket, null)),
      estrella: this.reportes.GetApiV1ReportesProductosEstrella({ ...fechas, top: 5, criterio: 'INGRESO' })
        .pipe(this.conError<Api.ProductosEstrellaDTO | null>(ticket, null)),
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: (data) => {
      if (ticket !== this.carga) return;
      this.resumen = data.resumen;
      this.stock = data.stock;
      const periodos = (data.resumen?.periodos ?? []).filter((periodo) => !!periodo);
      this.ingresos = periodos.map((periodo) => Number(periodo.neto ?? periodo.total ?? 0) || 0);
      this.etiquetas = periodos.map((periodo) => this.etiquetaPeriodo(periodo.desde ?? periodo.etiqueta ?? ''));
      this.puntoSeleccionado = Math.max(0, this.ingresos.length - 1);
      this.clientes = data.clientes?.totalElements ?? 0;
      this.estrella = (data.estrella?.items ?? []).filter((item) => !!item).slice(0, 5);
      this.pendientes = Number(data.pendientes?.['pendientesWeb'] ?? 0);
      this.borradoresPos = Number(data.borradores?.abiertasAhora ?? 0);
      const vacio = !data.resumen && !data.stock && !data.clientes && !data.pendientes && !data.borradores && !data.estrella;
      if (vacio) this.error = 'No hay conexión con el servidor. Reintenta cuando el backend esté disponible.';
      this.cargando = false;
      },
      error: () => {
        if (ticket !== this.carga) return;
        this.cargando = false;
        this.error = 'No hay conexión con el servidor. Reintenta cuando el backend esté disponible.';
      },
    });
  }

  private conError<T>(ticket: number, fallback: T): OperatorFunction<T, T> {
    return catchError(() => {
      if (ticket === this.carga) this.error = 'Algunos datos no se pudieron cargar. Actualiza para volver a intentarlo.';
      return of(fallback);
    });
  }

  private etiquetaPeriodo(valor: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor);
    if (!match) return valor.slice(0, 8);
    const fecha = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short' }).format(fecha).replace('.', '');
  }
}
