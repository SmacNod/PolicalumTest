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
      <span><strong>Sin conexión.</strong> Conéctate antes de guardar o volver a enviar una operación.</span>
    </div>
  `,
  styles: [`
    .network-status {
      display: flex;
      min-height: 44px;
      align-items: center;
      gap: 10px;
      padding: .55rem clamp(.8rem, 2vw, 1.5rem);
      color: var(--color-text);
      background: color-mix(in srgb, var(--color-warning) 12%, var(--color-surface-solid));
      border-block-end: 1px solid var(--color-warning);
      font-size: .875rem;
    }
    :host { display: block; flex: none; }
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
