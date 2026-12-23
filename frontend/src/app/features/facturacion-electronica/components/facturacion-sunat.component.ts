import { UbigeoSelectComponent } from '../../../shared/components/ubigeo-select/ubigeo-select.component';
import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Observable, Subject, finalize, takeUntil } from 'rxjs';
import { PenPipe } from '../../../shared/pipes/format.pipes';
import { problemText } from '../../../shared/utils/feedback';
import { AYUDA_PLACA, placaPeruValida, rucValido } from '../../../shared/utils/validators';
import { hoyLima } from '../../../shared/utils/precio-oferta';
import {
  ComprobanteSunat, ComprobanteLocal, EmisorSede, EstadoFiscal, EvidenciaFiscal, PlazoEmision,
  FacturacionElectronicaApiService, FacturacionElectronicaPanel, GuiaFiscalSolicitud, ResumenDiarioLinea,
} from '../data-access/facturacion-electronica.api';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-facturacion-sunat',
  standalone: true,
  imports: [UbigeoSelectComponent, CommonModule, RouterLink, PenPipe, FormsModule],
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
  debitoOriginal = '';
  debitoCargo = '';
  motivoDebito = '';
  fechaResumen = hoyLima();
  resumenDiario: ResumenDiarioLinea[] | null = null;
  consultandoResumen = false;

  get originalesDebito(): ComprobanteSunat[] {
    return (this.panel?.historial ?? []).filter(row => row.ventaId && ['FACTURA', 'BOLETA'].includes(row.tipo)
      && ['ACEPTADO', 'CON_OBSERVACION'].includes(row.estado));
  }

  emitirDebito(): void {
    if (!this.debitoOriginal || !this.debitoCargo || !this.motivoDebito.trim() || this.ocupado) return;
    this.operacion(this.api.emitirNotaDebito(this.debitoOriginal, this.debitoCargo, this.motivoDebito.trim()));
  }

  consultarResumen(): void {
    if (!this.sedeActiva || !this.fechaResumen || this.consultandoResumen) return;
    this.resumenDiario = null;
    this.consultandoResumen = true;
    this.error = null;
    this.api.resumenDiario(this.sedeActiva, this.fechaResumen).pipe(takeUntil(this.recarga$),
      takeUntil(this.destroy$), finalize(() => this.consultandoResumen = false)).subscribe({
      next: filas => this.resumenDiario = filas,
      error: error => this.error = problemText(error),
    });
  }
  bajaId = '';
  motivoBaja = '';
  boletaNoOtorgada = false;
  guiaId = '';
  cantidadesGuia: Record<string, number | null> = {};
  modalidadGuia: '01' | '02' = '02';
  fechaGuia = '';
  ubigeoPartida = '';
  ubigeoLlegada = '';
  pesoGuia: number | null = null;
  bultosGuia: number | null = null;
  transportista = { ruc: '', denominacion: '', registroMtc: '', autorizacion: '', entidadAutorizadora: '' };
  conductor = { dni: '', nombres: '', apellidos: '', licencia: '' };
  placa = '';
  readonly ayudaPlaca = AYUDA_PLACA;
  get fechaMinimaGuia(): string { return hoyLima(); }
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
    this.bajaId = '';
    this.motivoBaja = '';
    this.boletaNoOtorgada = false;
    this.guiaId = '';
    this.cantidadesGuia = {};
    this.resultado = null;
    this.cargar();
  }

  cargar(): void {
    this.resumenDiario = null;
    this.debitoOriginal = '';
    this.debitoCargo = '';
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
        if (!panel.bajasBoleta?.some(baja => baja.id === this.bajaId)) {
          this.bajaId = '';
          this.motivoBaja = '';
          this.boletaNoOtorgada = false;
        }
        if (!panel.guias?.some(guia => guia.id === this.guiaId)) this.seleccionarGuia('');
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

  emitirBajaBoleta(): void {
    const motivo = this.motivoBaja.trim();
    if (!this.operable || !this.panel?.habilitada || this.ocupado || !this.boletaNoOtorgada || !motivo || motivo.length > 500
        || !this.panel.bajasBoleta?.some(baja => baja.id === this.bajaId)) return;
    const factura = this.panel.bajasBoleta?.find(baja => baja.id === this.bajaId)?.tipo === 'BAJA_FACTURA';
    this.operacion(this.api.emitirBajaBoleta(this.bajaId, motivo, this.boletaNoOtorgada, factura));
  }

  get lineasGuia() {
    return this.panel?.guias?.find(guia => guia.id === this.guiaId)?.lineasGuia ?? [];
  }

  destinatario: NonNullable<GuiaFiscalSolicitud['destinatario']> = { nombre: '', tipoDocumento: 'DNI', documento: '' };

  get requiereDestinatario(): boolean {
    return !!this.panel?.guias?.find(guia => guia.id === this.guiaId)?.requiereDestinatario;
  }

  seleccionarGuia(id: string): void {
    this.guiaId = id;
    this.destinatario = { nombre: '', tipoDocumento: 'DNI', documento: '' };
    this.cantidadesGuia = Object.fromEntries(this.lineasGuia.map(linea => [linea.detalleVentaId, linea.cantidadDisponible]));
  }

  get guiaErrores(): string[] {
    const errores: string[] = [];
    if (!this.guiaId) return ['Selecciona el despacho que vas a trasladar.'];
    if (!this.fechaGuia || this.fechaGuia < this.fechaMinimaGuia) errores.push('Fecha de traslado: debe ser hoy o posterior (hora de Perú).');
    if (!/^\d{6}$/.test(this.ubigeoPartida)) errores.push('Ubigeo de partida: registra los 6 dígitos del distrito de origen.');
    if (!/^\d{6}$/.test(this.ubigeoLlegada)) errores.push('Ubigeo de llegada: registra los 6 dígitos del distrito de destino.');
    if (!this.pesoGuia || !Number.isFinite(this.pesoGuia) || this.pesoGuia <= 0) errores.push('Peso bruto: debe ser mayor que cero, en kilogramos.');
    if (!this.bultosGuia || !Number.isInteger(this.bultosGuia) || this.bultosGuia <= 0) errores.push('Bultos: ingresa un número entero mayor que cero.');
    if (this.requiereDestinatario && (!this.destinatario.nombre.trim()
        || (this.destinatario.tipoDocumento === 'DNI' ? !/^\d{8}$/.test(this.destinatario.documento) || this.destinatario.documento === '99999999'
          : !rucValido(this.destinatario.documento)))) errores.push('Destinatario: registra nombre o razón social y DNI de 8 dígitos o RUC válido de 11 dígitos.');
    if (this.lineasGuia.length && (!this.lineasGuia.some(linea => (this.cantidadesGuia[linea.detalleVentaId] ?? 0) > 0)
        || this.lineasGuia.some(linea => {
          const cantidad = this.cantidadesGuia[linea.detalleVentaId] ?? 0;
          return !Number.isFinite(cantidad) || cantidad < 0 || cantidad > linea.cantidadDisponible;
        }))) errores.push('Bienes: indica al menos una cantidad positiva sin exceder el saldo disponible.');
    if (this.modalidadGuia === '01') {
      if (!rucValido(this.transportista.ruc)) errores.push('RUC de la agencia: verifica los 11 dígitos y el dígito de control.');
      if (!this.transportista.denominacion.trim()) errores.push('Razón social: indica el nombre registrado de la agencia.');
    } else {
      if (!/^\d{8}$/.test(this.conductor.dni)) errores.push('DNI del conductor: exactamente 8 dígitos.');
      if (!this.conductor.nombres.trim() || !this.conductor.apellidos.trim()) errores.push('Conductor: completa nombres y apellidos.');
      if (!/^[A-Z0-9-]*\d[A-Z0-9-]*$/i.test(this.conductor.licencia.trim())) errores.push('Licencia: copia el número alfanumérico de la licencia (ejemplo Q12345678).');
      if (!placaPeruValida(this.placa)) errores.push('Placa: ' + this.ayudaPlaca);
    }
    return errores;
  }

  get guiaValida(): boolean { return this.guiaErrores.length === 0; }

  emitirGuia(): void {
    if (!this.operable || !this.panel?.habilitada || this.ocupado || !this.guiaValida
        || this.pesoGuia === null || this.bultosGuia === null) return;
    const solicitud: GuiaFiscalSolicitud = {
      despachoId: this.guiaId, modalidad: this.modalidadGuia, fecha: this.fechaGuia,
      ubigeoPartida: this.ubigeoPartida, ubigeoLlegada: this.ubigeoLlegada,
      peso: this.pesoGuia, bultos: this.bultosGuia,
      transportista: this.modalidadGuia === '01' ? this.transportista : null,
      conductor: this.modalidadGuia === '02' ? { ...this.conductor, licencia: this.conductor.licencia.trim().toUpperCase() } : null,
      placa: this.modalidadGuia === '02' ? this.placa.trim().toUpperCase().replace(/[- ]/g, '') : null,
      destinatario: this.requiereDestinatario ? this.destinatario : undefined,
      lineas: this.lineasGuia.length ? this.lineasGuia.map(linea => ({
        detalleVentaId: linea.detalleVentaId, cantidad: this.cantidadesGuia[linea.detalleVentaId] ?? 0,
      })).filter(linea => linea.cantidad > 0) : undefined,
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
