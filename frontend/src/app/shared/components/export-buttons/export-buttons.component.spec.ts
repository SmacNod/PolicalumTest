import { exportStatusText } from './export-buttons.component';

describe('export status copy', () => {
  it('uses measured percentages and an explicit completed state', () => {
    expect(exportStatusText(null, 'pdf')).toBe('Generando PDF…');
    expect(exportStatusText(38, 'xlsx')).toBe('Descargando Excel 38 %');
    expect(exportStatusText(100, 'pdf')).toBe('PDF descargado');
  });
});
