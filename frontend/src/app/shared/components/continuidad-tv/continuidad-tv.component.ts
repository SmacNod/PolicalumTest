import { CommonModule } from '@angular/common';
import { Component, OnDestroy, inject, signal } from '@angular/core';
import * as QRCode from 'qrcode';
import { ExperienceModeService } from '../../services/experience-mode.service';
import { ContinuidadSesionService } from '../../services/continuidad-sesion.service';
import { problemText } from '../../utils/feedback';
import { IconComponent } from '../icon/icon.component';
import { TokenService } from '../../../services/token.service';

@Component({
  selector: 'app-continuidad-tv',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <button *ngIf="tokens.isAuthenticated() && experience.mode() === 'tv' && !openPanel()" type="button"
      class="continuity-launcher" (click)="showPanel()">
      <app-icon name="qr" aria-hidden="true"></app-icon>
      Continuar en teléfono
    </button>
    <section *ngIf="openPanel()" class="continuity-panel" aria-label="Continuidad entre dispositivos">
      <header>
        <div>
          <strong>Continúa en tu teléfono</strong>
          <span>El código caduca en {{ remaining() }} segundos y solo puede usarse una vez.</span>
        </div>
        <button type="button" class="btn btn-ghost btn-sm icon-btn" aria-label="Cerrar"
          (click)="close()"><app-icon name="x" aria-hidden="true"></app-icon></button>
      </header>
      <p *ngIf="error()" role="alert">{{ error() }}</p>
      <p *ngIf="loading()">Generando código seguro…</p>
      <img *ngIf="image()" [src]="image()" alt="QR de continuidad temporal" width="240" height="240" />
      <button *ngIf="!loading()" type="button" class="btn btn-outline" (click)="generate()">
        Generar otro código
      </button>
    </section>
  `,
  styles: [`
    .continuity-launcher { position: fixed; z-index: calc(var(--z-toast) + 2); left: max(12px, env(safe-area-inset-left)); bottom: max(12px, env(safe-area-inset-bottom)); display: inline-flex; min-height: 52px; align-items: center; gap: 8px; padding: 10px 16px; color: var(--color-text); background: var(--color-surface-raised); border: 1px solid var(--color-border-strong); border-radius: var(--radius-full); box-shadow: var(--shadow-md); cursor: pointer; }
    .continuity-panel { position: fixed; z-index: calc(var(--z-toast) + 3); top: 50%; left: 50%; width: min(420px, calc(100vw - 32px)); display: grid; justify-items: center; gap: 14px; padding: 22px; color: var(--color-text); background: var(--color-surface-raised); border: 1px solid var(--color-border-strong); border-radius: var(--radius-lg); box-shadow: var(--shadow-xl); transform: translate(-50%, -50%); }
    .continuity-panel header { width: 100%; display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; }
    .continuity-panel header div { display: grid; }
    .continuity-panel header span, .continuity-panel p { color: var(--color-text-muted); font-size: var(--text-sm); }
    .continuity-panel img { max-width: 100%; height: auto; border-radius: var(--radius-md); }
  `],
})
export class ContinuidadTvComponent implements OnDestroy {
  readonly experience = inject(ExperienceModeService);
  readonly tokens = inject(TokenService);
  readonly openPanel = signal(false);
  readonly image = signal('');
  readonly error = signal<string | null>(null);
  readonly loading = signal(false);
  readonly remaining = signal(60);
  private readonly service = inject(ContinuidadSesionService);
  private timer = 0;

  async showPanel(): Promise<void> {
    this.openPanel.set(true);
    await this.generate();
  }

  async generate(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    this.image.set('');
    this.service.emitir().subscribe({
      next: async (response) => {
        const url = `${window.location.origin}/continuidad#${encodeURIComponent(response.token)}`;
        this.image.set(await QRCode.toDataURL(url, {
          width: 240,
          margin: 2,
          errorCorrectionLevel: 'H',
          color: { dark: '#122033', light: '#ffffff' },
        }));
        this.remaining.set(response.expiraEnSegundos);
        this.loading.set(false);
        this.startTimer();
      },
      error: (problem) => {
        this.error.set(problemText(problem) || 'No se pudo generar el código temporal.');
        this.loading.set(false);
      },
    });
  }

  close(): void {
    this.openPanel.set(false);
    this.image.set('');
    window.clearInterval(this.timer);
  }

  ngOnDestroy(): void {
    window.clearInterval(this.timer);
  }

  private startTimer(): void {
    window.clearInterval(this.timer);
    this.timer = window.setInterval(() => {
      const next = this.remaining() - 1;
      this.remaining.set(Math.max(0, next));
      if (next <= 0) {
        this.image.set('');
        window.clearInterval(this.timer);
      }
    }, 1000);
  }
}
