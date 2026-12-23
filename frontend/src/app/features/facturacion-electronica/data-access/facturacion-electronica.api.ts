import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { OMITIR_FILTRO_SEDE } from '../../../core/interceptors/sede.interceptor';

export type EstadoFiscal = 'INCIERTO' | 'ACEPTADO' | 'CON_OBSERVACION' | 'RECHAZADO';
export type EvidenciaFiscal = 'pdf' | 'xml' | 'cdr';

export interface PlazoEmision {
  fechaOperacion: string | null;
  estado: 'EN_PLAZO' | 'VENCIDO' | 'SIN_FECHA' | 'FECHA_FUTURA';
}

export interface ResumenDiarioLinea {
  documentoId: string;
  tipo: string;
  serie: string;
  correlativo: string;
  estado: EstadoFiscal;
  receptor: string | null;
  documento: string | null;
  neto: number;
  igv: number;
  montoFiscal: number;
  ambiente: string;
}

export interface EstadoFiscalPos {
  sedeId: string;
  ruc: string | null;
  ambiente: string | null;
  estado: 'SIN_EMISOR' | 'NO_DISPONIBLE' | 'CONFIGURADO';
  mensaje: string;
}

export interface ComprobanteSunat {
  id: string;
  ventaId: string | null;
  pagoAnticipoId?: string | null;
  sedeId: string;
  ruc: string;
  tipo: string;
  referencia: string;
  estado: EstadoFiscal;
  mensaje: string;
  monto: number;
  evidencias: EvidenciaFiscal[];
  proveedor: string;
  idExterno: string | null;
  serie: string | null;
  correlativo: string | null;
  fechaEmision: string | null;
  fechaLimiteRemision?: string | null;
  codigoResultado: string | null;
  ambiente: 'SANDBOX' | 'PRODUCCION' | 'LEGADO';
  hashFiscal: string | null;
  regularizacion?: { fechaOperacion: string; periodoTributario: string; motivo: string; estadoContable: 'PENDIENTE' } | null;
}

export interface EmisorSede {
  sedeId: string;
  sede: string;
  ruc: string;
  razonSocial: string;
}

export interface ComprobanteLocal {
  serie: string | null;
  tipoComprobante: 'FACTURA' | 'BOLETA' | 'TICKET';
  fechaRegistro: string | null;
  estadoRegistro: 'LOCAL' | 'ANULADO';
  monto: number;
}

export interface ResumenLocal {
  historial: ComprobanteLocal[];
  ultimaFactura: ComprobanteLocal | null;
  ultimaBoleta: ComprobanteLocal | null;
}

export interface FacturacionElectronicaPanel {
  resumenLocal: ResumenLocal;
  habilitada: boolean;
  mensaje: string;
  emisores: EmisorSede[];
  totales: {
    facturas: number;
    boletas: number;
    aceptados: number;
    conObservacion: number;
    rechazados: number;
    inciertos: number;
  };
  historial: ComprobanteSunat[];
  ventas: Array<{ id: string; referencia: string; tipo: string; monto: number; requiereAnticipos?: boolean; plazo?: PlazoEmision }>;
  anticipos?: Array<{ id: string; referencia: string; tipo: string; monto: number; plazo?: PlazoEmision }>;
  notas: OperacionFiscalCandidata[];
  guias: OperacionFiscalCandidata[];
  bajasBoleta?: OperacionFiscalCandidata[];
  puedeRegularizar?: boolean;
  regularizacionesPendientes?: ComprobanteSunat[];
}

export interface OperacionFiscalCandidata {
  id: string;
  ventaId: string | null;
  referencia: string;
  tipo: 'ANULACION' | 'DEVOLUCION' | 'DESPACHO' | 'DEVOLUCION_ANTICIPO' | 'ANULACION_ANTICIPOS' | 'DEVOLUCION_ANTICIPOS' | 'BAJA_BOLETA' | 'BAJA_FACTURA';
  lineasGuia?: Array<{ detalleVentaId: string; nombre: string; presentacion: string | null; unidad: string; cantidadDisponible: number }>;
  requiereDestinatario?: boolean;
}

