import { CommonModule } from '@angular/common';
import { AfterViewChecked, Component, ElementRef, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-form-field',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="field" [class.field-invalid]="!!error">
      <label class="field-label" [attr.for]="inputId">
        {{ label }}
        <span *ngIf="required" class="req" aria-hidden="true">*</span>
      </label>
      <ng-content></ng-content>
      <p *ngIf="error" class="field-error" [id]="messageId" role="alert">{{ error }}</p>
      <p *ngIf="hint && !error" class="field-hint" [id]="hintId">{{ hint }}</p>
    </div>
  `,
})
export class FormFieldComponent implements AfterViewChecked {
  @Input() label = '';
  @Input() inputId = '';
  @Input() hint = '';
  @Input() error: string | null = null;
  @Input() required = false;
  private readonly instanceId = Math.random().toString(36).slice(2, 8);

  constructor(private readonly host: ElementRef<HTMLElement>) {}

  get messageId(): string {
    return `${this.inputId || `field-${this.instanceId}`}-error`;
  }

  get hintId(): string {
    return `${this.inputId || `field-${this.instanceId}`}-hint`;
  }

  ngAfterViewChecked(): void {
    this.syncAccessibility();
  }

  private syncAccessibility(): void {
    const field = this.inputId
      ? Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[id]')).find((element) => element.id === this.inputId)
      : this.host.nativeElement.querySelector<HTMLElement>('input, select, textarea, button');
    if (!field) return;

    field.setAttribute('aria-invalid', this.error ? 'true' : 'false');
    const description = this.error ? this.messageId : this.hint ? this.hintId : null;
    if (description) field.setAttribute('aria-describedby', description);
    else field.removeAttribute('aria-describedby');
  }
}
