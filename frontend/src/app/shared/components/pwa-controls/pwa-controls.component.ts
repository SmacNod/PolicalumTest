import { CommonModule } from '@angular/common';
import { Component, Input, inject, signal } from '@angular/core';
import { PwaService } from '../../services/pwa.service';
import { ExperienceModeService } from '../../services/experience-mode.service';
import { TokenService } from '../../../services/token.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-pwa-controls',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <aside *ngIf="pwa.updateAvailable()" class="pwa-banner pwa-update" aria-live="polite">
      <div class="pwa-copy">
        <strong>Hay una nueva versión de POLICALUM ERP</strong>
        <span>Actualiza cuando termines tu operación actual.</span>
      </div>
      <button type="button" class="btn btn-primary btn-sm" (click)="pwa.activateUpdate()">
        Actualizar ahora
      </button>
      <button type="button" class="btn btn-ghost btn-sm" (click)="pwa.updateAvailable.set(false)">
        Después
      </button>
    </aside>

    <div *ngIf="!pwa.installed() && showInstall" class="pwa-install" [class.sidebar-placement]="placement === 'sidebar'">
      <button *ngIf="pwa.canInstall()" type="button" class="install-button"
        (click)="pwa.install()">
        <app-icon name="download" aria-hidden="true"></app-icon>
        <span>Instalar aplicación</span>
      </button>
      <button *ngIf="!pwa.canInstall()" type="button" class="install-button"
        (click)="instructionsOpen.set(!instructionsOpen())"
        [attr.aria-expanded]="instructionsOpen()">
        <app-icon name="download" aria-hidden="true"></app-icon>
        <span>Cómo instalar</span>
      </button>
    </div>

    <section *ngIf="instructionsOpen()" class="pwa-instructions" [class.sidebar-placement]="placement === 'sidebar'" aria-label="Instrucciones de instalación">
      <header>
        <strong>Instala POLICALUM ERP</strong>
        <button type="button" class="btn btn-ghost btn-sm icon-btn" aria-label="Cerrar"
          (click)="instructionsOpen.set(false)">
          <app-icon name="x" aria-hidden="true"></app-icon>
        </button>
      </header>
      <ol>
        <li>Abre el menú del navegador.</li>
        <li>Busca “Instalar aplicación” o “Añadir a pantalla de inicio”.</li>
        <li>Si no aparece la opción, usa un navegador compatible sobre HTTPS.</li>
      </ol>
      <p>Las operaciones del ERP requieren conexión; la aplicación instalada no autoriza operaciones offline.</p>
    </section>

    <button
      *ngIf="experience.mode() !== 'standard'"
      type="button"
      class="experience-reset"
      (click)="experience.setMode('standard')">
      <app-icon name="settings" aria-hidden="true"></app-icon>
      <span>Volver al modo estándar</span>
    </button>
  `,
  styles: [`
    .pwa-install {
      position: fixed;
      z-index: var(--z-sticky);
      left: max(16px, env(safe-area-inset-left));
      bottom: max(16px, env(safe-area-inset-bottom));
    }
    .pwa-install.sidebar-placement {
      position: static;
      width: 100%;
    }
    .pwa-install.sidebar-placement .install-button {
      width: 100%;
      justify-content: center;
      box-shadow: none;
    }
    :host-context(.app-sidebar) .pwa-install.sidebar-placement .install-button {
      color: #dce7f4;
      background: #192334;
      border-color: #4a5b70;
    }
    :host-context(.app-sidebar) .pwa-install.sidebar-placement .install-button:hover {
      color: #ffffff;
      background: #243149;
      border-color: #8aa0b8;
    }
    :host-context(.app-sidebar) .pwa-instructions {
      color: #edf3fb;
      background: #192334;
      border-color: #4a5b70;
    }
    :host-context(.app-sidebar) .pwa-instructions p,
    :host-context(.app-sidebar) .pwa-instructions li {
      color: #c0cede;
    }
    .install-button {
      display: inline-flex;
      min-height: 44px;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      color: var(--color-text);
      background: var(--color-surface-raised);
      border: 1px solid var(--color-border-strong);
      border-radius: var(--radius-full);
      box-shadow: var(--shadow-md);
      cursor: pointer;
    }
    .install-button:focus-visible { outline: 3px solid var(--color-info); outline-offset: 2px; }
    .pwa-banner {
      position: fixed;
      z-index: calc(var(--z-toast) + 1);
      left: 50%;
      top: max(8px, env(safe-area-inset-top));
      display: flex;
      width: min(680px, calc(100vw - 24px));
      align-items: center;
      gap: 10px;
      padding: 12px 14px;
      color: var(--color-text);
      background: var(--color-surface-raised);
      border: 1px solid var(--color-border-strong);
      border-radius: var(--radius-md);
      box-shadow: var(--shadow-xl);
      transform: translateX(-50%);
    }
    .pwa-copy { display: grid; flex: 1; min-width: 0; }
    .pwa-copy span { color: var(--color-text-muted); font-size: var(--text-sm); }
    .pwa-instructions {
      position: fixed;
      z-index: calc(var(--z-toast) + 1);
      left: max(16px, env(safe-area-inset-left));
      bottom: calc(max(16px, env(safe-area-inset-bottom)) + 56px);
      width: min(380px, calc(100vw - 32px));
      padding: 14px 16px;
      color: var(--color-text);
      background: var(--color-surface-raised);
      border: 1px solid var(--color-border-strong);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-xl);
    }
    .pwa-instructions.sidebar-placement {
      position: absolute;
      left: 12px;
      bottom: calc(100% + 8px);
      width: min(330px, calc(100vw - 24px));
    }
    .pwa-instructions header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .pwa-instructions ol { padding-left: 20px; }
    .pwa-instructions p { margin-bottom: 0; color: var(--color-text-muted); font-size: var(--text-sm); }
    .experience-reset {
      position: fixed;
      z-index: calc(var(--z-toast) + 2);
      right: max(12px, env(safe-area-inset-right));
      bottom: max(12px, env(safe-area-inset-bottom));
      display: inline-flex;
      min-height: 44px;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      color: var(--color-text);
      background: var(--color-surface-raised);
      border: 1px solid var(--color-border-strong);
      border-radius: var(--radius-full);
      box-shadow: var(--shadow-md);
      cursor: pointer;
    }
    @media (max-width: 640px) {
      .pwa-install { bottom: calc(max(12px, env(safe-area-inset-bottom)) + 82px); }
      .pwa-banner { align-items: stretch; flex-wrap: wrap; }
      .pwa-copy { flex-basis: 100%; }
      .pwa-banner .btn { flex: 1; min-height: 44px; }
      .pwa-instructions { bottom: calc(max(12px, env(safe-area-inset-bottom)) + 138px); }
      .experience-reset { bottom: max(12px, env(safe-area-inset-bottom)); }
    }
    @media (pointer: coarse) {
      .install-button, .pwa-banner button { min-height: 48px; }
    }
  `],
})
export class PwaControlsComponent {
  @Input() placement: 'global' | 'sidebar' = 'global';
  readonly pwa = inject(PwaService);
  readonly experience = inject(ExperienceModeService);
  private readonly tokens = inject(TokenService);
  readonly instructionsOpen = signal(false);

  get showInstall(): boolean {
    return this.placement === 'sidebar' || !this.tokens.isAuthenticated();
  }
}
