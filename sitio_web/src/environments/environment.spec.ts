import { describe, expect, it } from 'vitest';
import { environment } from './environment';

describe('configuración de API del sitio público', () => {
  it('usa mock por defecto y no fija un host de producción', () => {
    expect(environment.apiMode).toBe('mock');
    expect(environment.apiUrl).toBe('');
  });
});
