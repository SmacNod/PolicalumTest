import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Observable, Subject, finalize, takeUntil } from 'rxjs';
import { PenPipe } from '../../../shared/pipes/format.pipes';
import { problemText } from '../../../shared/utils/feedback';
import {
  ComprobanteSunat, ComprobanteLocal, EmisorSede, EstadoFiscal, EvidenciaFiscal, PlazoEmision,
  FacturacionElectronicaApiService, FacturacionElectronicaPanel, GuiaFiscalSolicitud,
} from '../data-access/facturacion-electronica.api';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-facturacion-sunat',
  standalone: true,
  imports: [CommonModule, RouterLink, PenPipe, FormsModule],
  templateUrl: './facturacion-sunat.component.html',
  styleUrls: ['./facturacion-sunat.component.css'],
})
export class FacturacionSunatComponent implements OnInit, OnChanges, OnDestroy {
  @Input() sedeId = '';
  @Input() operable = false;
  @Input() compacto = false;
  panel: FacturacionElectronicaPanel | null = null;
  sedes: EmisorSede[] = [];
  sedeActiva = '';
  ventaId = '';
  anticipoId = '';
  regularizacionId = '';
  motivoRegularizacion = '';
  notaId = '';
  guiaId = '';
  modalidadGuia: '01' | '02' = '02';
  fechaGuia = '';
  ubigeoPartida = '';
  ubigeoLlegada = '';
  pesoGuia: number | null = null;
  bultosGuia: number | null = null;
  transportista = { ruc: '', denominacion: '', registroMtc: '', autorizacion: '', entidadAutorizadora: '' };
  conductor = { dni: '', nombres: '', apellidos: '', licencia: '' };
  placa = '';
  readonly estados: Record<EstadoFiscal, string> = {
    ACEPTADO: 'Aceptado',
    CON_OBSERVACION: 'Con observaciones',
    RECHAZADO: 'Rechazado',
    INCIERTO: 'Por verificar',
  };
  error: string | null = null;
  resultado: string | null = null;
  cargando = false;
  ocupado = false;
  private iniciado = false;
  private readonly destroy$ = new Subject<void>();
  private readonly recarga$ = new Subject<void>();

  constructor(private readonly api: FacturacionElectronicaApiService) {}

  ngOnInit(): void { this.iniciado = true; this.cargar(); }
  ngOnChanges(): void { if (this.iniciado) this.cargar(); }
  ngOnDestroy(): void {
    this.recarga$.next();
    this.recarga$.complete();
    this.destroy$.next();
    this.destroy$.complete();
  }

  get historialVisible(): ComprobanteLocal[] {
    const historial = this.panel?.resumenLocal.historial ?? [];
    return this.compacto ? historial.slice(0, 3) : historial;
  }

  get ultimaFactura(): ComprobanteLocal | null {
    return this.panel?.resumenLocal.ultimaFactura ?? null;
  }

  get ultimaBoleta(): ComprobanteLocal | null {
    return this.panel?.resumenLocal.ultimaBoleta ?? null;
  }

  tipoEtiqueta(tipo: ComprobanteLocal['tipoComprobante']): string {
    return { FACTURA: 'Factura', BOLETA: 'Boleta', TICKET: 'Ticket' }[tipo];
  }

  estadoEtiqueta(estado: ComprobanteLocal['estadoRegistro']): string {
    return estado === 'ANULADO' ? 'Anulado' : 'Registro local';
  }

  montoClase(row: ComprobanteLocal): string {
    return row.estadoRegistro === 'ANULADO' ? 'monto-bad' : 'monto-ok';
  }

  seleccionarSede(sedeId: string): void {
    this.sedeActiva = sedeId;
    this.ventaId = '';
    this.anticipoId = '';
    this.regularizacionId = '';
    this.motivoRegularizacion = '';
    this.notaId = '';
    this.guiaId = '';
    this.resultado = null;
    this.cargar();
  }

