import { ChangeDetectionStrategy, Component, forwardRef, Input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'app-phone-input',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => PhoneInputComponent), multi: true }],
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
  `,
})
export class PhoneInputComponent implements ControlValueAccessor {
  @Input() inputId = '';
  @Input() ariaLabel = 'Número de celular, Perú +51';
  displayValue = '';
  disabled = false;
  private changed: (value: string) => void = () => undefined;
  private touchedCallback: () => void = () => undefined;

  onInput(event: Event): void {
    const digits = (event.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 9);
    this.displayValue = this.format(digits);
    this.changed(digits);
  }

  writeValue(value: string | null): void {
    const digits = (value ?? '').replace(/\D/g, '').slice(0, 9);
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

  private format(value: string): string {
    if (!value) return '';
    const first = value.slice(0, 3);
    const second = value.slice(3, 6);
    const third = value.slice(6, 9);
    return [first, second, third].filter(Boolean).join(' ');
  }
}
