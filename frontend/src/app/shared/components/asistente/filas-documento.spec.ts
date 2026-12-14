import { describe, it, expect } from 'vitest';
import { extraerFilasDocumento } from './filas-documento';

describe('extraerFilasDocumento', () => {
  it('extrae cada hoja de producto y conserva cantidades decimales', () => {
    const primera = extraerFilasDocumento('Cotización', [['Encabezado'], ['Ítem','Código','Descripción del Producto','Cantidad'], ['1','A','Plancha', '7.5']]);
    const segunda = extraerFilasDocumento('Materiales', [['Descripción del Material','Cantidad'], ['Perfil','3']]);
    expect([...primera, ...segunda]).toEqual([{hoja:'Cotización',nombre:'Plancha',sku:'A',cantidad:7.5},{hoja:'Materiales',nombre:'Perfil',cantidad:3}]);
  });
  it('no inventa valores para una cantidad ambigua ni interpreta una hoja de control', () => {
    expect(extraerFilasDocumento('Materiales',[['Descripción del Material','Cantidad'],['Plancha','2.25 / 2.75 (?)']])[0].cantidad).toBeNull();
    expect(extraerFilasDocumento('Control',[['Documento','Valor esperado'],['Cotización','5 productos']])).toEqual([]);
  });
});
