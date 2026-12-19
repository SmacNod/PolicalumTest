import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-truncate-text',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="truncate-copy">{{ visibleText }}</p>
    <button
      *ngIf="isLong"
      type="button"
      class="truncate-toggle"
      [attr.aria-expanded]="expanded"
      (click)="expanded = !expanded">
      {{ expanded ? 'Leer menos' : 'Leer más' }}
    </button>
  `,
})
export class TruncateTextComponent {
  @Input() text = '';
  @Input() limit = 140;
  expanded = false;

  get isLong(): boolean {
    return this.text.length > this.limit;
  }

  get visibleText(): string {
    return this.isLong && !this.expanded ? `${this.text.slice(0, this.limit).trim()}…` : this.text;
  }
}
