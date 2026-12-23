import { ChangeDetectionStrategy, Component, forwardRef, Input } from '@angular/core';
import { AbstractControl, ControlValueAccessor, NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator } from '@angular/forms';

@Component({
  selector: 'app-phone-input',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => PhoneInputComponent), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => PhoneInputComponent), multi: true },
  ],
  template: `
    <div class="phone-input">
      <span class="phone-prefix" aria-hidden="true"><strong>PE</strong> +51</span>
      <input
        class="input"
        type="tel"
        inputmode="numeric"
        autocomplete="tel-national"
        placeholder="999 999 999"
        [id]="inputId"
        [value]="displayValue"
        [disabled]="disabled"
        [attr.aria-label]="ariaLabel"
        (input)="onInput($event)"
        (blur)="touched()"
      />
    </div>
    <small class="field-hint">Celular peruano: 9 dígitos, empieza por 9. El prefijo +51 ya está incluido.</small>
  `,
})
export class PhoneInputComponent implements ControlValueAccessor, Validator {
  @Input() inputId = '';
  @Input() ariaLabel = 'Número de celular, Perú +51';
  displayValue = '';
  disabled = false;
  private changed: (value: string) => void = () => undefined;
  private touchedCallback: () => void = () => undefined;

  onInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = this.digitosNacionales(input.value);
    this.displayValue = this.format(digits);
    input.value = this.displayValue;
    this.changed(digits);
  }

  writeValue(value: string | null): void {
    const digits = this.digitosNacionales(value ?? '');
    this.displayValue = this.format(digits);
  }

  registerOnChange(fn: (value: string) => void): void {
    this.changed = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.touchedCallback = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled = disabled;
  }

  touched(): void {
    this.touchedCallback();
  }

  validate(control: AbstractControl): ValidationErrors | null {
    const valor = this.digitosNacionales(String(control.value ?? ''));
    return !valor || /^9\d{8}$/.test(valor) ? null : { celularPeru: true };
  }

  private digitosNacionales(value: string): string {
    const digits = value.replace(/\D/g, '');
    return digits.length === 11 && digits.startsWith('51') ? digits.slice(2) : digits;
  }

  private format(value: string): string {
    if (!value) return '';
    const first = value.slice(0, 3);
    const second = value.slice(3, 6);
    const third = value.slice(6);
    return [first, second, third].filter(Boolean).join(' ');
  }
}
