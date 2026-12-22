import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { TabItem } from '../../models/ui.models';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-tabs',
  standalone: true,
  imports: [CommonModule],
  styles: ':host { display: block; min-width: 0; max-width: 100%; }',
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
  `,
})
export class TabsComponent {
  @Input() tabs: TabItem[] = [];
  @Input() active = '';
  @Input() label = 'Vistas del módulo';
  @Output() activeChange = new EventEmitter<string>();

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
