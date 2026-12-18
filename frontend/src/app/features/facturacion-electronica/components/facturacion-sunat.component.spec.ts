import { describe, expect, it } from 'vitest';
import { FacturacionSunatComponent } from './facturacion-sunat.component';
import { ComprobanteSunat } from '../data-access/facturacion-electronica.api';

describe('FacturacionSunatComponent', () => {
  it('limita el resumen compacto a los tres comprobantes recientes', () => {
    const componente = Object.create(FacturacionSunatComponent.prototype) as FacturacionSunatComponent;
    componente.compacto = true;
    componente.panel = {
      historial: [
        { serie: 'F001-5' },
        { serie: 'F001-4' },
        { serie: 'F001-3' },
        { serie: 'F001-2' },
        { serie: 'F001-1' },
      ],
    };

    expect(componente.historialVisible.map(({ serie }) => serie)).toEqual(['F001-5', 'F001-4', 'F001-3']);
  });

  it('mantiene el historial completo fuera del resumen compacto', () => {
    const componente = Object.create(FacturacionSunatComponent.prototype) as FacturacionSunatComponent;
    componente.compacto = false;
    componente.panel = { historial: [{ serie: 'F001-2' }, { serie: 'F001-1' }] };

    expect(componente.historialVisible).toHaveLength(2);
  });

  it('identifies the most recent invoice and receipt by their registered types', () => {
    const componente = Object.create(FacturacionSunatComponent.prototype) as FacturacionSunatComponent;
    const historial: ComprobanteSunat[] = [
      { serie: 'T001-3', tipoComprobante: 'TICKET' },
      { serie: 'F001-2', tipoComprobante: 'FACTURA' },
      { serie: 'B001-4', tipoComprobante: 'BOLETA' },
      { serie: 'F001-1', tipoComprobante: 'FACTURA' },
    ];
    componente.panel = {
      historial,
    };

    expect(Reflect.get(componente, 'ultimaFactura')).toMatchObject({ serie: 'F001-2' });
    expect(Reflect.get(componente, 'ultimaBoleta')).toMatchObject({ serie: 'B001-4' });
  });

  it('distinguishes local pending receipts from SUNAT-accepted receipts', () => {
    const componente = Object.create(FacturacionSunatComponent.prototype) as FacturacionSunatComponent;
    componente.panel = { enlaceCodigo: 'PENDIENTE' };

    expect(componente.estadoEtiqueta('PENDIENTE')).toBe('Local · no enviado');
    expect(componente.estadoEtiqueta('ACEPTADO')).toBe('Aceptado');
  });
});
