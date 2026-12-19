import { HttpClient, HttpEventType, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, filter, map, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ExportProgressService } from './export-progress.service';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly exportProgress = inject(ExportProgressService);
  constructor(private readonly http: HttpClient) {}

  descargar(modulo: string, formato: 'pdf' | 'xlsx', filtros = ''): Observable<Blob> {
    const nombre = `${modulo}.${formato}`;
    this.exportProgress.begin(nombre);
    let params = new HttpParams().set('modulo', modulo).set('formato', formato);
    if (filtros) params = params.set('filtros', filtros);
    return this.http.get(`${environment.apiUrl}/api/v1/exportacion`, { params, responseType: 'blob' }).pipe(
      tap((blob) => {
        this.exportProgress.update(100);
        guardarBlob(blob, nombre);
        this.exportProgress.complete();
      }),
      catchError((error) => {
        this.exportProgress.fail();
        return throwError(() => error);
      }),
    );
  }

  descargarConProgreso(
    modulo: string,
    formato: 'pdf' | 'xlsx',
    filtros: string,
    progreso: (porcentaje: number | null) => void,
  ): Observable<Blob> {
    let params = new HttpParams().set('modulo', modulo).set('formato', formato);
    if (filtros) params = params.set('filtros', filtros);
    const nombre = `${modulo}.${formato}`;
    this.exportProgress.begin(nombre);
    return this.http.get(`${environment.apiUrl}/api/v1/exportacion`, {
      params,
      responseType: 'blob',
      observe: 'events',
      reportProgress: true,
    }).pipe(
      tap((event) => {
        if (event.type === HttpEventType.DownloadProgress) {
          const porcentaje = event.total ? Math.round((event.loaded / event.total) * 100) : null;
          progreso(porcentaje);
          this.exportProgress.update(porcentaje);
        }
      }),
      filter((event) => event.type === HttpEventType.Response),
      map((event) => event.body as Blob),
      tap((blob) => {
        guardarBlob(blob, nombre);
        this.exportProgress.complete();
      }),
      catchError((error) => {
        this.exportProgress.fail();
        return throwError(() => error);
      }),
    );
  }

  cotizacion(id: string, formato: 'pdf' | 'xlsx'): Observable<Blob> {
    const nombre = `cotizacion-${id.slice(0, 8)}.${formato}`;
    this.exportProgress.begin(nombre);
    return this.http.get(`${environment.apiUrl}/api/v1/cotizaciones/${id}/documento`, {
      params: { formato },
      responseType: 'blob',
      observe: 'events',
      reportProgress: true,
    }).pipe(
      tap((event) => {
        if (event.type === HttpEventType.DownloadProgress) {
          this.exportProgress.update(event.total ? Math.round((event.loaded / event.total) * 100) : null);
        }
      }),
      filter((event) => event.type === HttpEventType.Response),
      map((event) => event.body as Blob),
      tap((blob) => {
        guardarBlob(blob, nombre);
        this.exportProgress.complete();
      }),
      catchError((error) => {
        this.exportProgress.fail();
        return throwError(() => error);
      }),
    );
  }
}

export function guardarBlob(blob: Blob, nombre: string): void {
  const url = window.URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  window.setTimeout(() => window.URL.revokeObjectURL(url), 1500);
}
