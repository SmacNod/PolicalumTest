import { Component, Input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { paymentMethodPresentation } from '../../utils/payment-methods';

@Component({
  selector: 'app-payment-method',
  standalone: true,
  imports: [IconComponent],
  template: `
    <span
      class="payment-method-chip"
      role="img"
      [attr.data-payment-method]="presentation.code"
      [attr.aria-label]="presentation.label"
      [attr.title]="presentation.label">
      <app-icon [name]="presentation.icon" aria-hidden="true"></app-icon>
    </span>
  `,
})
export class PaymentMethodComponent {
  @Input({ required: true }) method: string | undefined = '';

  get presentation() {
    return paymentMethodPresentation(this.method);
  }
}
