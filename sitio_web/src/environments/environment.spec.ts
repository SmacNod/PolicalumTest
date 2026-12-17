import { describe, expect, it } from 'vitest';
import { environment } from './environment';

describe('configuración de API del sitio público', () => {
  it('usa el mismo backend Render que el ERP en todos los entornos', () => {
    expect(environment.apiUrl).toBe('https://policalumtest.onrender.com');
  });
});