  cargar(): void {
    const sede = this.sedeId || this.sedeActiva;
    this.recarga$.next();
    this.cargando = true;
    this.error = null;
    this.api.panel(sede).pipe(
      takeUntil(this.recarga$), takeUntil(this.destroy$), finalize(() => this.cargando = false),
    ).subscribe({
      next: panel => {
        if (!panel?.totales || !panel.resumenLocal || !Array.isArray(panel.historial)) {
          this.panel = null;
          this.error = 'No se pudo cargar el resumen de facturación. Vuelve a intentarlo.';
          return;
        }
        this.panel = panel;
        if (!sede) this.sedes = panel.emisores ?? [];
        if (!panel.ventas?.some(venta => venta.id === this.ventaId && !venta.requiereAnticipos && !this.plazoBloqueado(venta.plazo))) this.ventaId = '';
        if (!panel.anticipos?.some(anticipo => anticipo.id === this.anticipoId && !this.plazoBloqueado(anticipo.plazo))) this.anticipoId = '';
        if (!panel.notas?.some(nota => nota.id === this.notaId)) this.notaId = '';
        if (!panel.guias?.some(guia => guia.id === this.guiaId)) this.guiaId = '';
      },
      error: error => {
        this.panel = null;
        this.error = problemText(error);
      },
    });
  }

  emitir(): void {
    const venta = this.panel?.ventas.find(item => item.id === this.ventaId);
    if (this.operable && this.panel?.habilitada && venta && !venta.requiereAnticipos && !this.plazoBloqueado(venta.plazo) && !this.ocupado) {
      this.operacion(this.api.emitir(this.ventaId));
    }
  }

  emitirAnticipo(): void {
    const anticipo = this.panel?.anticipos?.find(item => item.id === this.anticipoId);
    if (this.operable && this.panel?.habilitada && anticipo && !this.plazoBloqueado(anticipo.plazo) && !this.ocupado) {
      this.operacion(this.api.emitirAnticipo(this.anticipoId));
    }
  }

  plazoBloqueado(plazo?: PlazoEmision): boolean {
    return !!plazo && plazo.estado !== 'EN_PLAZO';
  }

  get ventasVencidas() {
    return (this.panel?.ventas ?? []).filter(venta => venta.plazo?.estado === 'VENCIDO' && !venta.requiereAnticipos);
  }

  get anticiposVencidos() {
    return (this.panel?.anticipos ?? []).filter(anticipo => anticipo.plazo?.estado === 'VENCIDO');
  }

  regularizar(): void {
    const motivo = this.motivoRegularizacion.trim();
    if (!this.operable || !this.panel?.habilitada || !this.panel.puedeRegularizar || this.ocupado || !motivo || motivo.length > 500) return;
    const venta = this.ventasVencidas.find(item => 'VENTA:' + item.id === this.regularizacionId);
    const anticipo = this.anticiposVencidos.find(item => 'ANTICIPO:' + item.id === this.regularizacionId);
    if (venta) this.operacion(this.api.regularizarVenta(venta.id, motivo));
    else if (anticipo) this.operacion(this.api.regularizarAnticipo(anticipo.id, motivo));
  }

  etiquetaPlazo(plazo?: PlazoEmision): string {
    if (!plazo) return '';
    const etiquetas = { EN_PLAZO: 'Emitir hoy', VENCIDO: 'Vencido · requiere regularización', SIN_FECHA: 'Fecha fiscal sin confirmar', FECHA_FUTURA: 'Fecha fiscal futura' };
    return `${plazo.fechaOperacion ?? ''} · ${etiquetas[plazo.estado]}`;
  }

  emitirNota(): void {
    const nota = this.panel?.notas?.find(opcion => opcion.id === this.notaId);
    if (this.operable && this.panel?.habilitada && nota && !this.ocupado) {
      if (nota.tipo === 'DEVOLUCION_ANTICIPO') {
        this.operacion(this.api.emitirNotaAnticipo(nota.id));
      } else if (nota.ventaId && (nota.tipo === 'ANULACION_ANTICIPOS' || nota.tipo === 'DEVOLUCION_ANTICIPOS')) {
        this.ocupado = true;
        this.error = null;
        this.resultado = null;
        this.api.emitirCorreccionAnticipos(nota.ventaId, nota.tipo === 'DEVOLUCION_ANTICIPOS' ? nota.id : null)
          .pipe(takeUntil(this.destroy$), finalize(() => this.ocupado = false)).subscribe({
            next: correccion => {
              const estado = correccion.completada ? 'Corrección completa' : 'Corrección pendiente de verificación';
              this.resultado = `${estado} · S/ ${correccion.montoAceptado.toFixed(2)} de S/ ${correccion.monto.toFixed(2)} · ${correccion.documentos.map(d => d.referencia).join(', ')}`;
              this.cargar();
            },
            error: (error: unknown) => this.error = problemText(error),
          });
      } else if (nota.ventaId) {
        this.operacion(this.api.emitirNota(nota.ventaId, nota.tipo === 'DEVOLUCION' ? nota.id : null));
      }
    }
  }

