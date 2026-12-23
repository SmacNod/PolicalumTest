import { UbigeoSelectComponent } from '../../../shared/components/ubigeo-select/ubigeo-select.component';
import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Routes } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import * as Api from '../../../core/api/openapi.types';
import { RoleGuard } from '../../../guards/role.guard';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SelectComponent } from '../../../shared/components/select/select.component';
import { TabsComponent } from '../../../shared/components/tabs/tabs.component';
import { PhoneInputComponent } from '../../../shared/components/phone-input/phone-input.component';
import { ColumnDef, SelectOption, TabItem } from '../../../shared/models/ui.models';
import { LookupService } from '../../../shared/services/lookup.service';
import { MarcaService } from '../../../shared/services/marca.service';
import { AvisosSistema } from '../../../shared/services/avisos-sistema.service';
import { ToastService } from '../../../shared/services/toast.service';
import { applyServerErrors, fieldError, problemText } from '../../../shared/utils/feedback';
import { rucFiscal } from '../../../shared/utils/validators';
import { ConfiguracionApiService } from '../data-access/configuracion.api';
import { FormatoCotizacionComponent } from './formato-cotizacion.component';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-configuracion-page',
  standalone: true,
  imports: [UbigeoSelectComponent, IconComponent,CommonModule, ReactiveFormsModule, PageHeaderComponent, TabsComponent, FormFieldComponent, SelectComponent, DataTableComponent, FormatoCotizacionComponent, PhoneInputComponent],
  templateUrl: './configuracion-page.component.html',
  styleUrls: ['./configuracion-page.component.css'],
})
export class ConfiguracionPageComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  readonly tabs: TabItem[] = [
    { id: 'empresa', label: 'Empresa' },
    { id: 'parametros', label: 'Parámetros' },
    { id: 'series', label: 'Series' },
    { id: 'cotizacion', label: 'Cotización' },
  ];
  tab = 'empresa';
  readonly marcaForm = this.fb.nonNullable.group({
    nombreComercial: ['', [Validators.required, Validators.maxLength(150)]],
  });
  archivoLogo: File | null = null;
  vistaLogo = '/POLICALUM.png';
  guardandoMarca = false;
  readonly empresa = this.fb.nonNullable.group({
    razonSocial: ['', [Validators.required, Validators.maxLength(200)]],
    nombreComercial: [''],
    ruc: ['', [Validators.required, rucFiscal]],
    direccionFiscal: ['', Validators.required],
    ubigeo: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    email: ['', Validators.email],
    telefono: [''],
  });
  readonly parametros = this.fb.nonNullable.group({
    mesesHistoricosProyeccion: [6, [Validators.required, Validators.min(1)]],
    mesesProyeccionDefault: [3, [Validators.required, Validators.min(1)]],
    mesesProyeccionMax: [12, [Validators.required, Validators.min(1)]],
    minCaracteresJustificacion: [10, [Validators.required, Validators.min(0)]],
    umbralJustificacionAjuste: [0, [Validators.required, Validators.min(0)]],
    maxFilasExportacion: [5000, [Validators.required, Validators.min(1)]],
    preformaMinutosDefault: [30, [Validators.required, Validators.min(1)]],
    preformaMinutosMin: [5, [Validators.required, Validators.min(1)]],
    preformaMinutosMax: [120, [Validators.required, Validators.min(1)]],
    vigenciaCotizacionDias: [7, [Validators.required, Validators.min(1)]],
    // Política de remuneración de la empresa (§8.1). Es el último nivel de la cadena: sede y
    // legajo pueden sobreescribirla campo por campo.
    politicaDivision: ['DIAS_30' as Api.ParametrosRrhhRequestDTO['politicaDivision'], Validators.required],
    tratamientoAusencias: ['NO_AFECTA' as Api.ParametrosRrhhRequestDTO['tratamientoAusencias'], Validators.required],
    diasLaborables: this.fb.array([false, false, false, false, false, false, false]),
  });
  /** Orden canónico LUNES→DOMINGO, el mismo con el que el backend normaliza la máscara. */
  readonly diasSemana = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'];
  readonly etiquetaDia: Record<string, string> = {
    LUNES: 'Lunes', MARTES: 'Martes', MIERCOLES: 'Miércoles', JUEVES: 'Jueves',
    VIERNES: 'Viernes', SABADO: 'Sábado', DOMINGO: 'Domingo',
  };

  readonly serie = this.fb.nonNullable.group({
    sedeId: ['', Validators.required],
    serie: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9]{4}$/)]],
    tipoComprobante: ['BOLETA' as Api.SerieComprobanteRequestDTO['tipoComprobante'], Validators.required],
    activa: [true],
  });
  readonly columnas: ColumnDef[] = [
    { key: 'serie', label: 'Serie' },
    { key: 'tipoComprobante', label: 'Comprobante', kind: 'badge' },
    { key: 'sedeNombre', label: 'Sede' },
    { key: 'activa', label: 'Activa', kind: 'bool' },
  ];
  series: Api.SerieComprobanteResponseDTO[] = [];
  sedes: SelectOption[] = [];
  cargando = false;
  guardando = false;
  pushActivo = false;
  pushTrabajando = false;
  private readonly sistema = inject(AvisosSistema);
  error: string | null = null;
  private readonly destroy$ = new Subject<void>();

  constructor(private readonly api: ConfiguracionApiService, private readonly lookup: LookupService, private readonly toast: ToastService, readonly marca: MarcaService) {}

  ngOnInit(): void {
    this.pushActivo = this.sistema.estaActivo();
    this.lookup.loadSedes().pipe(takeUntil(this.destroy$)).subscribe((rows) => (this.sedes = this.lookup.options(rows, (row) => (row as Api.SedeResponseDTO).nombre ?? 'Sede')));
    this.cargar();
  }

  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }
  cambiarTab(id: string): void { this.tab = id; this.error = null; }

  cargar(): void {
    this.cargando = true;
    this.api.GetApiV1ConfiguracionEmpresa().pipe(takeUntil(this.destroy$)).subscribe({
      next: (data) => {
        this.empresa.patchValue({ razonSocial: data.razonSocial ?? '', nombreComercial: data.nombreComercial ?? '', ruc: data.ruc ?? '', direccionFiscal: data.direccionFiscal ?? '', ubigeo: data.ubigeo ?? '', email: data.email ?? '', telefono: data.telefono ?? '' });
        this.marcaForm.patchValue({ nombreComercial: data.nombreComercial?.trim() || data.razonSocial?.trim() || 'POLICALUM' });
        this.marca.aplicar(data.nombreComercial, data.logoUrl);
        this.vistaLogo = this.marca.logoSrc();
        this.cargando = false;
      },
      error: (error: unknown) => { this.cargando = false; this.error = problemText(error); },
    });
    this.api.GetApiV1ConfiguracionParametros().pipe(takeUntil(this.destroy$)).subscribe({
      next: (data) => {
        this.parametros.patchValue({
          mesesHistoricosProyeccion: data.finanzas?.mesesHistoricosProyeccion ?? 6,
          mesesProyeccionDefault: data.finanzas?.mesesProyeccionDefault ?? 3,
          mesesProyeccionMax: data.finanzas?.mesesProyeccionMax ?? 12,
          minCaracteresJustificacion: data.inventario?.minCaracteresJustificacion ?? 10,
          umbralJustificacionAjuste: data.inventario?.umbralJustificacionAjuste ?? 0,
          maxFilasExportacion: data.reportes?.maxFilasExportacion ?? 5000,
          preformaMinutosDefault: data.ventas?.preformaMinutosDefault ?? 30,
          preformaMinutosMin: data.ventas?.preformaMinutosMin ?? 5,
          preformaMinutosMax: data.ventas?.preformaMinutosMax ?? 120,
          vigenciaCotizacionDias: data.ventas?.vigenciaCotizacionDias ?? 7,
          politicaDivision: data.rrhh?.politicaDivision ?? 'DIAS_30',
          tratamientoAusencias: data.rrhh?.tratamientoAusencias ?? 'NO_AFECTA',
        });
        // Un FormArray no se puede llenar con patchValue: se marca día por día.
        this.marcarDiasLaborables(data.rrhh?.diasLaborables);
      },
      error: (error: unknown) => this.toast.error(problemText(error)),
    });
    this.api.GetApiV1ConfiguracionSeries().pipe(takeUntil(this.destroy$)).subscribe({ next: (rows) => (this.series = rows ?? []), error: () => (this.series = []) });
  }

  /** Controles del FormArray de días laborables, en el orden de `diasSemana`. */
  get controlesDias(): FormArray {
    return this.parametros.controls.diasLaborables as FormArray;
  }

  private marcarDiasLaborables(dias: string[] | undefined): void {
    const elegidos = new Set((dias ?? []).map((d) => String(d).toUpperCase()));
    this.diasSemana.forEach((dia, i) => this.controlesDias.at(i).setValue(elegidos.has(dia), { emitEvent: false }));
  }

  private diasSeleccionados(): string[] {
    return this.diasSemana.filter((_dia, i) => this.controlesDias.at(i).value === true);
  }

  /**
   * DIAS_LABORABLES sin ningún día marcado es la única combinación que el backend rechaza a
   * nivel empresa: no hay un nivel inferior del cual heredar la máscara. Se bloquea acá en vez
   * de dejar que el usuario reciba un 400.
   */
  get politicaInvalida(): boolean {
    return this.parametros.controls.politicaDivision.value === 'DIAS_LABORABLES'
      && this.diasSeleccionados().length === 0;
  }

  elegirLogo(event: Event): void {
    const archivo = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.archivoLogo = archivo;
    if (!archivo) return;
    if (archivo.size > 2 * 1024 * 1024) {
      this.archivoLogo = null;
      this.toast.error('La imagen no puede superar 2 MB.');
      return;
    }
    const lector = new FileReader();
    lector.onload = () => { this.vistaLogo = String(lector.result); };
    lector.readAsDataURL(archivo);
  }

  guardarMarca(): void {
    this.marcaForm.markAllAsTouched();
    if (this.marcaForm.invalid || this.guardandoMarca) return;
    const nombre = this.marcaForm.controls.nombreComercial.value.trim();
    this.guardandoMarca = true;
    const publicar = (logoUrl: string | null) => this.marca.guardar(nombre, logoUrl).pipe(takeUntil(this.destroy$)).subscribe({
      next: (data) => {
        this.guardandoMarca = false;
        this.archivoLogo = null;
        this.marca.aplicar(data.nombreComercial, data.logoUrl);
        this.vistaLogo = this.marca.logoSrc();
        this.empresa.controls.nombreComercial.setValue(data.nombreComercial ?? '');
        this.toast.success('Marca actualizada. Si el sitio ya tiene su propio nombre, en Ajustes del sitio web puedes aceptar este.');
      },
      error: (error: unknown) => { this.guardandoMarca = false; this.toast.error(problemText(error)); },
    });
    if (!this.archivoLogo) {
      publicar(null);
      return;
    }
    this.marca.subirLogo(this.archivoLogo).pipe(takeUntil(this.destroy$)).subscribe({
      next: (respuesta) => publicar(respuesta.ruta),
      error: (error: unknown) => { this.guardandoMarca = false; this.toast.error(problemText(error)); },
    });
  }

  guardarEmpresa(): void {
    this.empresa.markAllAsTouched();
    if (this.empresa.invalid) {
      this.toast.error('Revisa los campos marcados antes de guardar.');
      return;
    }
    const value = this.empresa.getRawValue();
    const body: Api.EmpresaRequestDTO = {
      razonSocial: value.razonSocial.trim(), ruc: value.ruc.trim(), direccionFiscal: value.direccionFiscal.trim(), ubigeo: value.ubigeo.trim(),
      nombreComercial: value.nombreComercial.trim() || undefined, email: value.email.trim() || undefined, telefono: value.telefono.trim() || undefined,
    };
    this.guardando = true;
    this.api.PutApiV1ConfiguracionEmpresa({}, body).pipe(takeUntil(this.destroy$)).subscribe({
      next: (data) => {
        this.guardando = false;
        this.empresa.patchValue({
          razonSocial: data.razonSocial ?? '',
          nombreComercial: data.nombreComercial ?? '',
          ruc: data.ruc ?? '',
          direccionFiscal: data.direccionFiscal ?? '',
          ubigeo: data.ubigeo ?? '',
          email: data.email ?? '',
          telefono: data.telefono ?? '',
        });
        this.marca.aplicar(data.nombreComercial, data.logoUrl);
        this.marcaForm.controls.nombreComercial.setValue(data.nombreComercial ?? 'POLICALUM');
        this.toast.success('Empresa guardada. El sitio web no cambia solo: allí puedes aceptar estos datos.');
      },
      error: (error: unknown) => { this.guardando = false; applyServerErrors(this.empresa, error); this.toast.error(problemText(error)); },
    });
  }

  guardarParametros(): void {
    this.parametros.markAllAsTouched();
    if (this.parametros.invalid) return;
    const value = this.parametros.getRawValue();
    const body: Api.ParametrosRequestDTO = {
      finanzas: { mesesHistoricosProyeccion: Number(value.mesesHistoricosProyeccion), mesesProyeccionDefault: Number(value.mesesProyeccionDefault), mesesProyeccionMax: Number(value.mesesProyeccionMax) },
      inventario: { minCaracteresJustificacion: Number(value.minCaracteresJustificacion), umbralJustificacionAjuste: Number(value.umbralJustificacionAjuste) },
      reportes: { maxFilasExportacion: Number(value.maxFilasExportacion) },
      ventas: { preformaMinutosDefault: Number(value.preformaMinutosDefault), preformaMinutosMin: Number(value.preformaMinutosMin), preformaMinutosMax: Number(value.preformaMinutosMax), vigenciaCotizacionDias: Number(value.vigenciaCotizacionDias) },
      rrhh: {
        politicaDivision: value.politicaDivision,
        diasLaborables: this.diasSeleccionados(),
        tratamientoAusencias: value.tratamientoAusencias,
      },
    };
    this.guardando = true;
    this.api.PutApiV1ConfiguracionParametros({}, body).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => { this.guardando = false; this.toast.success('Parámetros actualizados.'); },
      error: (error: unknown) => { this.guardando = false; this.toast.error(problemText(error)); },
    });
  }

  agregarSerie(): void {
    this.serie.markAllAsTouched();
    if (this.serie.invalid) return;
    const value = this.serie.getRawValue();
    const sede = this.sedes.find((item) => item.value === value.sedeId);
    this.series = [...this.series, { serie: value.serie.toUpperCase(), tipoComprobante: value.tipoComprobante, sedeId: value.sedeId, sedeNombre: sede?.label, activa: value.activa }];
    this.serie.reset({ sedeId: '', serie: '', tipoComprobante: 'BOLETA', activa: true });
  }

  quitarSerie(row: unknown): void {
    const item = row as Api.SerieComprobanteResponseDTO;
    this.series = this.series.filter((serie) => !(serie.serie === item.serie && serie.tipoComprobante === item.tipoComprobante && serie.sedeId === item.sedeId));
  }

  guardarSeries(): void {
    const body: Api.SeriesRequestDTO = {
      series: this.series.filter((serie) => serie.sedeId && serie.serie && serie.tipoComprobante).map((serie) => ({
        sedeId: serie.sedeId ?? '',
        serie: serie.serie ?? '',
        tipoComprobante: serie.tipoComprobante ?? 'BOLETA',
        activa: serie.activa ?? true,
      })),
    };
    this.guardando = true;
    this.api.PutApiV1ConfiguracionSeries({}, body).pipe(takeUntil(this.destroy$)).subscribe({
      next: (rows) => { this.guardando = false; this.series = rows ?? []; this.toast.success('Series actualizadas.'); },
      error: (error: unknown) => { this.guardando = false; this.toast.error(problemText(error)); },
    });
  }

  errorEmpresa(nombre: 'razonSocial' | 'ruc' | 'direccionFiscal' | 'ubigeo' | 'email'): string | null {
    return fieldError(this.empresa.controls[nombre], { pattern: nombre === 'ruc' ? 'El RUC tiene 11 dígitos.' : 'El ubigeo tiene 6 dígitos.' });
  }

  errorSerie(): string | null { return fieldError(this.serie.controls.serie, { pattern: 'La serie tiene 4 letras o números.' }); }

  async alternarPush(): Promise<void> {
    this.pushTrabajando = true;
    try {
      if (this.pushActivo) {
        await this.sistema.apagar();
        this.pushActivo = false;
        this.toast.success('Este dispositivo ya no recibe notificaciones.');
        return;
      }
      const resultado = await this.sistema.pedir();
      if (resultado === 'ok') {
        this.pushActivo = true;
        this.toast.success('Este dispositivo recibirá los avisos del sistema.');
        return;
      }
      if (resultado === 'inseguro') {
        this.toast.error('El celular y el televisor necesitan abrir el ERP con https para mostrar avisos del sistema.');
        return;
      }
      this.toast.error(resultado === 'no' ? 'Este navegador no puede recibir notificaciones.' : 'El navegador no dio permiso para las notificaciones.');
    } catch {
      this.toast.error('No se pudo cambiar las notificaciones de este dispositivo.');
    } finally {
      this.pushTrabajando = false;
    }
  }
}

export const CONFIGURACION_ROUTES: Routes = [{
  path: '',
  component: ConfiguracionPageComponent,
  canActivate: [RoleGuard],
  title: 'Configuración',
  data: { expectedRoles: ['ROLE_ADMIN'], section: 'Configuración', breadcrumb: 'Parámetros' },
}];
