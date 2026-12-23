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

  cotizar(cuerpo: unknown, token: string): Observable<CotizacionCreada> {
    return this.http.post<CotizacionCreada>(`${this.base}/cotizaciones`, cuerpo, {
      headers: { 'X-Customer-Token': token },
    });
  }

  pdfCotizacion(id: string, token: string): Observable<Blob> {
    return this.http.get(`${this.base}/cotizaciones/${id}/pdf`, {
      headers: { 'X-Customer-Token': token }, responseType: 'blob',
    });
  }

  pedidoWhatsapp(cuerpo: { website?: string; lineas: Array<{ productoId: string; fraccionId?: string | null; cantidad: number }> }, token: string): Observable<string> {
    return this.http.post(`${this.base}/pedidos-whatsapp`, cuerpo, { responseType: 'text', headers: { 'X-Customer-Token': token } });
  }

  crearPedido(cuerpo: unknown, token: string): Observable<import('./models').PedidoWeb> {
    return this.http.post<import('./models').PedidoWeb>(`${this.base}/pedidos`, cuerpo, {
      headers: { 'X-Customer-Token': token },
    });
  }

  iniciarIzipay(pedidoId: string, token: string, datos: Record<string, string>): Observable<{
    pedidoId: string; transactionId: string; checkoutScript: string;
    authorization: string; keyRsa: string; config: Record<string, unknown>;
  }> {
    return this.http.post<{
      pedidoId: string; transactionId: string; checkoutScript: string;
      authorization: string; keyRsa: string; config: Record<string, unknown>;
    }>(`${this.base}/pagos/izipay/${pedidoId}/iniciar`, datos, {
      headers: { 'X-Customer-Token': token },
    });
  }

  confirmarRespuestaIzipay(transactionId: string, respuesta: unknown): Observable<void> {
    return this.http.post<void>(`${this.base}/pagos/izipay/webhook`, respuesta, {
      headers: { transactionId },
    });
  }

  consultarIzipay(pedidoId: string, token: string): Observable<{ estadoPago: string }> {
    return this.http.post<{ estadoPago: string }>(`${this.base}/pagos/izipay/${pedidoId}/consultar`, {}, {
      headers: { 'X-Customer-Token': token },
    });
  }

  pedidoCliente(pedidoId: string, token: string): Observable<import('./models').PedidoWeb> {
    return this.http.get<import('./models').PedidoWeb>(`${this.base}/pedidos/${pedidoId}`, {
      headers: { 'X-Customer-Token': token },
    });
  }

  pedidosCliente(token: string): Observable<import('./models').PedidoWeb[]> {
    return this.http.get<import('./models').PedidoWeb[]>(`${this.base}/pedidos`, {
      headers: { 'X-Customer-Token': token },
    });
  }

  pedidoDesdeCotizacion(cotizacionId: string, cuerpo: unknown, token: string): Observable<import('./models').PedidoWeb> {
    return this.http.post<import('./models').PedidoWeb>(`${this.base}/pedidos/desde-cotizacion/${cotizacionId}`, cuerpo, {
      headers: { 'X-Customer-Token': token },
    });
  }

  cotizacionesCliente(token: string): Observable<Array<{
    id: string; estado: string; total: number; fechaVigencia?: string; createdAt: string; canal?: string;
  }>> {
    return this.http.get<Array<{
      id: string; estado: string; total: number; fechaVigencia?: string; createdAt: string; canal?: string;
    }>>(`${this.base}/cuenta/cotizaciones`, { headers: { 'X-Customer-Token': token } });
  }

  aceptarCotizacion(id: string, token: string) {
    return this.http.post(`${this.base}/cuenta/cotizaciones/${id}/aceptar`, {}, {
      headers: { 'X-Customer-Token': token },
    });
  }

  calcularCobertura(productoId: string, largoMm: number, anchoMm: number, areas: number) {
    return this.http.get<import('./models').CoberturaResponse>(`${this.base}/calculadora-cobertura`, {
      params: { productoId, largoMm: String(largoMm), anchoMm: String(anchoMm), areas: String(areas) },
    });
  }

  contacto(cuerpo: unknown, token: string): Observable<ContactoCreado> {
    return this.http.post<ContactoCreado>(`${this.base}/contacto`, cuerpo, { headers: { 'X-Customer-Token': token } });
  }

  leerChat(clave: string, token: string): Observable<HiloPublico> {
    return this.http.get<HiloPublico>(`${this.base}/chat/${clave}`, { headers: { 'X-Customer-Token': token } });
  }

  enviarChat(cuerpo: { clave?: string; nombre: string; correo: string; telefono?: string; empresa?: string; texto: string; dispositivo?: string }, token: string): Observable<HiloPublico> {
    return this.http.post<HiloPublico>(`${this.base}/chat`, cuerpo, { headers: { 'X-Customer-Token': token } });
  }

  coincidencias(correo: string, telefono: string, dispositivoId: string, token: string): Observable<{ encontrada: boolean; mismoDispositivo: boolean; nombre?: string; referencia?: string }> {
    const params = new HttpParams().set('correo', correo).set('telefono', telefono).set('dispositivo', dispositivoId);
    return this.http.get<{ encontrada: boolean; mismoDispositivo: boolean; nombre?: string; referencia?: string }>(`${this.base}/chat-coincidencias`, {
      params, headers: { 'X-Customer-Token': token },
    });
  }

  continuarChat(cuerpo: { referencia: string; correo: string; telefono?: string; dispositivo?: string }, token: string): Observable<{ clave: string }> {
    return this.http.post<{ clave: string }>(`${this.base}/chat-continuar`, cuerpo, { headers: { 'X-Customer-Token': token } });
  }

  leerChatCliente(clave: string, token: string): Observable<string> {
    return this.http.post(`${this.base}/chat/${clave}/leido`, {}, { responseType: 'text', headers: { 'X-Customer-Token': token } });
  }

  presenciaChat(clave: string, activo: boolean, token: string): Observable<string> {
    return this.http.post(`${this.base}/chat/${clave}/escribiendo`, { activo }, { responseType: 'text', headers: { 'X-Customer-Token': token } });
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
