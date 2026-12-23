import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { catchError, Observable, of, shareReplay, tap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface SesionCliente {
  clienteId: string;
  nombre: string;
  email: string;
  documento: string | null;
  telefono: string | null;
  expiresAt: string | null;
}

@Injectable({ providedIn: 'root' })
export class ClienteCuentaService {
  private readonly http = inject(HttpClient);
  readonly sesion = signal<SesionCliente | null>(null);
  readonly activa = () => !!this.sesion();
  private cargandoSesion$?: Observable<SesionCliente | null>;

  login(cuerpo: { email: string; password: string }) {
    return this.http.post<SesionCliente>(`${environment.apiUrl}/api/v1/public/clientes/login`, cuerpo, { withCredentials: true })
      .pipe(tap((sesion) => this.sesion.set(sesion)));
  }

  registrar(cuerpo: unknown) {
    return this.http.post<SesionCliente>(`${environment.apiUrl}/api/v1/public/clientes/registro`, cuerpo, { withCredentials: true })
      .pipe(tap((sesion) => this.sesion.set(sesion)));
  }

  completarPerfil(cuerpo: { tipoDocumento: string; numeroDocumento: string; direccion?: string; telefono?: string }) {
    return this.http.put<SesionCliente>(`${environment.apiUrl}/api/v1/public/clientes/perfil`, cuerpo, { withCredentials: true })
      .pipe(tap((sesion) => this.sesion.set(sesion)));
  }

  recuperar(email: string) {
    return this.http.post(`${environment.apiUrl}/api/v1/public/clientes/recuperar`, { email }, { withCredentials: true });
  }

  restablecer(cuerpo: { token: string; password: string; confirmPassword: string }) {
    return this.http.post(`${environment.apiUrl}/api/v1/public/clientes/restablecer`, cuerpo, { withCredentials: true });
  }

  salir(): void {
    this.http.post(`${environment.apiUrl}/api/v1/public/clientes/logout`, {}, { withCredentials: true })
      .subscribe({ error: () => undefined });
    this.sesion.set(null);
  }

  token(): string {
    return '';
  }

  restaurar(): Observable<SesionCliente | null> {
    if (this.sesion()) return of(this.sesion());
    this.cargandoSesion$ ??= this.http.get<SesionCliente>(
      `${environment.apiUrl}/api/v1/public/clientes/sesion`, { withCredentials: true })
      .pipe(
        tap((sesion) => this.sesion.set(sesion)),
        catchError(() => of(null)),
        shareReplay(1),
      );
    return this.cargandoSesion$;
  }
}
