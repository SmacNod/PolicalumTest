// src/app/guards/role.guard.ts
import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { TokenService } from '../services/token.service';
import { map, Observable } from 'rxjs';
import { RoleAccessService } from '../shared/services/role-access.service';

@Injectable({
  providedIn: 'root',
})
export class RoleGuard implements CanActivate {
  constructor(
    private readonly tokenService: TokenService,
    private readonly router: Router,
    private readonly acceso: RoleAccessService,
  ) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | UrlTree | Observable<boolean | UrlTree> {
    const expectedRoles = (route.data?.['expectedRoles'] as string[] | undefined) ?? null;
    const userRol = this.tokenService.getRol();

    // 1. Sin sesión → login
    if (!userRol) {
      void this.router.navigate(['/login']);
      return false;
    }

    // 2. Ruta sin roles definidos → solo auth necesaria
    if (!expectedRoles || expectedRoles.length === 0) {
      return true;
    }

    // 3. Rol permitido
    if (expectedRoles.includes(userRol)) {
      if (userRol === 'ROLE_ADMIN' || !expectedRoles.some((role) => role === 'ROLE_MULTIFUNCIONAL')) return true;
      return this.acceso.cargar().pipe(map(() => this.acceso.puedeVer(state.url)
        ? true
        : this.router.createUrlTree(['/error/permisos'], { queryParams: { denied: state.url } })));
    }

    // 4. Sin permiso → /error/permisos con la URL intentada
    void this.router.navigate(['/error/permisos'], {
      queryParams: { denied: state.url },
    });
    return false;
  }
}