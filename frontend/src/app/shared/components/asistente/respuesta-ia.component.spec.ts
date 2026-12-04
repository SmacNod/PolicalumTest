import { RespuestaIaComponent } from './respuesta-ia.component';

describe('RespuestaIaComponent', () => {
  it('representa tablas Markdown como celdas y conserva el texto anterior y posterior', () => {
    const component = new RespuestaIaComponent();
    component.texto = 'Puedes pedirme:\n\n| Función | Ejemplo |\n|---|---|\n| **Stock** | Consulta por SKU |\n\n¿Algo más?';
    expect(component.bloques).toEqual([
      { tipo: 'texto', texto: 'Puedes pedirme:' },
      { tipo: 'tabla', cabecera: ['Función', 'Ejemplo'], filas: [['Stock', 'Consulta por SKU']] },
      { tipo: 'texto', texto: '¿Algo más?' },
    ]);
  });
  it('mantiene como texto normal una barra que no es una tabla', () => {
    const component = new RespuestaIaComponent();
    component.texto = 'El código es A | B';
    expect(component.bloques).toEqual([{ tipo: 'texto', texto: 'El código es A | B' }]);
  });
});
