import { RoleAccessService } from '../../../shared/services/role-access.service';
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, effect, inject, untracked, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink, Routes } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import * as Api from '../../../core/api/openapi.types';
import { AuthService } from '../../../services/auth.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { SelectComponent } from '../../../shared/components/select/select.component';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { TabsComponent } from '../../../shared/components/tabs/tabs.component';
import { ColumnDef, SelectOption, TabItem } from '../../../shared/models/ui.models';
import { PenPipe } from '../../../shared/pipes/format.pipes';
import { CajaSessionService } from '../../../shared/services/caja-session.service';
import { InventarioSyncService } from '../../../shared/services/inventario-sync.service';
import { LookupService } from '../../../shared/services/lookup.service';
import { ToastService } from '../../../shared/services/toast.service';
import { applyServerErrors, fieldError, problemStatus, problemText } from '../../../shared/utils/feedback';
import { ignoreStale, PageState } from '../../../shared/utils/page-state';
import { lineaProductoServicioOFraccion, rucValido } from '../../../shared/utils/validators';
import { CatalogoFraccionesApiService } from '../../catalogo-fracciones/data-access/catalogo-fracciones.api';
import { ClientesApiService } from '../../clientes/data-access/clientes.api';
import { PreformasApiService } from '../data-access/preformas.api';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-preformas-page',
  standalone: true,
  imports: [IconComponent,CommonModule, ReactiveFormsModule, RouterLink, FilterBarComponent, ModalComponent, ConfirmDialogComponent, FormFieldComponent, SelectComponent, TabsComponent, StatCardComponent, PenPipe],
  templateUrl: './preformas-page.component.html',
  styleUrls: ['./preformas-page.component.css'],
})
export class PreformasPageComponent implements OnInit, OnDestroy {
  readonly acceso = inject(RoleAccessService);
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly caja = inject(CajaSessionService);
  private readonly inventario = inject(InventarioSyncService);
  private readonly destroy$ = new Subject<void>();
  readonly admin = inject(AuthService).isAdmin();
  tab = 'abiertas';
  readonly state = new PageState<Api.PreformaListadoDTO>();
  readonly columns: ColumnDef[] = [
    { key: 'codigo', label: 'Código' },
    { key: 'clienteNombre', label: 'Cliente' },
    { key: 'vendedorNombre', label: 'Vendedor' },
    { key: 'estado', label: 'Estado', kind: 'badge', badge: { ABIERTA: 'info', CONFIRMADA: 'success', CANCELADA: 'danger', EXPIRADA: 'warning' } },
    { key: 'fechaExpiracion', label: 'Expira', kind: 'date' },
    { key: 'totalEstimado', label: 'Total', kind: 'money', align: 'end' },
  ];
  readonly filtros = this.fb.nonNullable.group({ sedeId: [''] });
  readonly form = this.fb.nonNullable.group({
    sedeId: ['', Validators.required],
    clienteId: [''],
    minutosVigencia: [60, [Validators.min(1)]],
    observaciones: ['', Validators.maxLength(500)],
    lineas: this.fb.array([this.linea()]),
  });
  readonly confirmarForm = this.fb.nonNullable.group({
    almacenId: ['', Validators.required],
    tipoComprobante: ['BOLETA' as Api.ConfirmarPreformaRequestDTO['tipoComprobante'], Validators.required],
    canalVenta: ['LOCAL' as NonNullable<Api.ConfirmarPreformaRequestDTO['canalVenta']>],
    metodoPago: ['EFECTIVO' as Api.PagoVentaCommandDTO['metodoPago'], Validators.required],
    monto: [0, [Validators.required, Validators.min(0.01)]],
    referencia: [''],
  });
  readonly cancelacion = this.fb.nonNullable.group({ motivo: ['', Validators.maxLength(255)], devolucionRealizada: [false] });
  sedes: SelectOption[] = [];
  clientes: SelectOption[] = [];
  productos: SelectOption[] = [];
  servicios: SelectOption[] = [];
  private fraccionesPorProducto = new Map<string, SelectOption[]>();
  almacenes: SelectOption[] = [];
  receptorConfirmacion: Api.ClienteResponseDTO | null = null;
  detalleConfirmacion: Api.PreformaVentaResponseDTO | null = null;
  cargandoConfirmacion = false;
  private solicitudConfirmacion = 0;
  modal = false;
  editando = false;
  editId = '';
  guardando = false;
  errorFormulario: string | null = null;
  detalle: Api.PreformaVentaResponseDTO | null = null;
  detalleAbierto = false;
  confirmarAbierto = false;
  modoAdelanto = false;
  private operacionAdelanto = "";
  cancelarAbierto = false;
  confirmarEliminar = false;
  eliminando = false;
  seleccionado: Api.PreformaListadoDTO | null = null;
  dashboard: Api.PreformaDashboardDTO | null = null;
  detalles = new Map<string, Api.PreformaVentaResponseDTO>();

