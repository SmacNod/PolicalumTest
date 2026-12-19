import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { ModalComponent } from '../modal/modal.component';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [ModalComponent, IconComponent],
  template: `
    <app-modal [open]="open" [title]="title" size="sm" [closable]="!loading" (closed)="cancel.emit()">
      <div class="confirm-message" [class.confirm-danger]="danger">
        <span class="confirm-icon" aria-hidden="true">
          <app-icon [name]="danger ? 'alert' : 'check'"></app-icon>
        </span>
        <p>{{ message }}</p>
      </div>
      <div modalFooter class="confirm-actions">
        <button type="button" class="btn btn-ghost confirm-cancel" (click)="cancel.emit()" [disabled]="loading">Cancelar</button>
        <button type="button" class="btn confirm-primary" [class.btn-danger]="danger" [class.btn-primary]="!danger" (click)="confirm.emit()" [disabled]="loading">
          {{ loading ? 'Procesando…' : confirmLabel }}
        </button>
      </div>
    </app-modal>
  `,
})
export class ConfirmDialogComponent {
  @Input() open = false;
  @Input() title = 'Confirmar';
  @Input() message = '¿Deseas continuar?';
  @Input() confirmLabel = 'Confirmar';
  @Input() danger = true;
  @Input() loading = false;
  @Output() confirm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();
}
