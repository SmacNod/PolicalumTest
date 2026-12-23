import { CommonModule } from '@angular/common';
import { AfterViewChecked, Component, ContentChild, ElementRef, Input, ChangeDetectionStrategy } from '@angular/core';
import { NgControl, Validators } from '@angular/forms';
import { fieldError } from '../../utils/feedback';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-form-field',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="field" [class.field-invalid]="!!visibleError">
      <label class="field-label" [attr.for]="inputId">
        {{ label }}
        <span *ngIf="isRequired" class="req" aria-hidden="true">*</span>
      </label>
      <ng-content></ng-content>
      <p *ngIf="visibleError" class="field-error" [id]="messageId" role="alert">{{ visibleError }}</p>
      <p *ngIf="hint" class="field-hint" [id]="hintId">{{ hint }}</p>
    </div>
  `,
})
export class FormFieldComponent implements AfterViewChecked {
  @Input() label = '';
  @Input() inputId = '';
  @Input() hint = '';
  @Input() error: string | null = null;
  @Input() required = false;
  @ContentChild(NgControl, { descendants: true }) private ngControl?: NgControl;
  private readonly instanceId = Math.random().toString(36).slice(2, 8);

  constructor(private readonly host: ElementRef<HTMLElement>) {}

  get visibleError(): string | null {
    return this.error || fieldError(this.ngControl?.control ?? null);
  }

  get isRequired(): boolean {
    return this.required || !!this.ngControl?.control?.hasValidator(Validators.required);
  }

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
    const labelledField = this.inputId
      ? Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[id]')).find((element) => element.id === this.inputId)
      : undefined;
    const field = labelledField ?? this.host.nativeElement.querySelector<HTMLElement>('input, select, textarea, button');
    if (!field) return;

    field.setAttribute('aria-invalid', this.visibleError ? 'true' : 'false');
    if (this.isRequired) field.setAttribute('aria-required', 'true');
    else field.removeAttribute('aria-required');
    const previous = (field.getAttribute('aria-describedby') ?? '').split(/\s+/)
      .filter(id => id && id !== this.messageId && id !== this.hintId);
    const description = [...previous, this.visibleError ? this.messageId : null, this.hint ? this.hintId : null].filter(Boolean).join(' ');
    if (description) field.setAttribute('aria-describedby', description);
    else field.removeAttribute('aria-describedby');
  }
}
