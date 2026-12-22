import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TemporadasStore } from '../core/temporadas.store';

@Component({
  selector: 'app-temporada-adviento',
  imports: [RouterLink],
  template: `
    @if (temporadas.tema(); as tema) {
      @if (tema.diaAdviento > 0) {
        <section class="adviento wrap" aria-labelledby="adviento-titulo">
          <header>
            <h2 id="adviento-titulo">Calendario de Adviento</h2>
            <p>Abre las puertas disponibles. Los días se habilitan según la hora de Perú.</p>
          </header>
          <div class="puertas" aria-label="Días de Adviento">
            @for (dia of dias; track dia) {
              <button type="button" [disabled]="dia > tema.diaAdviento" [class.abierta]="elegido() === dia"
                [attr.aria-label]="'Día ' + dia + (dia > tema.diaAdviento ? ', aún cerrado' : '')"
                [attr.aria-pressed]="elegido() === dia" (click)="elegir(dia)">{{ dia }}</button>
            }
          </div>
          @if (elegido(); as dia) {
            <div class="revelado" [class.animado]="temporadas.intensidad() > 0" aria-live="polite">
              <strong>Día {{ dia }}</strong>
              <p>{{ puerta()?.mensaje || 'Contenido por publicar.' }}</p>
              @if (puerta()?.ruta; as ruta) { <a [routerLink]="ruta">Ver material o aplicación</a> }
              @if (codigo(); as codigo) { <p>Código publicado <strong>{{ codigo }}</strong></p> }
            </div>
          }
        </section>
      }
    }
  `,
  styles: `
    .adviento { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; padding-block: clamp(1.25rem, 4vw, 3rem); }
    header p { margin: 0; color: var(--muted); }
    .puertas { display: grid; grid-template-columns: repeat(auto-fit, minmax(2.75rem, 1fr)); gap: .5rem; inline-size: min(100%, 55rem); }
    button { min-height: 44px; border: 1px solid var(--line); border-radius: .35rem; color: var(--ink); background: var(--paper); font: inherit; font-weight: 700; }
    button:disabled { color: var(--muted); background: var(--soft); border-style: dashed; }
    button.abierta { background: var(--material-bronze, #f0b083); color: #201810; border-color: #a86b49; }
    .revelado { padding: 1rem; border-inline-start: 3px solid var(--material-bronze, #bc805e); color: var(--ink); background: var(--paper); }
    .revelado.animado { animation: puerta .3s ease-out; transform-origin: 0 50%; }
    .revelado p { margin: .25rem 0; }
    @keyframes puerta { from { opacity: .4; transform: perspective(35rem) rotateY(-10deg); } }
    @media(prefers-reduced-motion: reduce) { .revelado.animado { animation: none; } }
  `,
})
export class TemporadaAdvientoComponent {
  readonly temporadas = inject(TemporadasStore);
  readonly dias = Array.from({ length: 24 }, (_, index) => index + 1);
  readonly elegido = signal(0);
  readonly puerta = computed(() => this.temporadas.tema()?.puertas.find(p => p.dia === this.elegido()));
  readonly codigo = signal('');

  constructor() {
    effect(limpiar => {
      const puerta = this.puerta();
      if (!puerta?.codigo || !puerta.vence) { this.codigo.set(''); return; }
      const vence = Date.parse(puerta.vence + 'T23:59:59.999-05:00');
      let timer = 0;
      const comprobar = () => {
        const demora = vence - this.temporadas.ahora();
        this.codigo.set(demora > 0 ? puerta.codigo : '');
        if (demora > 0) timer = window.setTimeout(comprobar, Math.min(2_147_483_000, demora + 5));
      };
      comprobar();
      limpiar(() => clearTimeout(timer));
    });
  }

  elegir(dia: number): void {
    if (dia <= (this.temporadas.tema()?.diaAdviento ?? 0)) this.elegido.set(dia);
  }
}
