import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BackendApiService, QueryMap } from '../../../core/api/backend-api.service';
import { ENDPOINT_BY_ID } from '../../../core/api/api-endpoints.generated';

export interface ComprobanteSunat {
  serie?: string;
  documentoCliente?: string;
  estadoCdr?: string;
  monto?: number;
  tipoComprobante?: 'BOLETA' | 'FACTURA' | 'TICKET';
  fechaRegistro?: string;
}

export interface FacturacionElectronicaPanel {
  ruc?: string;
  rucEmpresa20?: boolean;
  razonSocial?: string;
  enlaceCodigo?: string;
  enlaceMensaje?: string;
  boletas?: number;
  facturas?: number;
  notasCredito?: number;
  aceptados?: number;
  conObservacion?: number;
  rechazados?: number;
  historial?: ComprobanteSunat[];
  ultimaFactura?: ComprobanteSunat | null;
  ultimaBoleta?: ComprobanteSunat | null;
}

@Injectable({ providedIn: 'root' })
export class FacturacionElectronicaApiService {
  constructor(private readonly api: BackendApiService) {}

  panel(params: QueryMap = {}): Observable<FacturacionElectronicaPanel> {
    return this.api.execute<FacturacionElectronicaPanel>(ENDPOINT_BY_ID['GET_api_v1_facturacion_electronica_panel'], params, params);
  }

}