  constructor(
    private readonly api: PreformasApiService,
    private readonly fraccionesApi: CatalogoFraccionesApiService,
    private readonly clientesApi: ClientesApiService,
    private readonly lookup: LookupService,
    private readonly toast: ToastService,
    private readonly router: Router,
  ) {
    effect(() => {
      this.lookup.revision();
      untracked(() => this.cargarCombos());
    });
  }

  ngOnInit(): void {
    this.cargar();
  }

  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }

  get tabs(): TabItem[] {
    const base: TabItem[] = [{ id: 'abiertas', label: 'Abiertas' }, { id: 'vencidas', label: 'Vencidas' }];
    return this.admin ? [...base, { id: 'resumen', label: 'Resumen' }] : base;
  }

  get lineas() { return this.form.controls.lineas; }
  get turnoLocal(): string {
    const turno = this.caja.turno();
    return turno?.estado === 'ABIERTO' && (!turno.sede?.id || turno.sede.id === this.detalleConfirmacion?.sedeId) ? turno.id ?? '' : '';
  }

  get errorReceptor(): string {
    const cliente = this.receptorConfirmacion;
    const documento = cliente?.numeroDocumento?.trim() ?? '';
    const factura = this.confirmarForm.controls.tipoComprobante.value === 'FACTURA';
    if (factura) return cliente?.tipoDocumento === 'RUC' && rucValido(documento) ? '' : 'Selecciona un cliente con RUC válido de 11 dígitos en el borrador para emitir factura.';
    if (!documento || !cliente?.nombre || (cliente.tipoDocumento === 'DNI' && documento === '99999999')) {
      return this.modoAdelanto || this.saldoPendiente > 700 ? 'Identifica al cliente del borrador antes de continuar.' : '';
    }
    const valido = cliente.tipoDocumento === 'RUC' ? /^\d{11}$/.test(documento)
      : cliente.tipoDocumento === 'DNI' ? /^\d{8}$/.test(documento)
      : (cliente.tipoDocumento === 'CE' || cliente.tipoDocumento === 'PASAPORTE') && /^[A-Za-z0-9]{1,20}$/.test(documento);
    return valido ? '' : 'El documento del cliente no es válido.';
  }

  estadoTextoPendientes(): string {
    return this.state.rows.length === 1 ? '1 borrador pendiente' : `${this.state.rows.length} borradores pendientes`;
  }

  cambiarTab(id: string): void {
    this.tab = id;
    this.state.page = 0;
    this.state.sort = id === 'vencidas' ? 'fechaExpiracion,desc' : 'createdAt,desc';
    this.cargar();
  }

  cargar(): void {
    if (this.tab === 'resumen') {
      this.dashboard = null;
      this.api.GetApiV1PreformasDashboard(this.state.query(this.filtros.getRawValue())).pipe(takeUntil(this.destroy$)).subscribe({
        next: (data) => { this.dashboard = data; this.pintar(); },
        error: (error: unknown) => this.toast.error(problemText(error)),
      });
      return;
    }
    if (this.tab === 'abiertas') {
      this.api.GetApiV1PreformasAbiertas().pipe(ignoreStale(this.state), takeUntil(this.destroy$)).subscribe({
        next: (rows) => {
          this.state.rows = rows ?? [];
          this.state.totalElements = this.state.rows.length;
          this.state.totalPages = this.state.rows.length ? 1 : 0;
          this.cargarDetalles(this.state.rows);
          this.state.loading = false;
          this.state.error = null;
          this.state.status = null;
          this.pintar();
        },
        error: (error: unknown) => { this.state.fail(problemText(error), problemStatus(error)); this.pintar(); },
      });
      return;
    }
    this.api.GetApiV1PreformasVencidas(this.state.query(this.filtros.getRawValue())).pipe(ignoreStale(this.state), takeUntil(this.destroy$)).subscribe({
      next: (page) => { this.state.apply(page); this.pintar(); },
      error: (error: unknown) => { this.state.fail(problemText(error), problemStatus(error)); this.pintar(); },
    });
  }

  filtrar(): void { this.state.page = 0; this.cargar(); }
  limpiar(): void { this.filtros.reset({ sedeId: '' }); this.filtrar(); }
  cambiarPagina(page: number): void { this.state.page = page; this.cargar(); }
  cambiarTamano(size: number): void { this.state.size = size; this.state.page = 0; this.cargar(); }

  abrirCrear(): void {
    this.editando = false;
    this.editId = '';
    this.errorFormulario = null;
    this.form.reset({ sedeId: '', clienteId: '', minutosVigencia: 60, observaciones: '' });
    this.lineas.clear();
    this.lineas.push(this.linea());
    this.modal = true;
  }

  abrirEditar(row: unknown): void {
    const item = row as Api.PreformaListadoDTO;
    if (!item.id || item.estado !== 'ABIERTA') return;
    this.api.GetApiV1PreformasId({ id: item.id }).pipe(takeUntil(this.destroy$)).subscribe({
      next: (data) => {
        this.editando = true;
        this.editId = data.id ?? '';
        this.errorFormulario = null;
        this.form.patchValue({ sedeId: data.sedeId ?? '', clienteId: data.clienteId ?? '', observaciones: data.observaciones ?? '' });
        this.lineas.clear();
        for (const linea of data.lineas ?? []) this.lineas.push(this.linea(linea.productoId, linea.servicioId, linea.fraccionId, linea.cantidad));
        if (!this.lineas.length) this.lineas.push(this.linea());
        this.modal = true;
      },
      error: (error: unknown) => this.toast.error(problemText(error)),
    });
  }

  guardar(): void {
    if (this.guardando) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    for (const linea of value.lineas) {
      if (linea.productoId) {
        const producto = this.lookup.productos.find(p => p.id === linea.productoId);
        if (!producto?.activo || (producto.esFraccionable && !linea.fraccionId)
            || (linea.fraccionId && !this.fraccionesPara(linea.productoId).some(f => f.value === linea.fraccionId))) {
          this.errorFormulario = 'Selecciona un producto activo y su fracción disponible cuando corresponda.';
          return;
        }
      } else if (!this.lookup.servicios.some(s => s.id === linea.servicioId && s.activo)) {
        this.errorFormulario = 'Selecciona un servicio activo.';
        return;
      }
    }
    const body: Api.PreformaVentaRequestDTO = {
      sedeId: value.sedeId,
      clienteId: value.clienteId || undefined,
      minutosVigencia: value.minutosVigencia ? Number(value.minutosVigencia) : undefined,
      observaciones: value.observaciones.trim() || undefined,
      lineas: value.lineas.map((linea) => ({
        cantidad: Number(linea.cantidad),
        productoId: linea.productoId || undefined,
        servicioId: linea.servicioId || undefined,
        fraccionId: linea.fraccionId || undefined,
      })),
    };
    this.guardando = true;
    const request = this.editando && this.editId
      ? this.api.PutApiV1PreformasId({ id: this.editId }, body)
      : this.api.PostApiV1Preformas({}, body);
    request.pipe(takeUntil(this.destroy$)).subscribe({
      next: () => {
        this.guardando = false;
        this.modal = false;
        this.toast.success(this.editando ? 'Borrador POS actualizado.' : 'Borrador POS guardado. No reserva stock; al confirmar se registra la venta.');
        this.cargar();
      },
      error: (error: unknown) => { this.guardando = false; applyServerErrors(this.form, error); this.errorFormulario = problemText(error); },
    });
  }

  ver(row: unknown): void {
    const item = row as Api.PreformaListadoDTO;
    if (!item.id) return;
    this.api.GetApiV1PreformasId({ id: item.id }).pipe(takeUntil(this.destroy$)).subscribe({
      next: (data) => { this.detalle = data; this.detalleAbierto = true; },
      error: (error: unknown) => this.toast.error(problemText(error)),
    });
  }

  async reanudarEnPos(row: unknown): Promise<boolean> {
    const item = row as Api.PreformaListadoDTO;
    if (!item.id || item.estado !== 'ABIERTA') return false;
    return this.router.navigate(['/ventas/pos'], { queryParams: { preforma: item.id } });
  }

  titulo(row: Api.PreformaListadoDTO): string {
    const primera = this.detalles.get(row.id ?? '')?.lineas?.[0];
    const nombre = primera?.productoNombre || primera?.servicioNombre || primera?.fraccionNombre;
    return nombre ? `Borrador ${nombre}` : `Borrador ${row.codigo ?? ''}`.trim();
  }

  resumen(row: Api.PreformaListadoDTO): string {
    const detalle = this.detalles.get(row.id ?? '');
    const cantidad = Number(detalle?.lineas?.reduce((total, linea) => total + Number(linea.cantidad ?? 0), 0) ?? 0);
    const sede = detalle?.sedeNombre || 'Sede sin identificar';
    return `${this.formatoCantidad(cantidad)} ítem${cantidad === 1 ? '' : 's'} · Sede ${sede}`;
  }

  get saldoPendiente(): number {
    return this.seleccionado?.saldoPendiente ?? this.seleccionado?.totalEstimado ?? 0;
  }

  tieneAdelanto(row: Api.PreformaListadoDTO): boolean {
    return (row.totalAdelantado ?? 0) > 0;
  }

  abrirAdelanto(row: Api.PreformaListadoDTO): void {
    this.abrirConfirmar(row, true);
  }

  registrarAdelanto(): void {
    if (this.guardando || this.cargandoConfirmacion || this.errorReceptor || !this.turnoLocal || !this.seleccionado?.id) return;
    const value = this.confirmarForm.getRawValue();
    if (this.confirmarForm.controls.monto.invalid || value.monto >= this.saldoPendiente) {
      this.toast.error(value.monto === this.saldoPendiente
        ? 'Para recibir el último pago, utiliza Cobrar saldo y entregar.'
        : 'El adelanto debe ser mayor a cero y menor al saldo pendiente.');
      return;
    }
    this.guardando = true;
    this.api.registrarAdelanto({ id: this.seleccionado.id }, {
      operacionId: this.operacionAdelanto, tipoComprobante: value.tipoComprobante, metodoPago: value.metodoPago,
      monto: Number(value.monto), referencia: value.referencia.trim() || undefined,
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => {
        this.guardando = false;
        this.confirmarAbierto = false;
        this.caja.tocar();
        this.toast.success('Adelanto registrado. El saldo se cobrará antes de entregar.');
        this.cargar();
      },
      error: (error: unknown) => { this.guardando = false; this.toast.error(problemText(error)); },
    });
  }

  abrirConfirmar(row: unknown, adelanto = false): void {
    const item = row as Api.PreformaListadoDTO;
    if (!item.id) return;
    this.seleccionado = item;
    this.modoAdelanto = adelanto;
    this.receptorConfirmacion = null;
    this.detalleConfirmacion = null;
    this.almacenes = [];
    this.cargandoConfirmacion = true;
    const solicitud = ++this.solicitudConfirmacion;
    if (adelanto) this.operacionAdelanto = crypto.randomUUID();
    this.confirmarForm.reset({
      almacenId: '',
      tipoComprobante: item.tipoComprobanteAdelanto ?? 'BOLETA',
      canalVenta: 'LOCAL',
      metodoPago: 'EFECTIVO',
      monto: adelanto ? 0 : this.saldoPendiente,
      referencia: '',
    });
    this.confirmarAbierto = true;
    this.api.GetApiV1PreformasId({ id: item.id }).pipe(takeUntil(this.destroy$)).subscribe({
      next: detalle => {
        if (solicitud !== this.solicitudConfirmacion || !this.confirmarAbierto) return;
        this.detalleConfirmacion = detalle;
        this.actualizarAlmacenes();
        if (!detalle.clienteId) {
          this.cargandoConfirmacion = false;
          this.pintar();
          return;
        }
        this.clientesApi.GetApiV1ClientesId({ id: detalle.clienteId }).pipe(takeUntil(this.destroy$)).subscribe({
          next: cliente => {
            if (solicitud !== this.solicitudConfirmacion || !this.confirmarAbierto) return;
            this.receptorConfirmacion = cliente;
            this.confirmarForm.controls.tipoComprobante.setValue(detalle.tipoComprobanteAdelanto ?? (cliente.tipoDocumento === 'RUC' ? 'FACTURA' : 'BOLETA'));
            this.cargandoConfirmacion = false;
            this.pintar();
          },
          error: error => this.errorConfirmacion(solicitud, error),
        });
      },
      error: error => this.errorConfirmacion(solicitud, error),
    });
  }

  private errorConfirmacion(solicitud: number, error: unknown): void {
    if (solicitud !== this.solicitudConfirmacion) return;
    this.cargandoConfirmacion = false;
    this.confirmarAbierto = false;
    this.toast.error(problemText(error));
    this.pintar();
  }

  confirmarVenta(): void {
    if (this.guardando || this.cargandoConfirmacion || this.errorReceptor) return;
    if (!this.turnoLocal) {
      this.toast.error('Para confirmar el borrador POS abre la caja de su sede.');
      return;
    }
    this.confirmarForm.markAllAsTouched();
    if (!this.seleccionado?.id || this.confirmarForm.invalid) return;
    const value = this.confirmarForm.getRawValue();
    this.guardando = true;
    this.api.PostApiV1PreformasIdConfirmar({ id: this.seleccionado.id }, {
      almacenId: value.almacenId,
      tipoComprobante: value.tipoComprobante,
      canalVenta: value.canalVenta,
      pagos: [{ metodoPago: value.metodoPago, monto: Number(value.monto), referencia: value.referencia.trim() || undefined }],
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: (resultado) => {
        this.guardando = false;
        this.confirmarAbierto = false;
        this.inventario.marcarCambio();
        this.caja.tocar();
        this.lookup.invalidate('productos');
        this.toast.success(`Venta ${resultado.venta?.serieCorrelativo ?? ''} registrada. Gestiona su comprobante en Facturación SUNAT.`.trim());
        this.cargar();
      },
      error: (error: unknown) => { this.guardando = false; this.toast.error(problemText(error)); },
    });
  }

  abrirCancelar(row: unknown): void {
    this.seleccionado = row as Api.PreformaListadoDTO;
    this.cancelacion.reset({ motivo: '', devolucionRealizada: false });
    this.cancelarAbierto = true;
  }

  cancelar(): void {
    if (this.guardando || !this.seleccionado?.id || this.cancelacion.invalid) return;
    this.guardando = true;
    this.api.PostApiV1PreformasIdCancelar({ id: this.seleccionado.id }, {
      motivo: this.cancelacion.controls.motivo.value.trim() || undefined,
      devolucionRealizada: this.cancelacion.controls.devolucionRealizada.value,
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => { this.guardando = false; this.cancelarAbierto = false; this.toast.success('Borrador POS cancelado.'); this.caja.tocar(); this.cargar(); },
      error: (error: unknown) => { this.guardando = false; this.toast.error(problemText(error)); },
    });
  }

  pedirEliminar(row: unknown): void { this.seleccionado = row as Api.PreformaListadoDTO; this.confirmarEliminar = true; }

  eliminar(): void {
    if (!this.seleccionado?.id) return;
    this.eliminando = true;
    this.api.DeleteApiV1PreformasId({ id: this.seleccionado.id }).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => { this.eliminando = false; this.confirmarEliminar = false; this.toast.success('Borrador POS eliminado.'); this.cargar(); },
      error: (error: unknown) => { this.eliminando = false; this.confirmarEliminar = false; this.toast.error(problemText(error)); },
    });
  }

  esAbierta(row: unknown): boolean { return (row as Api.PreformaListadoDTO).estado === 'ABIERTA'; }
  agregarLinea(): void { this.lineas.push(this.linea()); }
  quitarLinea(index: number): void { if (this.lineas.length > 1) this.lineas.removeAt(index); }
  errorDe(nombre: 'sedeId' | 'minutosVigencia' | 'observaciones'): string | null { return fieldError(this.form.controls[nombre]); }
  errorLinea(index: number): string | null { return fieldError(this.lineas.at(index)); }

  private cargarCombos(): void {
    this.lookup.loadSedes().pipe(takeUntil(this.destroy$)).subscribe((rows) => { this.sedes = this.lookup.options(rows, (row) => (row as Api.SedeResponseDTO).nombre ?? 'Sede'); });
    this.lookup.loadClientes().pipe(takeUntil(this.destroy$)).subscribe((rows) => { this.clientes = rows.filter(row => row.id && row.activo !== false).map(row => ({ value: row.id!, label: `${row.nombre ?? 'Cliente'} · ${row.tipoDocumento ?? ''} ${row.numeroDocumento ?? ''}`.trim() })); });
    this.lookup.loadProductos().pipe(takeUntil(this.destroy$)).subscribe((rows) => { this.productos = this.lookup.options(rows.filter(row => row.activo), (row) => (row as Api.ProductoResponseDTO).nombre ?? 'Producto'); });
    this.lookup.loadServicios().pipe(takeUntil(this.destroy$)).subscribe((rows) => { this.servicios = this.lookup.options(rows.filter(row => row.activo), (row) => (row as Api.ServicioResponseDTO).nombre ?? 'Servicio'); });
    this.lookup.loadAlmacenes().pipe(takeUntil(this.destroy$)).subscribe(() => this.actualizarAlmacenes());
  }

  private actualizarAlmacenes(): void {
    this.almacenes = this.lookup.options(this.lookup.almacenes.filter(a => a.activo && a.sede?.id === this.detalleConfirmacion?.sedeId), row => (row as Api.AlmacenResponseDTO).nombre ?? 'Almacén');
  }

  fraccionesPara(productoId: string): SelectOption[] { return this.fraccionesPorProducto.get(productoId) ?? []; }

  private cargarDetalles(rows: Api.PreformaListadoDTO[]): void {
    for (const row of rows) {
      if (!row.id || this.detalles.has(row.id)) continue;
      this.api.GetApiV1PreformasId({ id: row.id }).pipe(takeUntil(this.destroy$)).subscribe({
        next: (detalle) => {
          if (detalle.id) this.detalles.set(detalle.id, detalle);
          this.pintar();
        },
      });
    }
  }

  formatoCantidad(valor: number): string {
    return new Intl.NumberFormat('es-PE', { maximumFractionDigits: 3 }).format(valor);
  }

  /** El fetch de Angular 22 no agenda detección de cambios; sin esto la tabla se queda en el esqueleto. */
  private pintar(): void {
    this.cdr.detectChanges();
  }

  private linea(productoId = '', servicioId = '', fraccionId = '', cantidad = 1) {
    const group = this.fb.nonNullable.group({
      productoId: [productoId ?? ''],
      servicioId: [servicioId ?? ''],
      fraccionId: [fraccionId ?? ''],
      cantidad: [cantidad ?? 1, [Validators.required, Validators.min(0.0001)]],
    }, { validators: lineaProductoServicioOFraccion });
    const cargarFracciones = (id: string) => {
      if (!id) return;
      this.fraccionesApi.GetApiV1CatalogoFraccionesProductoProductoIdDisponibles({ productoId: id }).pipe(takeUntil(this.destroy$)).subscribe({
        next: rows => { this.fraccionesPorProducto.set(id, this.lookup.options(rows.filter(row => row.activo !== false), row => (row as Api.CatalogoFraccionResponseDTO).nombreFraccion ?? 'Fracción')); this.pintar(); },
        error: error => { this.fraccionesPorProducto.delete(id); this.toast.error(problemText(error)); },
      });
    };
    group.controls.productoId.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(id => {
      group.controls.fraccionId.setValue('', { emitEvent: false });
      if (id) group.controls.servicioId.setValue('', { emitEvent: false });
      cargarFracciones(id);
    });
    group.controls.servicioId.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(id => {
      if (!id) return;
      group.controls.productoId.setValue('', { emitEvent: false });
      group.controls.fraccionId.setValue('', { emitEvent: false });
    });
    cargarFracciones(productoId);
    return group;
  }
}

export const PREFORMAS_ROUTES: Routes = [
  { path: '', component: PreformasPageComponent, title: 'Borradores POS', data: { section: 'Ventas', breadcrumb: 'Borradores POS' } },
];
