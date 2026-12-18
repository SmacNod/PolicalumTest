import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, Observable, Subject, takeUntil } from 'rxjs';
import * as Api from '../../../core/api/openapi.types';
import { QueryMap } from '../../../core/api/backend-api.service';
import { BarChartComponent, ChartPoint } from '../../../shared/components/bar-chart/bar-chart.component';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { ExportButtonsComponent } from '../../../shared/components/export-buttons/export-buttons.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SelectComponent } from '../../../shared/components/select/select.component';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { ColumnDef, SelectOption } from '../../../shared/models/ui.models';
import { LookupService } from '../../../shared/services/lookup.service';
import { problemStatus, problemText } from '../../../shared/utils/feedback';
import { haceDias, fechaLocal } from '../../../shared/utils/fecha-local';
import { KardexApiService } from '../../kardex/data-access/kardex.api';
import { ReportesApiService } from '../data-access/reportes.api';
import { canViewReport, ReportCatalogItem, REPORT_CATALOG } from '../data-access/report-catalog';
import { StockApiService } from '../../stock/data-access/stock.api';
import { AuthService } from '../../../services/auth.service';

interface ReportStat {
  label: string;
  value: string;
  icon: string;
}

@Component({
  selector: 'app-report-detail-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    PageHeaderComponent,
    ExportButtonsComponent,
    FilterBarComponent,
    FormFieldComponent,
    SelectComponent,
    DataTableComponent,
    StatCardComponent,
    BarChartComponent,
  ],
  templateUrl: './report-detail-page.component.html',
  styleUrls: ['./report-detail-page.component.css'],
})
export class ReportDetailPageComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly lookup = inject(LookupService);
  private readonly auth = inject(AuthService);
  private readonly api = inject(ReportesApiService);
  private readonly stockApi = inject(StockApiService);
  private readonly kardexApi = inject(KardexApiService);
  private readonly destroy$ = new Subject<void>();
  private readonly cancelRequest$ = new Subject<void>();

  readonly filtros = this.fb.nonNullable.group({
    desde: [haceDias(30)],
    hasta: [fechaLocal()],
    sedeId: [''],
    almacenId: [''],
  });
  sedes: SelectOption[] = [];
  almacenes: SelectOption[] = [];
  report: ReportCatalogItem | null = null;
  notAuthorized = false;
  rows: unknown[] = [];
  private allRows: unknown[] = [];
  columns: ColumnDef[] = [];
  stats: ReportStat[] = [];
  points: ChartPoint[] = [];
  loading = false;
  error: string | null = null;
  status: number | null = null;
  tableSearch = '';
  page = 0;
  size = 20;
  totalElements = 0;
  totalPages = 0;
  private serverTotalElements = 0;
  private serverTotalPages = 0;
  sortField = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  private serverPaged = false;

  constructor() {
    this.lookup.loadSedes().pipe(takeUntil(this.destroy$)).subscribe((rows) => {
      this.sedes = this.lookup.options(rows, (row) => (row as Api.SedeResponseDTO).nombre ?? 'Sede');
    });
    this.lookup.loadAlmacenes().pipe(takeUntil(this.destroy$)).subscribe((rows) => {
      this.almacenes = this.lookup.options(rows, (row) => (row as Api.AlmacenResponseDTO).nombre ?? 'Almacén');
    });
  }

  get exportFilters(): string {
    const { desde, hasta, sedeId } = this.filtros.getRawValue();
    return `desde=${desde};hasta=${hasta};sedeId=${sedeId}`;
  }

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      this.report = REPORT_CATALOG.find((item) => item.id === params.get('reportId')) ?? null;
      this.notAuthorized = !!this.report && !canViewReport(this.report, this.auth.getCurrentUser()?.rol ?? '');
      this.page = 0;
      this.tableSearch = '';
      this.cargar();
    });
  }

  ngOnDestroy(): void {
    this.cancelRequest$.next();
    this.cancelRequest$.complete();
    this.destroy$.next();
    this.destroy$.complete();
  }

  filtrar(): void {
    this.page = 0;
    this.tableSearch = '';
    this.cargar();
  }

  limpiar(): void {
    this.filtros.reset({ desde: haceDias(30), hasta: fechaLocal(), sedeId: '', almacenId: '' });
    this.filtrar();
  }

  cargar(): void {
    this.cancelRequest$.next();
    this.error = null;
    this.status = null;
    this.rows = [];
    this.allRows = [];
    this.stats = [];
    this.points = [];
    this.totalElements = 0;
    this.totalPages = 0;
    this.serverPaged = false;

    if (this.notAuthorized) {
      this.loading = false;
      return;
    }

    const source = this.report?.source;
    if (!source) {
      this.loading = false;
      return;
    }

    const params = this.queryParams();
    switch (source) {
      case 'ventas':
        this.cargarVentas(params);
        break;
      case 'productos-mas-vendidos':
      case 'productos-estrella':
      case 'rotacion':
        this.cargarProductos(params, source === 'productos-estrella' ? 'INGRESO' : 'CANTIDAD');
        break;
      case 'rentabilidad':
        this.cargarRentabilidad(params);
        break;
      case 'clientes':
        this.cargarClientes(params);
        break;
      case 'proveedores':
        this.cargarProveedores(params);
        break;
      case 'caja':
        this.cargarCaja(params);
        break;
      case 'stock':
        this.cargarStock(params);
        break;
      case 'inventario-valorizado':
        this.cargarValorizacion(params);
        break;
      case 'kardex':
      case 'movimientos':
        this.cargarKardex(params);
        break;
      case 'stock-bajo':
        this.cargarStockBajo(params);
        break;
    }
  }

  cambiarPagina(page: number): void {
    this.page = page;
    if (this.serverPaged && !this.tableSearch) this.cargar();
    else this.actualizarPaginaLocal();
  }

  cambiarTamano(size: number): void {
    this.size = size;
    this.page = 0;
    if (this.serverPaged && !this.tableSearch) this.cargar();
    else this.actualizarPaginaLocal();
  }

  ordenar(sort: { key: string; direction: 'asc' | 'desc' }): void {
    this.sortField = sort.key;
    this.sortDirection = sort.direction;
    if (this.serverPaged && !this.tableSearch) {
      this.page = 0;
      this.cargar();
    } else {
      this.actualizarPaginaLocal();
    }
  }

  buscarTabla(value: string): void {
    const estabaFiltrando = !!this.tableSearch;
    this.tableSearch = value;
    this.page = 0;
    if (this.serverPaged && estabaFiltrando && !value.trim()) {
      this.cargar();
      return;
    }
    this.actualizarPaginaLocal();
  }

  private cargarVentas(params: QueryMap): void {
    this.serverPaged = true;
    const pageParams = { ...params, page: this.page, size: this.size, sort: this.sortField ? `${this.sortField},${this.sortDirection}` : 'fecha,desc' };
    this.run(forkJoin({
      resumen: this.api.GetApiV1ReportesVentasResumen(params),
      pagina: this.api.GetApiV1ReportesVentas(pageParams),
    }), ({ resumen, pagina }) => {
      this.columns = [
        { key: 'fecha', label: 'Fecha', kind: 'date', sortable: true },
        { key: 'serieCorrelativo', label: 'Comprobante', sortable: true },
        { key: 'cliente', label: 'Cliente', sortable: true },
        { key: 'sede', label: 'Sede', sortable: true },
        { key: 'estado', label: 'Estado', kind: 'badge', sortable: true },
        { key: 'total', label: 'Total', kind: 'money', align: 'end', sortable: true },
      ];
      this.rows = pagina.content ?? [];
      this.allRows = this.rows;
      this.serverTotalElements = pagina.totalElements ?? this.rows.length;
      this.serverTotalPages = pagina.totalPages ?? (this.rows.length ? 1 : 0);
      this.page = pagina.number ?? this.page;
      this.actualizarPaginaLocal();
      this.stats = [
        this.stat('Operaciones', this.number(resumen.cantidad), 'cart'),
        this.stat('Ingresos', this.money(resumen.total), 'cash'),
        this.stat('Ingresos netos', this.money(resumen.neto), 'chart'),
        this.stat('Ticket promedio', this.money(resumen.ticketPromedio), 'report'),
        this.stat('Devoluciones', this.money(resumen.devoluciones), 'refresh'),
      ];
      this.points = (resumen.periodos ?? []).map((periodo) => ({
        label: periodo.etiqueta ?? '',
        value: Number(periodo.total ?? 0),
      }));
    });
  }

  private cargarProductos(params: QueryMap, criterio: 'INGRESO' | 'CANTIDAD'): void {
    this.run(this.api.GetApiV1ReportesProductosEstrella({ ...params, criterio, top: 100 }), (data) => {
      const items = data.items ?? [];
      this.setLocalRows(items);
      this.columns = [
        { key: 'nombre', label: 'Producto', sortable: true },
        { key: 'sku', label: 'Código', sortable: true },
        { key: 'cantidadVendida', label: 'Unidades', kind: 'number', align: 'end', sortable: true },
        { key: 'ingresoNetoReal', label: 'Ingreso neto', kind: 'money', align: 'end', sortable: true },
        { key: 'margen', label: 'Margen', kind: 'money', align: 'end', sortable: true },
      ];
      this.stats = [
        this.stat('Productos', this.number(items.length), 'box'),
        this.stat('Unidades vendidas', this.number(this.sum(items, (item) => item.cantidadNeta ?? item.cantidadVendida)), 'cart'),
        this.stat('Ingresos', this.money(this.sum(items, (item) => item.ingresoNetoReal ?? item.ingresoNeto)), 'cash'),
      ];
      this.points = items.slice(0, 8).map((item) => ({
        label: item.nombre ?? 'Producto',
        value: Number(criterio === 'CANTIDAD' ? item.cantidadVendida ?? 0 : item.ingresoNetoReal ?? item.ingresoNeto ?? 0),
      }));
    });
  }

  private cargarRentabilidad(params: QueryMap): void {
    this.run(this.api.GetApiV1ReportesProductosRentabilidad(params), (data) => {
      const items = data.items ?? [];
      this.setLocalRows(items);
      this.columns = [
        { key: 'nombre', label: 'Producto o servicio', sortable: true },
        { key: 'categoria', label: 'Categoría', sortable: true },
        { key: 'cantidadNeta', label: 'Cantidad', kind: 'number', align: 'end', sortable: true },
        { key: 'ingresoNetoReal', label: 'Ingreso neto', kind: 'money', align: 'end', sortable: true },
        { key: 'costoEstimado', label: 'Costo', kind: 'money', align: 'end', sortable: true },
        { key: 'margen', label: 'Margen', kind: 'money', align: 'end', sortable: true },
      ];
      this.stats = [
        this.stat('Productos/servicios', this.number(items.length), 'box'),
        this.stat('Ingreso neto', this.money(data.ingresoNetoReal), 'cash'),
        this.stat('Costo estimado', this.money(data.costoEstimado), 'receipt'),
        this.stat('Margen', this.money(data.margen), 'trendingUp'),
      ];
      this.points = items.slice(0, 8).map((item) => ({ label: item.nombre ?? 'Producto', value: Number(item.margen ?? 0) }));
    });
  }

  private cargarClientes(params: QueryMap): void {
    this.run(this.api.GetApiV1ReportesClientesFrecuentes({ ...params, criterio: 'MONTO', top: 100 }), (data) => {
      const items = data.items ?? [];
      this.setLocalRows(items);
      this.columns = [
        { key: 'posicion', label: '#', sortable: true },
        { key: 'nombre', label: 'Cliente', sortable: true },
        { key: 'numeroDocumento', label: 'Documento', sortable: true },
        { key: 'compras', label: 'Compras', kind: 'number', align: 'end', sortable: true },
        { key: 'montoNeto', label: 'Monto neto', kind: 'money', align: 'end', sortable: true },
        { key: 'ticketPromedio', label: 'Ticket promedio', kind: 'money', align: 'end', sortable: true },
      ];
      this.stats = [
        this.stat('Clientes con compras', this.number(data.clientesConCompras), 'users'),
        this.stat('Clientes en ranking', this.number(items.length), 'chart'),
        this.stat('Ventas sin cliente', this.number(data.ventasSinCliente), 'alert'),
        this.stat('Monto sin cliente', this.money(data.montoSinCliente), 'cash'),
      ];
      this.points = items.slice(0, 8).map((item) => ({ label: item.nombre ?? 'Cliente', value: Number(item.montoNeto ?? 0) }));
    });
  }

  private cargarProveedores(params: QueryMap): void {
    this.run(this.api.GetApiV1ReportesProveedoresRanking({ ...params, criterio: 'FRECUENCIA', top: 100 }), (data) => {
      const items = data.items ?? [];
      this.setLocalRows(items);
      this.columns = [
        { key: 'posicion', label: '#', sortable: true },
        { key: 'nombre', label: 'Proveedor', sortable: true },
        { key: 'numeroDocumento', label: 'RUC / documento', sortable: true },
        { key: 'compras', label: 'Compras', kind: 'number', align: 'end', sortable: true },
        { key: 'recibidas', label: 'Recibidas', kind: 'number', align: 'end', sortable: true },
        { key: 'montoRecibido', label: 'Monto recibido', kind: 'money', align: 'end', sortable: true },
      ];
      this.stats = [
        this.stat('Proveedores', this.number(items.length), 'building'),
        this.stat('Compras', this.number(this.sum(items, (item) => item.compras)), 'truck'),
        this.stat('Recibidas', this.number(this.sum(items, (item) => item.recibidas)), 'check'),
      ];
      this.points = items.slice(0, 8).map((item) => ({ label: item.nombre ?? 'Proveedor', value: Number(item.compras ?? 0) }));
    });
  }

  private cargarCaja(params: QueryMap): void {
    this.run(this.api.GetApiV1ReportesCajaArqueos({ ...params, page: 0, size: 100 }), (data) => {
      const turnos = data.turnos ?? [];
      this.setLocalRows(turnos);
      this.columns = [
        { key: 'apertura', label: 'Apertura', kind: 'date', sortable: true },
        { key: 'cajero', label: 'Cajero', sortable: true },
        { key: 'sede', label: 'Sede', sortable: true },
        { key: 'estado', label: 'Estado', kind: 'badge', sortable: true },
        { key: 'montoInicial', label: 'Monto inicial', kind: 'money', align: 'end', sortable: true },
        { key: 'ventasEfectivo', label: 'Ventas en efectivo', kind: 'money', align: 'end', sortable: true },
        { key: 'retirosSocios', label: 'Retiros', kind: 'money', align: 'end', sortable: true },
        { key: 'esperado', label: 'Efectivo esperado', kind: 'money', align: 'end', sortable: true },
        { key: 'declarado', label: 'Declarado', kind: 'money', align: 'end', sortable: true },
        { key: 'diferencia', label: 'Diferencia', kind: 'money', align: 'end', sortable: true },
        { key: 'resultado', label: 'Resultado', kind: 'badge', sortable: true },
      ];
      const resumen = data.resumen;
      this.stats = [
        this.stat('Turnos', this.number(resumen?.turnos), 'cash'),
        this.stat('Cuadrados', this.number(resumen?.cuadrados), 'check'),
        this.stat('Faltantes', this.number(resumen?.conFaltante), 'alert'),
        this.stat('Diferencia neta', this.money(resumen?.diferenciaNeta), 'chart'),
      ];
    });
  }

  private cargarStock(params: QueryMap): void {
    this.run(forkJoin({
      dashboard: this.stockApi.GetApiV1StockDashboard(params),
      inventario: this.stockApi.GetApiV1StockConsolidado({ ...params, page: 0, size: 200, sort: 'productoNombre,asc' }),
    }), ({ dashboard, inventario }) => {
      const items = inventario.content ?? [];
      this.setLocalRows(items);
      this.columns = [
        { key: 'productoNombre', label: 'Producto', sortable: true },
        { key: 'codigoSku', label: 'Código', sortable: true },
        { key: 'stockTotal', label: 'Existencias', kind: 'number', align: 'end', sortable: true },
        { key: 'stockMinimoTotal', label: 'Mínimo', kind: 'number', align: 'end', sortable: true },
        { key: 'almacenes', label: 'Almacenes', kind: 'number', align: 'end', sortable: true },
        { key: 'almacenesBajoMinimo', label: 'Almacenes bajo mínimo', kind: 'number', align: 'end', sortable: true },
      ];
      this.stats = [
        this.stat('Productos con stock', this.number(dashboard.productosConStock), 'box'),
        this.stat('Unidades disponibles', this.number(this.sum(items, (item) => item.stockTotal)), 'layers'),
        this.stat('Inventario valorizado', this.money(dashboard.valorInventario), 'cash'),
        this.stat('Stock bajo mínimo', this.number(dashboard.alertasBajoMinimo), 'alert'),
        this.stat('Agotados', this.number(dashboard.agotados), 'alert'),
      ];
      this.points = [...items].sort((a, b) => Number(b.stockTotal ?? 0) - Number(a.stockTotal ?? 0)).slice(0, 8)
        .map((item) => ({ label: item.productoNombre ?? 'Producto', value: Number(item.stockTotal ?? 0) }));
    });
  }

  private cargarValorizacion(params: QueryMap): void {
    this.run(this.kardexApi.GetApiV1KardexValorizacion(params), (data) => {
      const items = data.detalle ?? [];
      this.setLocalRows(items);
      this.columns = [
        { key: 'productoNombre', label: 'Producto', sortable: true },
        { key: 'codigoSku', label: 'Código', sortable: true },
        { key: 'cantidad', label: 'Existencias', kind: 'number', align: 'end', sortable: true },
        { key: 'costoUnitario', label: 'Costo unitario', kind: 'money', align: 'end', sortable: true },
        { key: 'valorTotal', label: 'Valor total', kind: 'money', align: 'end', sortable: true },
        { key: 'precioVenta', label: 'Precio de venta actual', kind: 'money', align: 'end', sortable: true },
        { key: 'gananciaEstimada', label: 'Ganancia estimada', kind: 'money', align: 'end', sortable: true },
      ];
      this.stats = [
        this.stat('Productos', this.number(data.productos), 'box'),
        this.stat('Valor de inventario', this.money(data.valorTotal), 'cash'),
        this.stat('Sin costo registrado', this.number(data.productosSinCosto), 'alert'),
      ];
      this.points = items.slice(0, 8).map((item) => ({ label: item.productoNombre ?? 'Producto', value: Number(item.valorTotal ?? 0) }));
    });
  }

  private cargarKardex(params: QueryMap): void {
    this.serverPaged = true;
    const pageParams = { ...params, page: this.page, size: this.size, sort: this.sortField ? `${this.sortField},${this.sortDirection}` : 'createdAt,desc' };
    this.run(this.kardexApi.GetApiV1KardexMovimientos(pageParams), (data) => {
      this.columns = [
        { key: 'createdAt', label: 'Fecha', kind: 'date', sortable: true },
        { key: 'productoNombre', label: 'Producto', sortable: true },
        { key: 'codigoSku', label: 'Código', sortable: true },
        { key: 'almacenNombre', label: 'Almacén', sortable: true },
        { key: 'tipoMovimiento', label: 'Movimiento', kind: 'badge', sortable: true },
        { key: 'tipoReferencia', label: 'Documento relacionado', sortable: true },
        { key: 'cantidadMovida', label: 'Cantidad', kind: 'number', align: 'end', sortable: true },
        { key: 'stockResultante', label: 'Stock resultante', kind: 'number', align: 'end', sortable: true },
        { key: 'costoUnitario', label: 'Costo histórico', kind: 'money', align: 'end', sortable: true },
        { key: 'precioVenta', label: 'Precio de venta histórico', kind: 'money', align: 'end', sortable: true },
        { key: 'margenUnitario', label: 'Margen unitario', kind: 'money', align: 'end', sortable: true },
      ];
      this.rows = data.content ?? [];
      this.allRows = this.rows;
      this.serverTotalElements = data.totalElements ?? this.rows.length;
      this.serverTotalPages = data.totalPages ?? (this.rows.length ? 1 : 0);
      this.page = data.number ?? this.page;
      this.actualizarPaginaLocal();
      this.stats = [
        this.stat('Movimientos', this.number(this.totalElements), 'chart'),
        this.stat('Entradas visibles', this.number((data.content ?? []).filter((row) => row.tipoMovimiento === 'ENTRADA').length), 'check'),
        this.stat('Salidas visibles', this.number((data.content ?? []).filter((row) => row.tipoMovimiento === 'SALIDA').length), 'refresh'),
      ];
    });
  }

  private cargarStockBajo(params: QueryMap): void {
    this.run(this.stockApi.GetApiV1StockBajoStock({ ...params, page: 0, size: 200 }), (data) => {
      const items = data.content ?? [];
      this.setLocalRows(items);
      this.columns = [
        { key: 'productoNombre', label: 'Producto', sortable: true },
        { key: 'codigoSku', label: 'Código', sortable: true },
        { key: 'almacenNombre', label: 'Almacén', sortable: true },
        { key: 'cantidad', label: 'Existencias', kind: 'number', align: 'end', sortable: true },
        { key: 'stockMinimo', label: 'Mínimo', kind: 'number', align: 'end', sortable: true },
        { key: 'ultimoMovimiento', label: 'Último movimiento', kind: 'date', sortable: true },
      ];
      this.stats = [
        this.stat('Productos bajo mínimo', this.number(data.totalElements ?? items.length), 'alert'),
        this.stat('Almacenes afectados', this.number(new Set(items.map((item) => item.almacenId)).size), 'warehouse'),
      ];
    });
  }

  private queryParams(): QueryMap {
    const { desde, hasta, sedeId, almacenId } = this.filtros.getRawValue();
    return { desde, hasta, sedeId, almacenId };
  }

  private run<T>(request: Observable<T>, success: (value: T) => void): void {
    this.loading = true;
    request.pipe(takeUntil(this.destroy$), takeUntil(this.cancelRequest$)).subscribe({
      next: (value) => {
        success(value);
        this.loading = false;
      },
      error: (error: unknown) => {
        this.loading = false;
        this.error = problemText(error);
        this.status = problemStatus(error);
      },
    });
  }

  private setLocalRows(rows: unknown[]): void {
    this.allRows = rows;
    this.page = 0;
    this.actualizarPaginaLocal();
  }

  private actualizarPaginaLocal(): void {
    const term = this.tableSearch.trim().toLocaleLowerCase();
    let rows = term
      ? this.allRows.filter((row) => JSON.stringify(row).toLocaleLowerCase().includes(term))
      : [...this.allRows];
    if (this.sortField) {
      const key = this.sortField;
      const direction = this.sortDirection === 'asc' ? 1 : -1;
      rows = rows.sort((a, b) => this.comparar(this.valor(a, key), this.valor(b, key)) * direction);
    }
    if (this.serverPaged) {
      if (term) {
        this.totalElements = rows.length;
        this.totalPages = rows.length ? 1 : 0;
        this.page = 0;
      } else {
        this.totalElements = this.serverTotalElements;
        this.totalPages = this.serverTotalPages;
      }
      this.rows = rows;
      return;
    }
    this.totalElements = rows.length;
    this.totalPages = rows.length ? Math.ceil(rows.length / this.size) : 0;
    if (this.page >= this.totalPages) this.page = Math.max(0, this.totalPages - 1);
    this.rows = rows.slice(this.page * this.size, (this.page + 1) * this.size);
  }

  private valor(row: unknown, key: string): unknown {
    return typeof row === 'object' && row !== null ? (row as Record<string, unknown>)[key] : undefined;
  }

  private comparar(left: unknown, right: unknown): number {
    if (typeof left === 'number' && typeof right === 'number') return left - right;
    return String(left ?? '').localeCompare(String(right ?? ''), 'es', { numeric: true, sensitivity: 'base' });
  }

  private stat(label: string, value: string, icon: string): ReportStat {
    return { label, value, icon };
  }

  private number(value: number | undefined): string {
    return new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 }).format(Number(value ?? 0));
  }

  private money(value: number | undefined): string {
    return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(Number(value ?? 0));
  }

  private sum<T>(items: T[], value: (item: T) => number | undefined): number {
    return items.reduce((total, item) => total + Number(value(item) ?? 0), 0);
  }
}
