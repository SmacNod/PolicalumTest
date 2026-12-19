import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { RoleAccessService } from './role-access.service';
import { TokenService } from '../../services/token.service';

describe('RoleAccessService', () => {
  it('recognizes only views enabled for the multifunctional role', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideRouter([])],
    });
    TestBed.inject(TokenService).setUser({
      id: 'user-1',
      nombre: 'Operador',
      email: 'operador@example.test',
      rol: 'ROLE_MULTIFUNCIONAL',
    });
    const acceso = TestBed.inject(RoleAccessService);
    acceso.permisos.set({
      ventas: { leer: true, crear: false },
      clientes: { leer: true },
      finanzas: { ver_reportes: false },
    });

    expect(acceso.puedeVer('/modules/ventas')).toBe(true);
    expect(acceso.puedeVer('/ventas/pos')).toBe(false);
    expect(acceso.puedeVer('/modules/clientes')).toBe(true);
    expect(acceso.puedeVer('/modules/finanzas')).toBe(false);
    expect(acceso.puedeVer('/modules/roles')).toBe(true);
  });
});
