import { describe, expect, it } from 'vitest';
import { FacturacionSunatComponent } from './facturacion-sunat.component';
import { ComprobanteLocal, FacturacionElectronicaPanel } from '../data-access/facturacion-electronica.api';

function local(serie: string, tipoComprobante: ComprobanteLocal['tipoComprobante'] = 'FACTURA'): ComprobanteLocal {
  return { serie, tipoComprobante, fechaRegistro: null, estadoRegistro: 'LOCAL', monto: 10 };
}

function componente(historial: ComprobanteLocal[]): FacturacionSunatComponent {
  const resultado = Object.create(FacturacionSunatComponent.prototype) as FacturacionSunatComponent;
  resultado.panel = {
    resumenLocal: {
      historial,
      ultimaFactura: historial.find(row => row.tipoComprobante === 'FACTURA') ?? null,
      ultimaBoleta: historial.find(row => row.tipoComprobante === 'BOLETA') ?? null,
    },
  } as FacturacionElectronicaPanel;
  return resultado;
}

describe('FacturacionSunatComponent', () => {
  it('limita el resumen compacto a los tres comprobantes recientes', () => {
    const vista = componente(['F001-5', 'F001-4', 'F001-3', 'F001-2'].map(serie => local(serie)));
    vista.compacto = true;
    expect(vista.historialVisible.map(({ serie }) => serie)).toEqual(['F001-5', 'F001-4', 'F001-3']);
    vista.compacto = false;
    expect(vista.historialVisible).toHaveLength(4);
  });

  it('muestra los datos locales con su tipo y sin confirmación fiscal', () => {
    const vista = componente([local('T001-3', 'TICKET'), local('F001-2'), local('B001-4', 'BOLETA')]);
    expect(vista.ultimaFactura?.serie).toBe('F001-2');
    expect(vista.ultimaBoleta?.serie).toBe('B001-4');
    expect(vista.estadoEtiqueta('LOCAL')).toBe('Registro local');
  });
});
