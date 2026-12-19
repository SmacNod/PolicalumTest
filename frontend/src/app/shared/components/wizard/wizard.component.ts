import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-wizard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, IconComponent],
  template: `
    <section class="wizard" [attr.aria-label]="'Formulario por pasos: ' + status">
      <header class="wizard-header">
        <p class="wizard-status" aria-live="polite">{{ status }}</p>
        <ol class="wizard-steps" aria-label="Progreso del formulario">
          <li
            *ngFor="let step of steps; let index = index"
            class="wizard-step"
            [class.is-complete]="index < currentStep"
            [class.is-active]="index === currentStep"
            [attr.aria-current]="index === currentStep ? 'step' : null">
            <span class="wizard-step-marker">
              <app-icon *ngIf="index < currentStep" name="check" aria-hidden="true"></app-icon>
              <span *ngIf="index >= currentStep">{{ index + 1 }}</span>
            </span>
            <span class="wizard-step-label">{{ step }}</span>
          </li>
        </ol>
      </header>
      <div class="wizard-body"><ng-content></ng-content></div>
      <footer class="wizard-actions">
        <button
          *ngIf="showCancel"
          type="button"
          class="btn btn-ghost wizard-cancel"
          (click)="cancel.emit()"
          [disabled]="busy">
          Cancelar
        </button>
        <button
          type="button"
          class="btn btn-ghost wizard-back"
          (click)="back.emit()"
          [disabled]="currentStep === 0 || busy">
          {{ backLabel }}
        </button>
        <button
          type="button"
          class="btn btn-primary wizard-next"
          (click)="next.emit()"
          [disabled]="busy || !canContinue">
          {{ busy ? 'Procesando…' : isLast ? finishLabel : nextLabel }}
        </button>
      </footer>
    </section>
  `,
})
export class WizardComponent {
  @Input() steps: string[] = [];
  @Input() currentStep = 0;
  @Input() nextLabel = 'Siguiente';
  @Input() finishLabel = 'Finalizar';
  @Input() backLabel = 'Anterior';
  @Input() canContinue = true;
  @Input() busy = false;
  @Input() showCancel = false;
  @Output() next = new EventEmitter<void>();
  @Output() back = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();

  get isLast(): boolean {
    return this.currentStep >= this.steps.length - 1;
  }

  get status(): string {
    return `Paso ${Math.min(this.currentStep + 1, this.steps.length)}/${this.steps.length}`;
  }
}
