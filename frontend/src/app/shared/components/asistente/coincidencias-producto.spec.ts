import { describe, it, expect } from 'vitest';
import { ordenarCoincidencias, terminosProducto } from './coincidencias-producto';
describe('coincidencias de productos', () => {
  it('prioriza tipo, material y color y excluye colores distintos', () => {
    const lista = [{id:'1',nombre:'Plancha policarbonato bronce 6 mm'}, {id:'2',nombre:'Tapa policarbonato bronce 6 mm'}, {id:'3',nombre:'Plancha policarbonato azul 6 mm'}];
    expect(ordenarCoincidencias('plancha de policarbonato bronce 6 mm', lista).map(p=>p.id)).toEqual(['1']);
    expect(terminosProducto('tapas de aluminio para plancha')).toEqual(['tapa','aluminio','plancha']);
  });
  it('descarta medidas incompatibles cuando ambas se especifican', () => {
    expect(ordenarCoincidencias('plancha policarbonato 6 mm', [{id:'1',nombre:'Plancha policarbonato 8 mm'}])).toEqual([]);
  });
});