export interface CorreccionFiscal {
  monto: number;
  montoAceptado: number;
  completada: boolean;
  documentos: ComprobanteSunat[];
}

export interface GuiaFiscalSolicitud {
  despachoId: string;
  modalidad: '01' | '02';
  fecha: string;
  ubigeoPartida: string;
  ubigeoLlegada: string;
  peso: number;
  bultos: number;
  transportista: { ruc: string; denominacion: string; registroMtc: string; autorizacion: string; entidadAutorizadora: string } | null;
  conductor: { dni: string; nombres: string; apellidos: string; licencia: string } | null;
  placa: string | null;
  destinatario?: { nombre: string; tipoDocumento: 'DNI' | 'RUC'; documento: string };
  lineas?: Array<{ detalleVentaId: string; cantidad: number }>;
}

@Injectable({ providedIn: 'root' })
export class FacturacionElectronicaApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl.replace(/\/+$/, '') + '/api/v1/facturacion-electronica';

  estadoPos(sedeId: string) {
    return this.http.get<EstadoFiscalPos>(this.base + '/estado-pos', {
      params: { sedeId }, context: new HttpContext().set(OMITIR_FILTRO_SEDE, true),
    });
  }

  panel(sedeId = '') {
    return this.http.get<FacturacionElectronicaPanel>(this.base + '/panel', {
      params: sedeId ? { sedeId } : {},
      context: new HttpContext().set(OMITIR_FILTRO_SEDE, true),
    });
  }

  emitir(ventaId: string) {
    return this.http.post<ComprobanteSunat>(this.base + '/emitir', { ventaId });
  }

  emitirAnticipo(pagoId: string) {
    return this.http.post<ComprobanteSunat>(this.base + '/anticipos/emitir', { pagoId });
  }

  regularizarVenta(ventaId: string, motivo: string) {
    return this.http.post<ComprobanteSunat>(this.base + '/regularizar', { ventaId, motivo });
  }

  regularizarAnticipo(pagoId: string, motivo: string) {
    return this.http.post<ComprobanteSunat>(this.base + '/anticipos/regularizar', { pagoId, motivo });
  }

  emitirNotaAnticipo(pagoId: string) {
    return this.http.post<ComprobanteSunat>(this.base + '/anticipos/notas-credito/emitir', { pagoId });
  }

  emitirCorreccionAnticipos(ventaId: string, devolucionId: string | null) {
    return this.http.post<CorreccionFiscal>(this.base + '/correcciones-anticipos/emitir', { ventaId, devolucionId });
  }

  emitirNotaDebito(ventaOriginalId: string, ventaCargoId: string, motivo: string) {
    return this.http.post<ComprobanteSunat>(this.base + '/notas-debito/emitir', { ventaOriginalId, ventaCargoId, motivo });
  }

  resumenDiario(sedeId: string, fecha: string) {
    return this.http.get<ResumenDiarioLinea[]>(this.base + '/resumen-diario', {
      params: { sedeId, fecha }, context: new HttpContext().set(OMITIR_FILTRO_SEDE, true),
    });
  }

  emitirNota(ventaId: string, devolucionId: string | null) {
    return this.http.post<ComprobanteSunat>(this.base + '/notas-credito/emitir', { ventaId, devolucionId });
  }

  emitirBajaBoleta(ventaId: string, motivo: string, noOtorgada: boolean, factura = false) {
    return this.http.post<ComprobanteSunat>(this.base + (factura ? '/bajas-factura/emitir' : '/bajas-boleta/emitir'), { ventaId, motivo, noOtorgada });
  }

  emitirGuia(solicitud: GuiaFiscalSolicitud) {
    return this.http.post<ComprobanteSunat>(this.base + '/guias-remision/emitir', solicitud);
  }

  consultar(id: string) {
    return this.http.post<ComprobanteSunat>(this.base + '/' + encodeURIComponent(id) + '/consultar', {});
  }

  evidencia(id: string, formato: EvidenciaFiscal) {
    return this.http.get(this.base + '/' + encodeURIComponent(id) + '/evidencias/' + formato, { responseType: 'blob', observe: 'response' });
  }
}
