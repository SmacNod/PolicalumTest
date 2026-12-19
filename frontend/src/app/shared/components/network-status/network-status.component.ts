import { CommonModule } from '@angular/common';
import { Component, HostListener } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-network-status',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div *ngIf="!online" class="network-status" role="status" aria-live="polite">
      <app-icon name="alert" aria-hidden="true"></app-icon>
      <span><strong>Sin conexión.</strong> Las operaciones requieren internet; no se confirmarán cambios offline.</span>
    </div>
  `,
  styles: [`
    .network-status {
      position: fixed;
      z-index: var(--z-toast);
      top: max(8px, env(safe-area-inset-top));
      left: 50%;
      display: flex;
      width: min(42rem, calc(100vw - 24px));
      min-height: 44px;
      align-items: center;
      gap: 10px;
      padding: 10px 14px;
      color: #fff;
      background: #7a5312;
      border: 1px solid rgb(255 255 255 / 22%);
      border-radius: 10px;
      box-shadow: 0 10px 30px rgb(10 18 28 / 28%);
      transform: translateX(-50%);
    }
    app-icon, svg { flex: 0 0 20px; width: 20px; height: 20px; }
  `],
})
export class NetworkStatusComponent {
  online = typeof navigator === 'undefined' ? true : navigator.onLine;

  @HostListener('window:online')
  onOnline(): void {
    this.online = true;
  }

  @HostListener('window:offline')
  onOffline(): void {
    this.online = false;
  }
}
