import { HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { environment } from '../../environments/environment';

export interface PaletaPublica {
  acento: string;
  fondo: string;
  tarjeta: string;
  texto: string;
  textoSuave: string;
  oferta: string;
  franja: string;
}

export interface CmsEnlace {
  etiqueta: string;
  ruta: string;
  orden: number;
  visible: boolean;
}

export interface CmsFooterGrupo {
  titulo: string;
  orden: number;
  enlaces: CmsEnlace[];
}

export interface CmsPublico {
  revision?: string;
  primaryColor: string;
  secondaryColor: string;
  baseFontSize: number;
  themeMode: string;
  aviso: string;
  avisoActivo: boolean;
  avisoImagen?: string | null;
  colores?: {
    dia: PaletaPublica;
    noche: PaletaPublica;
  } | null;
  banner?: string;
  resumen?: string;
  horarioSemana?: string;
  horarioSabado?: string;
  facebook?: string;
  instagram?: string;
  linkedin?: string;
  youtube?: string;
  correoSoporte?: string;
  textoPrivacidad?: string;
  textoTerminos?: string;
  textoGarantia?: string;
  textoFaq?: string;
  heroKicker?: string;
  heroTitulo?: string;
  heroTexto?: string;
  heroImagen?: string;
  heroCtaPrincipal?: string;
  heroRutaPrincipal?: string;
  heroCtaSecundaria?: string;
  heroRutaSecundaria?: string;
  navegacion?: CmsEnlace[];
  footerGrupos?: CmsFooterGrupo[];
  seoTitulo?: string;
  seoDescripcion?: string;
  seoImagen?: string;
  materialesKicker?: string;
  materialesTitulo?: string;
  materialesTexto?: string;
  materiales?: Array<{ id: string; nombre: string; resumen?: string; imagenUrl?: string; videoUrl?: string; activo?: boolean }>;
  atencion?: { configurado: boolean; abiertoAhora: boolean; atiendeHoy: boolean; texto: string };
  dias?: Array<{ dia: string; abierto: boolean; desde?: string; hasta?: string }>;
}

export interface InvalidacionPublica {
  tipo: string;
  secuencia: number;
}

@Injectable({ providedIn: 'root' })
export class CmsStore {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  readonly paquete = signal<CmsPublico | null>(null);
  readonly revision = signal(0);
  readonly revisionPublica = signal('');
  readonly cambiosPublicos = signal(0);
  readonly invalidacion = signal<InvalidacionPublica | null>(null);
  private eventos?: EventSource;
  private estilo?: HTMLStyleElement;
  private cargaEnCurso = false;
  private invalidacionPendiente?: string;
  private readonly alCambiarVisibilidad = (): void => {
    if (document.visibilityState === 'visible') this.refrescarPublicos(this.invalidacionPendiente);
  };
  private readonly alConectar = (): void => this.refrescarPublicos();

  constructor() {
    this.cargar();
    this.escuchar();
    const temporizador = window.setInterval(() => {
      if (document.visibilityState === 'visible') this.refrescarPublicos();
    }, 30_000);
    document.addEventListener('visibilitychange', this.alCambiarVisibilidad);
    window.addEventListener('online', this.alConectar);
    this.destroyRef.onDestroy(() => {
      window.clearInterval(temporizador);
      document.removeEventListener('visibilitychange', this.alCambiarVisibilidad);
      window.removeEventListener('online', this.alConectar);
      this.eventos?.close();
    });
  }

  cargar(): void {
    if (this.cargaEnCurso) return;
    this.cargaEnCurso = true;
    this.http.get<CmsPublico>(`${environment.apiUrl}/api/v1/public/cms`).subscribe({
      next: (paquete) => {
        this.paquete.set(paquete);
        this.revisionPublica.set(paquete.revision ?? '');
        this.aplicar(paquete);
        this.revision.update((valor) => valor + 1);
      },
      error: () => { this.cargaEnCurso = false; },
      complete: () => { this.cargaEnCurso = false; },
    });
  }

  private refrescarPublicos(tipo = 'general'): void {
    this.invalidacionPendiente = undefined;
    this.invalidacion.set({ tipo, secuencia: this.invalidacion()?.secuencia ? this.invalidacion()!.secuencia + 1 : 1 });
    this.cambiosPublicos.update((valor) => valor + 1);
    if (tipo !== 'temporadas') this.cargar();
  }

  afecta(tipo: string): boolean {
    const cambio = this.invalidacion();
    return cambio?.tipo === 'general' || cambio?.tipo === tipo;
  }

  private escuchar(): void {
    if (environment.apiMode === 'mock') return;
    if (typeof EventSource === 'undefined') return;
    this.eventos = new EventSource(`${environment.apiUrl}/api/v1/public/cms/eventos`);
    this.eventos.addEventListener('cms', (evento) => {
      let tipo = 'general';
      try {
        const invalidador = JSON.parse(evento.data) as { tipo?: string; revision?: string | number };
        if (invalidador.revision !== undefined && String(invalidador.revision) === this.revisionPublica()) return;
        tipo = invalidador.tipo?.trim() || 'general';
      } catch {
        // A minimal SSE invalidation event is still valid; authoritative data is fetched below.
      }
      if (document.visibilityState === 'visible') this.refrescarPublicos(tipo);
      else this.invalidacionPendiente = tipo;
    });
    this.eventos.onerror = () => undefined;
  }

  private aplicar(paquete: CmsPublico): void {
    const raiz = document.documentElement;
    if (Number.isFinite(paquete.baseFontSize)) raiz.style.setProperty('--cms-base', `${paquete.baseFontSize}px`);
    const dia = paquete.colores?.dia;
    const noche = paquete.colores?.noche;
    // Legacy ERP fields apply only when the per-mode palette is absent.
    const acentoLegado = hex(paquete.primaryColor, '');
    const legadoDia = acentoLegado ? variablesLegado(acentoLegado, false) : '';
    const legadoNoche = acentoLegado ? variablesLegado(acentoLegado, true) : '';
    const css = `:root, [data-tema="dia"] { ${dia ? variables(dia) : legadoDia} } [data-tema="noche"] { ${noche ? variables(noche, true) : legadoNoche} }`;
    if (!this.estilo) {
      this.estilo = document.createElement('style');
      this.estilo.id = 'cms-colores';
      document.head.appendChild(this.estilo);
    }
    this.estilo.textContent = css;
  }
}

function variables(paleta: PaletaPublica, noche = false): string {
  const acento = hex(paleta.acento, noche ? '#bba5ff' : '#0d47a1');
  const fondo = hex(paleta.fondo, noche ? '#0b071b' : '#f3f6fb');
  const tarjeta = hex(paleta.tarjeta, noche ? '#171229' : '#ffffff');
  const textoLeido = hex(paleta.texto, noche ? '#f3f7fb' : '#0c1724');
  const suaveLeido = hex(paleta.textoSuave, noche ? '#b7c6d3' : '#3c4d5c');
  const texto = contraste(textoLeido, fondo, tarjeta);
  const suave = contraste(suaveLeido, fondo, tarjeta);
  const oferta = hex(paleta.oferta, '#c62828');
  const franja = hex(paleta.franja, '#0c1724');
  return [
    `--accent:${acento}`,
    `--brand:${acento}`,
    `--brand-dark:${acentoLegible(acento, noche)}`,
    `--brand-soft:color-mix(in srgb, ${acento} 12%, transparent)`,
    `--accent-ink:${textoSobre(acento)}`,
    `--bg:${fondo}`,
    `--paper:${tarjeta}`,
    `--ink:${texto}`,
    `--muted:${suave}`,
    `--promo:${oferta}`,
    `--promo-ink:${textoSobre(oferta)}`,
    `--trust:${franja}`,
    `--trust-ink:${textoSobre(franja)}`,
    `--stage:${fondo}`,
    `--card:${tarjeta}`,
    `--line:color-mix(in srgb, ${texto} 16%, ${tarjeta})`,
    `--soft:color-mix(in srgb, ${acento} 10%, ${tarjeta})`,
    `--cinema-ink:${contraste(texto, fondo, tarjeta)}`,
    `--cinema-muted:${contraste(suave, fondo, tarjeta)}`,
    `--cinema-accent-text:${contraste(acento, fondo, tarjeta)}`,
    `--cinema-focus:${contraste(acento, fondo, tarjeta)}`,
  ].join(';');
}

function hex(valor: string | undefined, respaldo: string): string {
  return /^#[0-9A-Fa-f]{6}$/.test(valor ?? '') ? (valor as string) : respaldo;
}

function luminancia(color: string): number {
  const canales = [1, 3, 5].map((i) => {
    const valor = parseInt(color.slice(i, i + 2), 16) / 255;
    return valor <= .04045 ? valor / 12.92 : ((valor + .055) / 1.055) ** 2.4;
  });
  return canales[0] * .2126 + canales[1] * .7152 + canales[2] * .0722;
}

function ratio(a: string, b: string): number {
  const x = luminancia(a), y = luminancia(b);
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
}

function textoSobre(color: string): string {
  return ratio('#000000', color) >= ratio('#ffffff', color) ? '#000000' : '#ffffff';
}

function variablesLegado(acento: string, noche: boolean): string {
  return [
    `--accent:${acento}`,
    `--brand:${acento}`,
    `--brand-dark:${acentoLegible(acento, noche)}`,
    `--brand-soft:color-mix(in srgb, ${acento} 12%, transparent)`,
    `--accent-ink:${textoSobre(acento)}`,
  ].join(';');
}

function mezclar(color: string, destino: string, proporcion: number): string {
  const canales = [1, 3, 5].map((i) => {
    const base = parseInt(color.slice(i, i + 2), 16);
    const fin = parseInt(destino.slice(i, i + 2), 16);
    return Math.round(base + (fin - base) * proporcion).toString(16).padStart(2, '0');
  });
  return `#${canales.join('')}`;
}

function acentoLegible(color: string, noche: boolean): string {
  const destinos = noche ? ['#102b3d', '#081c2b'] : ['#ffffff', '#f3f6fb'];
  if (destinos.every((fondo) => ratio(color, fondo) >= 4.5)) return color;
  const hacia = noche ? '#ffffff' : '#000000';
  for (let paso = 0.08; paso <= 1; paso += .08) {
    const candidato = mezclar(color, hacia, paso);
    if (destinos.every((fondo) => ratio(candidato, fondo) >= 4.5)) return candidato;
  }
  return hacia;
}

function contraste(color: string, fondo: string, tarjeta: string): string {
  if (Math.min(ratio(color, fondo), ratio(color, tarjeta)) >= 4.5) return color;
  // Glass is almost opaque; choose the strongest shared neutral when ERP text is unreadable.
  const peor = (c: string) => Math.min(ratio(c, fondo), ratio(c, tarjeta));
  return peor('#000000') >= peor('#ffffff') ? '#000000' : '#ffffff';
}
