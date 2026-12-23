import { describe, expect, it } from 'vitest';
import { FacturacionSunatComponent } from './facturacion-sunat.component';
import { hoyLima } from '../../../shared/utils/precio-oferta';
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

  it('valida las cantidades parciales disponibles y descarta selecciones de otro despacho', () => {
    const vista = componente([]);
    vista.panel!.guias = [
      { id: 'a', ventaId: 'venta', referencia: 'A', tipo: 'DESPACHO', lineasGuia: [
        { detalleVentaId: 'producto', nombre: 'Plancha', presentacion: null, unidad: 'NIU', cantidadDisponible: 2 },
      ] },
      { id: 'b', ventaId: 'venta', referencia: 'B', tipo: 'DESPACHO', requiereDestinatario: true, lineasGuia: [
        { detalleVentaId: 'producto', nombre: 'Plancha', presentacion: null, unidad: 'NIU', cantidadDisponible: 1 },
      ] },
    ];
    vista.fechaGuia = hoyLima();
    vista.ubigeoPartida = '130101';
    vista.ubigeoLlegada = '130101';
    vista.pesoGuia = 10;
    vista.bultosGuia = 1;
    vista.modalidadGuia = '01';
    vista.transportista = { ruc: '20000000001', denominacion: 'Agencia', registroMtc: '', autorizacion: '', entidadAutorizadora: '' };
    vista.seleccionarGuia('a');
    expect(vista.guiaValida).toBe(true);
    vista.cantidadesGuia['producto'] = 3;
    expect(vista.guiaValida).toBe(false);
    vista.cantidadesGuia['producto'] = 0;
    expect(vista.guiaValida).toBe(false);
    vista.seleccionarGuia('b');
    expect(vista.cantidadesGuia['producto']).toBe(1);
    expect(vista.guiaValida).toBe(false);
    vista.destinatario = { nombre: 'Cliente de prueba', tipoDocumento: 'DNI', documento: '12345678' };
    expect(vista.guiaValida).toBe(true);
    vista.destinatario.documento = '99999999';
    expect(vista.guiaValida).toBe(false);
  });

  it('advierte el formato de placa, licencia y fecha antes de habilitar una guía', () => {
    const vista = componente([]);
    vista.guiaId = 'despacho';
    vista.fechaGuia = hoyLima();
    vista.ubigeoPartida = vista.ubigeoLlegada = '130101';
    vista.pesoGuia = 12;
    vista.bultosGuia = 1;
    vista.modalidadGuia = '02';
    vista.conductor = { dni: '12345678', nombres: 'Ana', apellidos: 'Ruiz', licencia: 'si' };
    vista.placa = 'ugfd12123';
    expect(vista.guiaValida).toBe(false);
    expect(vista.guiaErrores.some(mensaje => mensaje.startsWith('Placa:'))).toBe(true);
    expect(vista.guiaErrores.some(mensaje => mensaje.startsWith('Licencia:'))).toBe(true);
    vista.conductor.licencia = 'Q12345678';
    for (const placa of ['ABC-123', 'A1B234', '1234-AB', 'ABC-1234']) {
      vista.placa = placa;
      expect(vista.guiaValida).toBe(true);
    }
    vista.fechaGuia = '2000-01-01';
    expect(vista.guiaValida).toBe(false);
  });
});
