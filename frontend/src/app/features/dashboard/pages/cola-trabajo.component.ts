import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../shared/components/icon/icon.component';

export interface AccionDeTrabajo {
  ruta: string;
  icono: string;
  etiqueta: string;
  detalle: string;
  cantidad?: number;
  activo?: boolean;
}

@Component({
  selector: 'app-cola-trabajo',
  imports: [RouterLink, IconComponent],
  template: `
    <ul>
      @for (accion of acciones(); track accion.ruta) {
        <li>
          <a [routerLink]="accion.ruta">
            <app-icon class="simbolo" [name]="accion.icono" aria-hidden="true" />
            <span class="descripcion"><strong>{{ accion.etiqueta }}</strong><small>{{ accion.detalle }}</small></span>
            @if (accion.cantidad !== undefined) {
              <span class="cantidad" [class.con-pendientes]="accion.cantidad > 0" aria-hidden="true">{{ accion.cantidad }}</span>
            }
            @if (accion.activo) { <span class="estado" aria-hidden="true"></span> }
            <span class="abrir" aria-hidden="true">›</span>
          </a>
        </li>
      }
    </ul>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    ul { display: grid; margin: 0; padding: 0; list-style: none; }
    li + li { border-block-start: 1px solid var(--color-border); }
    a { display: flex; align-items: center; gap: .65rem; padding: .62rem .4rem;
      min-height: 54px; color: var(--color-text); text-decoration: none; }
    a:hover { background: var(--erp-signal-soft); }
    a:focus-visible { outline: 2px solid var(--erp-signal); outline-offset: -2px; }
    .simbolo { display: grid; place-items: center; align-self: center; inline-size: 2rem; block-size: 2rem;
      flex: 0 0 2rem; padding: .37rem; border-radius: .45rem; color: var(--erp-signal); background: var(--erp-signal-soft); }
    .descripcion { display: grid; flex: 1; min-width: 0; gap: .14rem; overflow-wrap: anywhere; }
    strong { font-size: .86rem; }
    small { color: var(--color-text-muted); line-height: 1.3; }
    .cantidad { margin-inline-start: auto; padding: .18rem .4rem; min-inline-size: 1.65rem;
      text-align: center; border-radius: .35rem; font-variant-numeric: tabular-nums; font-weight: 700; color: var(--color-text-muted);
      background: var(--color-bg-subtle); }
    .cantidad.con-pendientes { color: var(--erp-signal); background: var(--erp-signal-soft); }
    .estado { inline-size: .55rem; block-size: .55rem; border-radius: 50%; background: var(--color-success); }
    .abrir { color: var(--erp-signal); font-size: 1.25rem; }
  `,
})
export class ColaTrabajoComponent {
  readonly acciones = input.required<readonly AccionDeTrabajo[]>();
}
