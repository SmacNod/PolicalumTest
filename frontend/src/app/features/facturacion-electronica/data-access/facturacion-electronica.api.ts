import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { OMITIR_FILTRO_SEDE } from '../../../core/interceptors/sede.interceptor';

export type EstadoFiscal = 'INCIERTO' | 'ACEPTADO' | 'CON_OBSERVACION' | 'RECHAZADO';
export type EvidenciaFiscal = 'pdf' | 'xml' | 'cdr';

export interface ComprobanteSunat {
  id: string;
  ventaId: string;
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
  codigoResultado: string | null;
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
  ventas: Array<{ id: string; referencia: string; tipo: string; monto: number }>;
}

@Injectable({ providedIn: 'root' })
export class FacturacionElectronicaApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl.replace(/\/+$/, '') + '/api/v1/facturacion-electronica';

  panel(sedeId = '') {
    return this.http.get<FacturacionElectronicaPanel>(this.base + '/panel', {
      params: sedeId ? { sedeId } : {},
      context: new HttpContext().set(OMITIR_FILTRO_SEDE, true),
    });
  }

  emitir(ventaId: string) {
    return this.http.post<ComprobanteSunat>(this.base + '/emitir', { ventaId });
  }

  consultar(id: string) {
    return this.http.post<ComprobanteSunat>(this.base + '/' + encodeURIComponent(id) + '/consultar', {});
  }

  evidencia(id: string, formato: EvidenciaFiscal) {
    return this.http.get(this.base + '/' + encodeURIComponent(id) + '/evidencias/' + formato, { responseType: 'blob', observe: 'response' });
  }
}
