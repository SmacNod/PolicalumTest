import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, Subject, finalize, takeUntil } from 'rxjs';
import { PenPipe } from '../../../shared/pipes/format.pipes';
import { problemText } from '../../../shared/utils/feedback';
import {
  ComprobanteSunat, ComprobanteLocal, EmisorSede, EscenarioFiscal, EstadoFiscal, EvidenciaFiscal,
  FacturacionElectronicaApiService, FacturacionElectronicaPanel,
} from '../data-access/facturacion-electronica.api';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-facturacion-sunat',
  standalone: true,
  imports: [CommonModule, RouterLink, PenPipe],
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
  escenario: EscenarioFiscal = 'ACEPTACION';
  readonly escenarios: Array<{ valor: EscenarioFiscal; etiqueta: string }> = [
    { valor: 'ACEPTACION', etiqueta: 'Aceptación' },
    { valor: 'OBSERVACION', etiqueta: 'Aceptación con observaciones' },
    { valor: 'RECHAZO', etiqueta: 'Rechazo' },
    { valor: 'RESPUESTA_PERDIDA', etiqueta: 'Pérdida de respuesta' },
  ];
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
    this.resultado = null;
    this.cargar();
  }

  seleccionarEscenario(valor: string): void {
    const escenario = this.escenarios.find(opcion => opcion.valor === valor);
    if (escenario) this.escenario = escenario.valor;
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
        this.panel = panel;
        if (!sede) this.sedes = panel.emisores ?? [];
        if (!panel.ventas?.some(venta => venta.id === this.ventaId)) this.ventaId = '';
      },
      error: error => {
        this.panel = null;
        this.error = problemText(error);
      },
    });
  }

  emitir(): void {
    if (this.operable && this.panel?.piloto && this.ventaId && !this.ocupado) {
      this.operacion(this.api.emitir(this.ventaId, this.escenario));
    }
  }

  consultar(row: ComprobanteSunat): void {
    if (this.operable && !this.ocupado) this.operacion(this.api.consultar(row.id));
  }

  descargar(row: ComprobanteSunat, formato: EvidenciaFiscal): void {
    if (!this.operable || this.ocupado) return;
    this.ocupado = true;
    this.error = null;
    this.api.evidencia(row.id, formato).pipe(
      takeUntil(this.destroy$), finalize(() => this.ocupado = false),
    ).subscribe({
      next: archivo => {
        const url = URL.createObjectURL(archivo);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = formato === 'cdr' ? row.referencia + '-cdr.xml' : row.referencia + '.' + formato;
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
        this.cargar();
      },
      error: (error: unknown) => this.error = problemText(error),
    });
  }
}
