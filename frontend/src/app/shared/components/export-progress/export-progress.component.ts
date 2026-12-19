import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ExportProgressService } from '../../services/export-progress.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-export-progress',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="export-backdrop" *ngIf="exports.state().open">
      <section class="export-dialog" role="dialog" aria-modal="true" aria-labelledby="export-title">
        <button
          *ngIf="exports.state().complete || exports.state().error"
          type="button"
          class="export-close"
          aria-label="Cerrar estado de exportación"
          (click)="exports.close()">
          <app-icon name="x" aria-hidden="true"></app-icon>
        </button>
        <div class="export-status-icon" [class.complete]="exports.state().complete" [class.error]="!!exports.state().error">
          <app-icon [name]="exports.state().error ? 'alert' : 'check'" aria-hidden="true"></app-icon>
        </div>
        <h2 id="export-title">
          {{ exports.state().complete ? 'Archivo generado' : exports.state().error ? 'No se pudo exportar' : 'Generando archivo' }}
        </h2>
        <p class="export-name">{{ exports.state().fileName }}</p>
        <p class="export-detail" role="status" aria-live="polite">
          {{ status }}
        </p>
        <div
          class="export-bar"
          role="progressbar"
          aria-valuemin="0"
          aria-valuemax="100"
          [attr.aria-valuenow]="exports.state().progress"
          [attr.aria-valuetext]="status">
          <span [class.indeterminate]="exports.state().progress === null" [style.width.%]="exports.state().progress ?? 100"></span>
        </div>
        <div class="export-percent">
          <span>{{ exports.state().progress === null ? 'Preparando' : exports.state().progress + '%' }}</span>
          <span>{{ eta }}</span>
        </div>
        <button *ngIf="exports.state().complete || exports.state().error" type="button" class="btn btn-primary export-done" (click)="exports.close()">
          {{ exports.state().error ? 'Cerrar' : 'Listo' }}
        </button>
      </section>
    </div>
  `,
  styles: [`
    .export-backdrop { position: fixed; z-index: var(--z-modal, 60); inset: 0; display: grid; place-items: center; padding: 16px; background: rgb(10 18 28 / 58%); }
    .export-dialog { position: relative; width: min(520px, 100%); padding: 28px; color: var(--color-text); background: var(--color-surface-solid); border: 1px solid var(--color-border); border-radius: 16px; box-shadow: 0 24px 70px rgb(5 12 22 / 34%); }
    .export-close { position: absolute; top: 12px; right: 12px; display: grid; width: 44px; height: 44px; place-items: center; color: var(--color-text-muted); background: transparent; border: 0; border-radius: 8px; }
    .export-status-icon { display: grid; width: 48px; height: 48px; margin-bottom: 16px; place-items: center; color: var(--color-primary); background: var(--color-primary-soft); border-radius: 50%; }
    .export-status-icon.complete { color: var(--color-success); background: var(--color-success-bg); }
    .export-status-icon.error { color: var(--color-danger); background: var(--color-danger-bg); }
    h2 { margin: 0; font-size: 1.25rem; font-weight: 700; letter-spacing: -.02em; }
    .export-name { margin: 8px 0 0; color: var(--color-text); font-weight: 600; overflow-wrap: anywhere; }
    .export-detail { min-height: 21px; margin: 8px 0 16px; color: var(--color-text-muted); font-size: .8125rem; }
    .export-bar { height: 10px; overflow: hidden; background: var(--color-bg-subtle); border-radius: 999px; }
    .export-bar span { display: block; height: 100%; background: var(--color-primary); border-radius: inherit; transition: width 140ms ease-out; }
    .export-bar span.indeterminate { width: 45% !important; animation: export-slide 1.4s ease-in-out infinite; }
    .export-percent { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 8px; color: var(--color-text-muted); font-size: .75rem; font-variant-numeric: tabular-nums; }
    .export-percent span:first-child { color: var(--color-primary); font-weight: 700; }
    .export-done { width: 100%; margin-top: 24px; }
    @keyframes export-slide { from { transform: translateX(-120%); } to { transform: translateX(260%); } }
    @media (max-width: 639px) { .export-dialog { padding: 24px 20px; border-radius: 14px; } }
    @media (prefers-reduced-motion: reduce) { .export-bar span { transition: none; } .export-bar span.indeterminate { animation: none; width: 100% !important; opacity: .65; } }
  `],
})
export class ExportProgressComponent {
  readonly exports = inject(ExportProgressService);

  get status(): string {
    const current = this.exports.state();
    if (current.error) return current.error;
    if (current.complete) return 'Completado';
    if (current.progress === null) return 'Preparando el archivo en el servidor…';
    return `Descargando ${current.progress}%`;
  }

  get eta(): string {
    const seconds = this.exports.state().etaSeconds;
    if (this.exports.state().complete) return 'Completado';
    if (seconds === null) return 'Calculando tiempo…';
    return seconds < 60 ? `Aprox. ${seconds}s` : `Aprox. ${Math.ceil(seconds / 60)} min`;
  }
}
