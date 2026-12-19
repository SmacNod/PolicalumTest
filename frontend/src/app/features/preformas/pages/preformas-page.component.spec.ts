import { describe, expect, it, vi } from 'vitest';
import { PreformasPageComponent } from './preformas-page.component';

describe('PreformasPageComponent', () => {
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
