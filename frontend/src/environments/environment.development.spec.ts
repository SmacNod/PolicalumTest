import { describe, expect, it } from 'vitest';
import { environment } from './environment.development';

describe('Development portal destination', () => {
  it('points to the companion sitio_web Angular app on its configured development port', () => {
    expect(environment.sitioWebUrl).toBe('http://localhost:4201');
  });
  it('uses the local backend during development', () => {
    expect(environment.apiUrl).toBe('http://localhost:8080');
  });
});
