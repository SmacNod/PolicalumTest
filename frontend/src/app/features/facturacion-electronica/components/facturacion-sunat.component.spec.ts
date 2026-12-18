import { describe, expect, it } from 'vitest';
import { FacturacionSunatComponent } from './facturacion-sunat.component';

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
});
