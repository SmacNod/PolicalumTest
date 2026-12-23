import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { catchError, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TokenService } from '../../services/token.service';

type Permisos = Record<string, unknown>;

const RUTAS: Array<{ pattern: RegExp; modulo: string; accion: string }> = [
  { pattern: /^\/ventas\/pos/, modulo: 'ventas', accion: 'crear' },
  { pattern: /^\/modules\/preformas/, modulo: 'preformas', accion: 'leer' },
  { pattern: /^\/modules\/turnos-caja/, modulo: 'caja', accion: 'leer' },
  { pattern: /^\/modules\/(ventas|pedidos-web)/, modulo: 'ventas', accion: 'leer' },
  { pattern: /^\/modules\/cotizaciones/, modulo: 'cotizaciones', accion: 'leer' },
  { pattern: /^\/modules\/devoluciones/, modulo: 'devoluciones', accion: 'leer' },
  { pattern: /^\/modules\/reembolsos/, modulo: 'devoluciones', accion: 'leer' },
  { pattern: /^\/modules\/clientes/, modulo: 'clientes', accion: 'leer' },
  { pattern: /^\/modules\/mensajes-web/, modulo: 'mensajes_web', accion: 'leer' },
  { pattern: /^\/modules\/(gestor-web|portafolio-web)/, modulo: 'sitio_web', accion: 'leer' },
  { pattern: /^\/modules\/productos/, modulo: 'productos', accion: 'leer' },
  { pattern: /^\/modules\/servicios/, modulo: 'servicios', accion: 'leer' },
  { pattern: /^\/modules\/categorias/, modulo: 'categorias', accion: 'leer' },
  { pattern: /^\/modules\/catalogo-fracciones/, modulo: 'fracciones', accion: 'leer' },
  { pattern: /^\/modules\/almacenes/, modulo: 'almacenes', accion: 'leer' },
  { pattern: /^\/modules\/(stock|kardex)/, modulo: 'inventario', accion: 'leer' },
  { pattern: /^\/modules\/despachos/, modulo: 'despachos', accion: 'leer' },
  { pattern: /^\/modules\/movilidades/, modulo: 'movilidades', accion: 'leer' },
  { pattern: /^\/modules\/compras/, modulo: 'compras', accion: 'leer' },
  { pattern: /^\/modules\/proveedores/, modulo: 'proveedores', accion: 'leer' },
  { pattern: /^\/modules\/(finanzas|cuentas-por-pagar)/, modulo: 'finanzas', accion: 'ver_reportes' },
  { pattern: /^\/modules\/facturacion-electronica/, modulo: 'facturacion-electronica', accion: 'leer' },
  { pattern: /^\/modules\/reportes/, modulo: 'reportes', accion: 'leer' },
  { pattern: /^\/modules\/rrhh/, modulo: 'rrhh', accion: 'ver_legajos' },
  { pattern: /^\/asistencias/, modulo: 'asistencia', accion: 'ver_mis_marcaciones' },
  { pattern: /^\/modules\/sedes/, modulo: 'sedes', accion: 'leer' },
  { pattern: /^\/modules\/users/, modulo: 'usuarios', accion: 'leer' },
  { pattern: /^\/modules\/configuracion/, modulo: 'sitio_web', accion: 'configurar' },
];

@Injectable({ providedIn: 'root' })
export class RoleAccessService {
  private readonly http = inject(HttpClient);
  private readonly tokens = inject(TokenService);
  readonly permisos = signal<Permisos>({});
  readonly cargado = signal(false);
  readonly revisiones = computed(() => this.cargado() ? this.permisos() : {});

  cargar() {
    if (this.tokens.isAdmin()) {
      this.cargado.set(true);
      return of({});
    }
    return this.http.get<Permisos>(`${environment.apiUrl}/api/v1/permisos/mis-permisos`).pipe(
      catchError(() => of({})),
      tap((permisos) => {
        this.permisos.set(permisos ?? {});
        this.cargado.set(true);
      }),
    );
  }

  puedeVer(ruta: string): boolean {
    if (this.tokens.isAdmin() || this.rutaSiempreVisible(ruta)) return true;
    const regla = RUTAS.find(({ pattern }) => pattern.test(ruta));
    if (!regla) return true;
    if (regla.modulo === 'reportes') return this.tieneAlgunaVistaDeReportes();
    if (regla.modulo === 'facturacion-electronica') return this.permite('facturacion-electronica', 'leer')
      || this.permite('ventas', 'leer');
    return this.permite(regla.modulo, regla.accion);
  }

  permite(modulo: string, accion: string): boolean {
    if (this.tokens.isAdmin()) return true;
    const permiso = this.permisos()[modulo];
    if (permiso === true) return true;
    if (Array.isArray(permiso)) return permiso.includes(accion);
    return !!permiso && typeof permiso === 'object' && (permiso as Record<string, unknown>)[accion] === true;
  }

  private tieneAlgunaVistaDeReportes(): boolean {
    return this.permite('finanzas', 'ver_reportes')
      || this.permite('ventas', 'leer')
      || this.permite('inventario', 'leer')
      || this.permite('clientes', 'leer')
      || this.permite('proveedores', 'leer');
  }

  private rutaSiempreVisible(ruta: string): boolean {
    return ruta === '/inicio' || ruta === '/asistente' || ruta.startsWith('/modules/notificaciones');
  }
}
