import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy, inject } from '@angular/core';
import { Router } from '@angular/router';
import { espacioErp } from '../../../layout/espacios-erp';
import { VISTAS_ERP } from '../../../layout/vistas-erp';
import { TabItem } from '../../models/ui.models';
import { IconComponent } from '../icon/icon.component';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-tabs',
  standalone: true,
  imports: [CommonModule, IconComponent],
  styles: ':host { display: block; min-width: 0; max-width: 100%; }',
  host: { '[attr.data-view]': 'vista ? active : null', '[attr.data-view-kind]': 'vista?.[0] ?? null' },
  template: `
    <div class="tabs" role="tablist" [attr.aria-label]="label" (keydown)="navegar($event)">
      <button
        *ngFor="let tab of tabs"
        type="button"
        class="tab"
        role="tab"
        [class.active]="tab.id === active"
        [attr.aria-selected]="tab.id === active"
        [tabIndex]="tab.id === foco ? 0 : -1"
        (click)="activeChange.emit(tab.id)">
        {{ tab.label }}
      </button>
    </div>
    @if (vista; as orientacion) {
      <div class="erp-tab-context" aria-live="polite">
        <app-icon [name]="orientacion[1]" aria-hidden="true"></app-icon>
        <p>{{ orientacion[2] }}</p>
      </div>
    }
  `,
})
export class TabsComponent {
  private readonly router = inject(Router, { optional: true });
  @Input() tabs: TabItem[] = [];
  @Input() active = '';
  @Input() label = 'Vistas del módulo';
  @Output() activeChange = new EventEmitter<string>();

  get vista() {
    return VISTAS_ERP[espacioErp(this.router?.url ?? '/').modulo]?.[this.active];
  }

  get foco(): string | undefined {
    return this.tabs.some(tab => tab.id === this.active) ? this.active : this.tabs[0]?.id;
  }

  navegar(event: KeyboardEvent): void {
    const botones = Array.from((event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const actual = botones.indexOf(event.target as HTMLButtonElement);
    if (actual < 0) return;
    const ultimo = botones.length - 1;
    const siguiente = event.key === 'Home' ? 0 : event.key === 'End' ? ultimo
      : event.key === 'ArrowRight' ? (actual === ultimo ? 0 : actual + 1)
        : event.key === 'ArrowLeft' ? (actual === 0 ? ultimo : actual - 1) : null;
    if (siguiente === null) return;
    event.preventDefault();
    botones[siguiente].focus();
    this.activeChange.emit(this.tabs[siguiente].id);
  }
}
