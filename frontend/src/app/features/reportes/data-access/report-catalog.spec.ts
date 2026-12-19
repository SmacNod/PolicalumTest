import { REPORT_CATALOG, filterReportCatalog } from './report-catalog';

describe('report catalog', () => {
  it('covers the requested report areas without duplicate identifiers', () => {
    const ids = REPORT_CATALOG.map((report) => report.id);

    expect(REPORT_CATALOG).toHaveLength(27);
    expect(new Set(ids).size).toBe(27);
    expect(new Set(REPORT_CATALOG.map((report) => report.area))).toEqual(new Set([
      'Área Comercial',
      'Área Financiera',
      'Área de Inventario y Logística',
      'Área de Abastecimiento',
      'Área de Talento Humano',
      'Área de Control y Auditoría',
    ]));
  });

  it('filters by searchable report text, area, and favorites together', () => {
    const result = filterReportCatalog(
      'arqueo',
      'Área Financiera',
      new Set(['caja-arqueos', 'rentabilidad']),
      true,
    );

    expect(result.map((report) => report.id)).toEqual(['caja-arqueos']);
    expect(filterReportCatalog('kardex', 'Todas', new Set(), false).map((report) => report.id))
      .toEqual(['kardex', 'movimientos-inventario']);
  });

  it('keeps moved inventory reports available to operational users without exposing admin reports', () => {
    const result = filterReportCatalog('', 'Todas', new Set(), false, 'ROLE_MULTIFUNCIONAL');

    expect(result.map((report) => report.id)).toEqual([
      'stock',
      'kardex',
      'movimientos-inventario',
      'stock-bajo',
      'despachos-movilidades',
    ]);
  });
});
