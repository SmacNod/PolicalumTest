import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { CategoriaPublica, ContactoCreado, CotizacionCreada, EmpresaPublica, FormatoCotizacion, PaginaPublica, ProductoPublico, ProyectoPublico, SedePublica, ServicioPublico, VistaCotizacion } from './models';

@Injectable({ providedIn: 'root' })
export class PortalApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/api/v1/public`;

  empresa(): Observable<EmpresaPublica> {
    return this.http.get<EmpresaPublica>(`${this.base}/empresa`);
  }

  sedes(): Observable<SedePublica[]> {
    return this.http.get<SedePublica[]>(`${this.base}/sedes`);
  }

  categorias(): Observable<CategoriaPublica[]> {
    return this.http.get<CategoriaPublica[]>(`${this.base}/catalogo/categorias`);
  }

  ofertas(): Observable<ProductoPublico[]> {
    return this.http.get<ProductoPublico[]>(`${this.base}/catalogo/ofertas`);
  }

  servicios(): Observable<ServicioPublico[]> {
    return this.http.get<ServicioPublico[]>(`${this.base}/servicios`);
  }

  destacados(): Observable<ProductoPublico[]> {
    return this.http.get<ProductoPublico[]>(`${this.base}/catalogo/destacados`);
  }

  productos(filtro: { categoriaId?: string; q?: string; page?: number; size?: number; sort?: string }): Observable<PaginaPublica<ProductoPublico>> {
    let params = new HttpParams().set('size', String(filtro.size ?? 12)).set('page', String(filtro.page ?? 0));
    if (filtro.categoriaId) params = params.set('categoriaId', filtro.categoriaId);
    if (filtro.q) params = params.set('q', filtro.q);
    if (filtro.sort) params = params.set('sort', filtro.sort);
    const guardable = !filtro.q && !filtro.categoriaId && (filtro.page ?? 0) === 0;
    return this.http.get<PaginaPublica<ProductoPublico>>(`${this.base}/catalogo/productos`, { params }).pipe(
      tap((pagina) => {
        if (guardable) localStorage.setItem('policalum-catalogo', JSON.stringify(pagina));
      }),
      catchError((error: unknown) => {
        if (!guardable) return throwError(() => error);
        try {
          const crudo = localStorage.getItem('policalum-catalogo');
          if (!crudo) return throwError(() => error);
          const pagina = JSON.parse(crudo) as PaginaPublica<ProductoPublico>;
          return of({ ...pagina, enCache: true });
        } catch {
          return throwError(() => error);
        }
      }),
    );
  }

  catalogoPdf(): Observable<Blob> {
    return this.http.get(`${this.base}/catalogo/productos/pdf`, { responseType: 'blob' });
  }

  producto(id: string): Observable<ProductoPublico> {
    return this.http.get<ProductoPublico>(`${this.base}/catalogo/productos/${id}`);
  }

  portafolio(): Observable<ProyectoPublico[]> {
    return this.http.get<ProyectoPublico[]>(`${this.base}/portafolio`);
  }

  formatoCotizacion(): Observable<FormatoCotizacion> {
    return this.http.get<FormatoCotizacion>(`${this.base}/cotizaciones/formato`);
  }

  vistaCotizacion(cuerpo: unknown): Observable<VistaCotizacion> {
    return this.http.post<VistaCotizacion>(`${this.base}/cotizaciones/vista`, cuerpo);
  }

  cotizar(cuerpo: unknown): Observable<CotizacionCreada> {
    return this.http.post<CotizacionCreada>(`${this.base}/cotizaciones`, cuerpo);
  }

  pdfUrl(id: string): string {
    return `${this.base}/cotizaciones/${id}/pdf`;
  }

  pedidoWhatsapp(cuerpo: { website?: string; lineas: Array<{ productoId: string; fraccionId?: string | null; cantidad: number }> }): Observable<string> {
    return this.http.post(`${this.base}/pedidos-whatsapp`, cuerpo, { responseType: 'text' });
  }

  contacto(cuerpo: unknown): Observable<ContactoCreado> {
    return this.http.post<ContactoCreado>(`${this.base}/contacto`, cuerpo);
  }

  leerChat(clave: string): Observable<HiloPublico> {
    return this.http.get<HiloPublico>(`${this.base}/chat/${clave}`);
  }

  enviarChat(cuerpo: { clave?: string; nombre: string; correo: string; telefono?: string; empresa?: string; texto: string; dispositivo?: string }): Observable<HiloPublico> {
    return this.http.post<HiloPublico>(`${this.base}/chat`, cuerpo);
  }

  coincidencias(correo: string, telefono: string, dispositivoId: string): Observable<{ encontrada: boolean; mismoDispositivo: boolean; nombre?: string; referencia?: string }> {
    const params = new HttpParams().set('correo', correo).set('telefono', telefono).set('dispositivo', dispositivoId);
    return this.http.get<{ encontrada: boolean; mismoDispositivo: boolean; nombre?: string; referencia?: string }>(`${this.base}/chat-coincidencias`, { params });
  }

  continuarChat(cuerpo: { referencia: string; correo: string; telefono?: string; dispositivo?: string }): Observable<{ clave: string }> {
    return this.http.post<{ clave: string }>(`${this.base}/chat-continuar`, cuerpo);
  }

  leerChatCliente(clave: string): Observable<string> {
    return this.http.post(`${this.base}/chat/${clave}/leido`, {}, { responseType: 'text' });
  }

  presenciaChat(clave: string, activo: boolean): Observable<string> {
    return this.http.post(`${this.base}/chat/${clave}/escribiendo`, { activo }, { responseType: 'text' });
  }
}

export interface LineaChat {
  id: string;
  autor: 'CLIENTE' | 'EQUIPO';
  autorNombre?: string;
  texto: string;
  createdAt?: string;
}

export interface HiloPublico {
  id: string;
  clave: string;
  nombre: string;
  noLeidos: number;
  equipoEscribiendo: boolean;
  lineas: LineaChat[];
}

export function media(ruta?: string | null): string | null {
  if (!ruta) return null;
  if (/^https?:\/\//i.test(ruta)) {
    const url = new URL(ruta);
    const loopback = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
    const backend = environment.apiUrl ? new URL(environment.apiUrl) : null;
    const backendOrigin = backend !== null && url.hostname === backend.hostname && url.port === backend.port;
    const legacyLoopbackOrigin = loopback && url.port === '8080';
    if ((backendOrigin || legacyLoopbackOrigin) && url.pathname.startsWith('/api/v1/public/')) {
      return `${backend?.origin ?? ''}${url.pathname}${url.search}${url.hash}`;
    }
    return ruta;
  }
  return `${environment.apiUrl}${ruta}`;
}

const dinero = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' });

export function pen(valor: number | null | undefined): string {
  return dinero.format(Number(valor ?? 0));
}

export function ritmoObra(indice: number): string {
  return ['hero', 'lado', 'media', 'alta', 'baja', 'ancha'][indice % 6];
}

export function cortePalabras(texto: string | null | undefined, tope = 22): string {
  const palabras = (texto || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (palabras.length <= tope) return palabras.join(' ');
  return `${palabras.slice(0, tope).join(' ')}…`;
}

export function mensajeError(error: unknown): string {
  const fallo = error as { status?: number; error?: { message?: string } };
  if (fallo?.status === 0) return 'No hay conexión con el ERP. Inténtalo nuevamente más tarde.';
  return fallo?.error?.message || 'No se pudo completar la solicitud. Intenta de nuevo.';
}
