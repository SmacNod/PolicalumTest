import { Component, DestroyRef, ElementRef, NgZone, afterNextRender, computed, effect, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TemporadasStore } from '../core/temporadas.store';
import { media } from '../core/portal.api';

@Component({
  selector: 'app-temporada-arte',
  host: { 'aria-hidden': 'true' },
  template: `
    @if (temporadas.tema(); as tema) {
      <div class="ambiente" [class.animando]="visible() && temporadas.intensidad() > 0"
        [attr.data-efecto]="tema.efecto" [style.--intensidad]="temporadas.intensidad() / 100"
        [style.--season-accent]="tema.colores.acento" [style.--season-secondary]="tema.colores.secundario"
        [style.--season-primary]="tema.colores.primario" [style.--season-background]="tema.colores.fondo">
        @if (imagen()) { <img [src]="imagen()" loading="lazy" alt="" /> }
        @if (['CORAZONES', 'HOJAS', 'FLORES'].includes(tema.efecto || '')) {
          <div class="formas"><i></i><i></i><i></i><i></i></div>
        }
        @if (tema.efecto === 'NIEVE' && temporadas.intensidad() > 0) { <canvas #nieve></canvas> }
      </div>
    }
  `,
  styleUrl: './temporada-hero.component.css',
})
export class TemporadaArteComponent {
  readonly temporadas = inject(TemporadasStore);
  private readonly zona = inject(NgZone);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly destroy = inject(DestroyRef);
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('nieve');
  readonly visible = signal(false);
  readonly imagen = computed(() => media(this.temporadas.tema()?.imagen));

  constructor() {
    afterNextRender(() => {
      let dentro = false;
      const medir = () => this.visible.set(dentro && document.visibilityState === 'visible');
      const observador = new IntersectionObserver(([entrada]) => { dentro = entrada.isIntersecting; medir(); });
      observador.observe(this.host.nativeElement);
      document.addEventListener('visibilitychange', medir);
      this.destroy.onDestroy(() => {
        observador.disconnect();
        document.removeEventListener('visibilitychange', medir);
      });
    });
    effect(limpiar => {
      const canvas = this.canvas()?.nativeElement;
      const intensidad = this.temporadas.intensidad();
      if (!canvas || !intensidad) return;
      let detener: (() => void) | undefined;
      let cancelada = false;
      void import('./nieve-temporada').then(({ animarNieve }) => {
        if (!cancelada) detener = this.zona.runOutsideAngular(() => animarNieve(canvas, intensidad, '#fff6e4'));
      }).catch(() => undefined);
      limpiar(() => { cancelada = true; detener?.(); });
    });
  }
}

@Component({
  selector: 'app-temporada-aviso',
  imports: [RouterLink],
  template: `
    @if (temporadas.tema(); as tema) {
      <aside class="aviso" [style.--season-accent]="tema.colores.acento" aria-label="Temporada">
        <strong>{{ tema.nombre }}</strong>
        @if (temporadas.vistaPrevia()) {
          <p class="etiqueta-previa">Vista previa</p>
          <a routerLink="/" [queryParams]="{ 'vista-temporada': null }" queryParamsHandling="merge">Salir de la vista previa</a>
        }
        @if (tema.mensaje) { <p>{{ tema.mensaje }}</p> }
        @if (tema.efecto === 'PLANO') { <a routerLink="/proceso">Explorar el montaje</a> }
        @for (mensaje of temporadas.secundarios(); track $index) { <p>{{ mensaje }}</p> }
        @if (digitos(); as datos) {
          <div class="cuenta" aria-live="off" aria-label="Tiempo restante">
            @for (parte of datos; track parte.unidad) {
              <span><b>{{ parte.numero }}</b><small>{{ parte.unidad }}</small></span>
            }
          </div>
        }
      </aside>
    }
  `,
  styles: `
    :host { display: block; }
    .aviso { display: grid; gap: .35rem; margin-block-start: 1.25rem; padding: .7rem .9rem; inline-size: fit-content;
      max-inline-size: 100%; border-inline-start: 3px solid var(--season-accent); color: #f6f9fd; background: #102538; }
    p { margin: 0; line-height: 1.45; font-size: .9rem; }
    .etiqueta-previa { color: #f5ce96; font-weight: 700; }
    a { color: #bce8f4; font-size: .9rem; text-decoration: underline; min-height: 28px; }
    .cuenta { display: flex; flex-wrap: wrap; gap: .4rem; font-variant-numeric: tabular-nums; }
    .cuenta span { display: grid; min-inline-size: 2.9rem; text-align: center; }
    .cuenta b { background: linear-gradient(#29465d 48%, #102538 50%, #254051 52%); padding: .2rem; border-radius: .25rem; }
    .cuenta small { font-size: .65rem; }
  `,
})
export class TemporadaAvisoComponent {
  readonly temporadas = inject(TemporadasStore);
  private readonly segundos = signal(0);
  readonly digitos = computed(() => {
    const segundos = this.segundos();
    if (!segundos) return null;
    return [
      { numero: Math.floor(segundos / 86400), unidad: 'días' },
      { numero: Math.floor(segundos % 86400 / 3600), unidad: 'horas' },
      { numero: Math.floor(segundos % 3600 / 60), unidad: 'minutos' },
      { numero: segundos % 60, unidad: 'segundos' },
    ].map(parte => ({ ...parte, numero: String(parte.numero).padStart(2, '0') }));
  });

  constructor() {
    effect(limpiar => {
      const fin = this.temporadas.tema()?.cuentaHasta;
      if (!fin) { this.segundos.set(0); return; }
      let timer = 0;
      const actualizar = () => {
        clearTimeout(timer);
        const segundos = Math.max(0, Math.ceil((fin - this.temporadas.ahora()) / 1000));
        this.segundos.set(segundos);
        if (segundos && document.visibilityState === 'visible') timer = window.setTimeout(actualizar, 1000);
      };
      actualizar();
      document.addEventListener('visibilitychange', actualizar);
      limpiar(() => { clearTimeout(timer); document.removeEventListener('visibilitychange', actualizar); });
    });
  }
}
