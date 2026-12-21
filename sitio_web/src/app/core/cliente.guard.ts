import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ClienteCuentaService } from './cliente-cuenta.service';
import { map } from 'rxjs';

export const clienteGuard: CanActivateFn = (_route, state) => {
  const cuenta = inject(ClienteCuentaService);
  if (cuenta.activa()) return true;
  const router = inject(Router);
  return cuenta.restaurar().pipe(map((sesion) => sesion
    ? true
    : router.createUrlTree(['/cuenta'], { queryParams: { continuar: state.url } })));
};
