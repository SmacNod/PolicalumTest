import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

interface PasswordRule {
  label: string;
  test: (value: string) => boolean;
}

@Component({
  selector: 'app-password-rules',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="password-rules" aria-label="Requisitos de contraseña">
      <li
        *ngFor="let rule of rules"
        class="password-rule"
        [class.is-met]="rule.test(value)">
        <span aria-hidden="true">{{ rule.test(value) ? '✓' : '•' }}</span>
        {{ rule.label }}
      </li>
    </ul>
  `,
})
export class PasswordRulesComponent {
  @Input() value = '';
  readonly rules: PasswordRule[] = [
    { label: 'Al menos 8 caracteres', test: (value) => value.length >= 8 },
    { label: 'Una letra mayúscula', test: (value) => /[A-Z]/.test(value) },
    { label: 'Una letra minúscula', test: (value) => /[a-z]/.test(value) },
    { label: 'Un número', test: (value) => /\d/.test(value) },
    { label: 'Un símbolo permitido', test: (value) => /[@#$%^&+=!_]/.test(value) },
  ];
}
