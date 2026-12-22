import { HttpBackend, HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { environment } from '../../environments/environment';
import { CmsStore } from './cms.store';

export type PerfilTemporada = 'ESCRITORIO' | 'TABLET' | 'MOVIL' | 'PWA' | 'AMPLIA' | 'TV';
export interface PuertaTemporada { dia: number; mensaje: string; ruta: string; codigo: string; vence?: string; }
export interface TemaTemporada {
  id: string;
  nombre: string;
  mensaje: string;
  colores: { primario: string; secundario: string; acento: string; fondo: string };
  efecto: string | null;
  imagen: string;
  perfiles: Record<PerfilTemporada, number>;
  cuentaHasta: number | null;
  fin: number;
  diaAdviento: number;
  puertas: PuertaTemporada[];
}
interface Activa {
  version: string;
  servidor: number;
  proximoCambio: number | null;
  tema: TemaTemporada | null;
  secundarios: string[];
}
const CLAVE = 'policalum-temporada-v1';
const PREVIA_NAVIDAD: TemaTemporada = {
  id: 'navidad', nombre: 'Navidad', mensaje: 'Felices fiestas de parte de Policalum.',
  colores: { primario: '#1FA2D6', secundario: '#AF4652', acento: '#F2C680', fondo: '#102538' },
  efecto: 'NIEVE', imagen: '', cuentaHasta: null, fin: 0, diaAdviento: 0, puertas: [],
  perfiles: { ESCRITORIO: 75, TABLET: 45, MOVIL: 30, PWA: 25, AMPLIA: 85, TV: 35 },
};

@Injectable({ providedIn: 'root' })
export class TemporadasStore {
  private readonly http = new HttpClient(inject(HttpBackend));
  private readonly destroy = inject(DestroyRef);
  private readonly cms = inject(CmsStore);
  private readonly activa = signal<Activa | null>(null);
  private readonly perfil = signal<PerfilTemporada>('ESCRITORIO');
  private readonly limitada = signal(false);
  private readonly agotado = signal(false);
  private readonly standalone = matchMedia('(display-mode: standalone)');
  private readonly reducir = matchMedia('(prefers-reduced-motion: reduce)');
  private relojServidor = 0;
  private relojInicio = 0;
  private alarma = 0;
  private pendiente = false;
  private repetir = false;
  private ultimoConfeti = -Infinity;
  private retirarConfeti?: () => void;
  readonly vistaPrevia = toSignal(inject(ActivatedRoute).queryParamMap.pipe(
    map(parametros => parametros.get('vista-temporada') === 'navidad'),
  ), { initialValue: false });
  readonly tema = computed(() => {
    if (this.vistaPrevia()) return PREVIA_NAVIDAD;
    const tema = this.activa()?.tema;
    return !this.agotado() && tema && Number(tema.perfiles[this.perfil()]) > 0 ? tema : null;
  });
  readonly intensidad = computed(() => {
    const tema = this.tema();
    return this.limitada() || !tema?.efecto ? 0 : tema.perfiles[this.perfil()] ?? 0;
  });
  readonly secundarios = computed(() => this.tema() && !this.vistaPrevia() ? this.activa()?.secundarios ?? [] : []);

  constructor() {
    this.medir();
    try {
      const guardada = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as { datos: Activa; recibido: number } | null;
      if (guardada && valida(guardada.datos) && Number.isFinite(guardada.recibido)) {
        this.aplicar(guardada.datos, Math.max(0, Date.now() - guardada.recibido));
      }
    } catch { /* La configuración local es opcional. */ }
    effect(() => {
      const tipo = this.cms.invalidacion()?.tipo;
      if (!tipo || tipo === 'general' || tipo === 'temporadas') this.refrescar();
    });
    effect(limpiar => {
      this.tema();
      this.intensidad();
      limpiar(() => this.retirarConfeti?.());
    });
    for (const consulta of [this.standalone, this.reducir]) consulta.addEventListener('change', this.medir);
    window.addEventListener('resize', this.medir, { passive: true });
    this.destroy.onDestroy(() => {
      clearTimeout(this.alarma);
      window.removeEventListener('resize', this.medir);
      for (const consulta of [this.standalone, this.reducir]) consulta.removeEventListener('change', this.medir);
    });
  }

  ahora(): number { return this.relojServidor + performance.now() - this.relojInicio; }

  celebrar(origen: EventTarget | null | undefined): void {
    const tema = this.tema();
    if (!(origen instanceof HTMLElement) || !tema?.diaAdviento || tema.efecto !== 'NIEVE'
      || !this.intensidad() || performance.now() - this.ultimoConfeti < 1800) return;
    this.ultimoConfeti = performance.now();
    void import('./confeti-temporada').then(({ soltarConfeti }) => {
      if (!origen.isConnected || this.tema()?.id !== tema.id || !this.intensidad()) return;
      this.retirarConfeti?.();
      this.retirarConfeti = soltarConfeti(origen, innerWidth < 768 ? 9 : 17, tema.colores.acento, tema.colores.secundario);
    }).catch(() => undefined);
  }

  private refrescar(): void {
    if (this.pendiente) { this.repetir = true; return; }
    if (!navigator.onLine) return;
    this.pendiente = true;
    this.http.get<Activa>(`${environment.apiUrl}/api/v1/public/temporadas`).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: datos => {
        if (!valida(datos)) return;
        this.aplicar(datos, 0);
        try { localStorage.setItem(CLAVE, JSON.stringify({ datos, recibido: Date.now() })); }
        catch { /* Se conserva en memoria si el almacenamiento está deshabilitado. */ }
      },
      error: () => this.terminar(),
      complete: () => this.terminar(),
    });
  }

  private terminar(): void {
    this.pendiente = false;
    if (this.repetir) {
      this.repetir = false;
      this.refrescar();
    }
  }

  private aplicar(datos: Activa, desplazamiento: number): void {
    this.relojServidor = datos.servidor + desplazamiento;
    this.relojInicio = performance.now();
    this.activa.set(datos);
    this.programar();
  }

  private programar(): void {
    clearTimeout(this.alarma);
    const datos = this.activa();
    const ahora = this.ahora();
    this.agotado.set(!!datos?.tema && ahora >= datos.tema.fin);
    const proximos = [datos?.proximoCambio, datos?.tema?.fin].filter((fecha): fecha is number => fecha != null && fecha > ahora);
    if (proximos.length) this.alarma = window.setTimeout(() => {
      this.programar();
      if (document.visibilityState === 'visible') this.refrescar();
    }, Math.min(2_147_483_000, Math.min(...proximos) - ahora + 150));
  }

  private readonly medir = (): void => {
    const ancho = innerWidth;
    const conexion = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    this.perfil.set(this.standalone.matches ? 'PWA' : ancho < 768 ? 'MOVIL' : ancho < 1280 ? 'TABLET'
      : ancho < 1920 ? 'ESCRITORIO' : ancho / Math.max(1, innerHeight) >= 1.7 ? 'TV' : 'AMPLIA');
    this.limitada.set(this.reducir.matches || ancho <= 280 || !!conexion?.saveData
      || ['2g', 'slow-2g'].includes(conexion?.effectiveType ?? '') || (navigator.hardwareConcurrency || 4) <= 2);
  };
}

function valida(datos: Activa | null): datos is Activa {
  return !!datos && typeof datos.version === 'string' && Number.isFinite(datos.servidor)
    && Array.isArray(datos.secundarios) && (datos.tema === null || (!!datos.tema?.perfiles
      && typeof datos.tema.nombre === 'string' && Array.isArray(datos.tema.puertas)
      && Object.values(datos.tema.colores ?? {}).length === 4
      && Object.values(datos.tema.colores).every(color => /^#[\da-f]{6}$/i.test(color))
      && Number.isFinite(datos.tema.fin)));
}
