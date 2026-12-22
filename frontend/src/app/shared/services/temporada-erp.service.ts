import { HttpBackend, HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { environment } from '../../../environments/environment';

export interface TemporadaErp {
  id: string;
  nombre: string;
  fin: number;
  colores: { acento: string };
  perfiles: { ERP: number };
}
interface Respuesta { tema: TemporadaErp | null; servidor: number; proximoCambio: number | null; }
const CLAVE = 'policalum-erp-temporada-v1';

@Injectable({ providedIn: 'root' })
export class TemporadaErpService {
  private readonly http = new HttpClient(inject(HttpBackend));
  private readonly destroy = inject(DestroyRef);
  private readonly activa = signal<TemporadaErp | null>(null);
  readonly tema = this.activa.asReadonly();
  readonly acento = computed(() => this.tema()?.colores.acento ?? null);
  readonly intensidad = computed(() => Math.round(45 + (this.tema()?.perfiles.ERP ?? 0) * .55) + '%');
  private timer = 0;
  private expiracion = 0;
  private eventos?: EventSource;
  private cargando = false;
  private pendiente = false;

  constructor() {
    try {
      const cache = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as { datos: Respuesta; recibido: number } | null;
      if (cache) this.aplicar(cache.datos, Math.max(0, Date.now() - cache.recibido));
    } catch { /* El modo estándar queda activo si la copia no se puede leer. */ }
    this.actualizar();
    const intervalo = window.setInterval(this.alVolver, 60_000);
    window.addEventListener('online', this.alVolver);
    document.addEventListener('visibilitychange', this.alVolver);
    if (typeof EventSource !== 'undefined') {
      this.eventos = new EventSource(`${environment.apiUrl}/api/v1/public/cms/eventos`);
      this.eventos.addEventListener('cms', evento => {
        try {
          if (JSON.parse(evento.data).tipo === 'temporadas') this.alVolver();
        } catch { /* La actualización periódica sigue disponible. */ }
      });
    }
    this.destroy.onDestroy(() => {
      clearTimeout(this.timer);
      clearTimeout(this.expiracion);
      clearInterval(intervalo);
      window.removeEventListener('online', this.alVolver);
      document.removeEventListener('visibilitychange', this.alVolver);
      this.eventos?.close();
    });
  }

  actualizar(): void {
    if (!navigator.onLine) return;
    if (this.cargando) { this.pendiente = true; return; }
    this.cargando = true;
    this.http.get<Respuesta>(`${environment.apiUrl}/api/v1/public/temporadas?erp=true`).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: datos => {
        if (!this.aplicar(datos, 0)) return;
        try { localStorage.setItem(CLAVE, JSON.stringify({ datos, recibido: Date.now() })); }
        catch { /* El acento permanece en memoria durante esta sesión. */ }
      },
      error: () => this.completar(),
      complete: () => this.completar(),
    });
  }

  private completar(): void {
    this.cargando = false;
    if (this.pendiente) { this.pendiente = false; this.actualizar(); }
  }

  private readonly alVolver = (): void => {
    if (document.visibilityState === 'visible') this.actualizar();
  };

  private aplicar(datos: Respuesta, demora: number): boolean {
    if (!Number.isFinite(datos?.servidor) || !Number.isFinite(demora)) return false;
    clearTimeout(this.timer);
    clearTimeout(this.expiracion);
    const ahora = datos.servidor + demora;
    const tema = datos.tema;
    const valido = tema && tema.fin > ahora && tema.perfiles?.ERP > 0 && /^#[a-f0-9]{6}$/i.test(tema.colores?.acento);
    this.activa.set(valido ? tema : null);
    if (valido) {
      this.expiracion = window.setTimeout(() => this.activa.set(null), Math.min(2_147_483_000, tema.fin - ahora + 150));
    }
    if (datos.proximoCambio && datos.proximoCambio > ahora) {
      this.timer = window.setTimeout(this.alVolver, Math.min(2_147_483_000, datos.proximoCambio - ahora + 150));
    }
    return true;
  }
}
