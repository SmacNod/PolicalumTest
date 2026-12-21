import { describe, expect, it, vi } from 'vitest';
import { PreformasPageComponent } from './preformas-page.component';
import { FormBuilder } from '@angular/forms';
import { lineaProductoServicioOFraccion } from '../../../shared/utils/validators';

describe('PreformasPageComponent', () => {
  it('permite producto con su fracción e impide una fracción huérfana o mezclar servicio y producto', () => {
    const fb = new FormBuilder();
    const linea = fb.nonNullable.group({ productoId: '', servicioId: '', fraccionId: '' }, { validators: lineaProductoServicioOFraccion });
    expect(linea.invalid).toBe(true);
    linea.setValue({ productoId: 'producto', servicioId: '', fraccionId: 'fraccion' });
    expect(linea.valid).toBe(true);
    linea.setValue({ productoId: '', servicioId: '', fraccionId: 'fraccion' });
    expect(linea.invalid).toBe(true);
    linea.setValue({ productoId: 'producto', servicioId: 'servicio', fraccionId: '' });
    expect(linea.invalid).toBe(true);
    linea.setValue({ productoId: '', servicioId: 'servicio', fraccionId: '' });
    expect(linea.valid).toBe(true);
  });

  it('reanuda un borrador abierto en el POS', async () => {
    const navigate = vi.fn().mockResolvedValue(true);
    const component = Object.create(PreformasPageComponent.prototype) as PreformasPageComponent;
    Object.defineProperty(component, 'router', { value: { navigate } });

    await component.reanudarEnPos({ id: 'pre-001', estado: 'ABIERTA' });

    expect(navigate).toHaveBeenCalledWith(['/ventas/pos'], {
      queryParams: { preforma: 'pre-001' },
    });
  });
});