  get guiaValida(): boolean {
    if (!this.guiaId || !this.fechaGuia || !/^\d{6}$/.test(this.ubigeoPartida)
        || !/^\d{6}$/.test(this.ubigeoLlegada) || !this.pesoGuia || this.pesoGuia <= 0
        || !this.bultosGuia || !Number.isInteger(this.bultosGuia) || this.bultosGuia <= 0) return false;
    return this.modalidadGuia === '01'
      ? /^\d{11}$/.test(this.transportista.ruc) && !!this.transportista.denominacion.trim()
      : /^\d{8}$/.test(this.conductor.dni) && !!this.conductor.nombres.trim()
        && !!this.conductor.apellidos.trim() && !!this.conductor.licencia.trim() && !!this.placa.trim();
  }

  emitirGuia(): void {
    if (!this.operable || !this.panel?.habilitada || this.ocupado || !this.guiaValida
        || this.pesoGuia === null || this.bultosGuia === null) return;
    const solicitud: GuiaFiscalSolicitud = {
      despachoId: this.guiaId, modalidad: this.modalidadGuia, fecha: this.fechaGuia,
      ubigeoPartida: this.ubigeoPartida, ubigeoLlegada: this.ubigeoLlegada,
      peso: this.pesoGuia, bultos: this.bultosGuia,
      transportista: this.modalidadGuia === '01' ? this.transportista : null,
      conductor: this.modalidadGuia === '02' ? this.conductor : null, placa: this.modalidadGuia === '02' ? this.placa : null,
    };
    this.operacion(this.api.emitirGuia(solicitud));
  }

  consultar(row: ComprobanteSunat): void {
    if (this.operable && this.panel?.habilitada && !this.ocupado) this.operacion(this.api.consultar(row.id));
  }

  descargar(row: ComprobanteSunat, formato: EvidenciaFiscal): void {
    if (!this.operable || this.ocupado) return;
    this.ocupado = true;
    this.error = null;
    this.api.evidencia(row.id, formato).pipe(
      takeUntil(this.destroy$), finalize(() => this.ocupado = false),
    ).subscribe({
      next: respuesta => {
        if (!respuesta.body) return;
        const url = URL.createObjectURL(respuesta.body);
        const enlace = document.createElement('a');
        enlace.href = url;
        const disposicion = respuesta.headers.get('Content-Disposition');
        const nombre = disposicion?.match(/filename="([^"]+)"/i)?.[1]
          ?? disposicion?.match(/filename=([^;]+)/i)?.[1];
        const extension = formato === 'cdr' && respuesta.body.type.includes('zip') ? 'zip' : formato === 'cdr' ? 'xml' : formato;
        enlace.download = nombre?.trim() || row.referencia + (formato === 'cdr' ? '-cdr' : '') + '.' + extension;
        enlace.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      error: (error: unknown) => this.error = problemText(error),
    });
  }

  private operacion(request: Observable<ComprobanteSunat>): void {
    this.ocupado = true;
    this.error = null;
    this.resultado = null;
    request.pipe(takeUntil(this.destroy$), finalize(() => this.ocupado = false)).subscribe({
      next: row => {
        this.resultado = row.referencia + ' · ' + row.mensaje;
        if (row.regularizacion) {
          this.regularizacionId = '';
          this.motivoRegularizacion = '';
        }
        this.cargar();
      },
      error: (error: unknown) => this.error = problemText(error),
    });
  }
}
