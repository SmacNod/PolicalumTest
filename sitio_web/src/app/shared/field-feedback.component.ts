import { Component, HostBinding, Input } from '@angular/core';
import { AbstractControl } from '@angular/forms';

@Component({
  selector: 'app-field-feedback',
  standalone: true,
  template: `
    @if (visible() && control.errors) {
      <p class="field-feedback invalid" role="status" aria-live="polite" aria-atomic="true" [id]="id">{{ mensaje() }}</p>
    } @else if (control.pending) {
      <p class="field-feedback pending" role="status" aria-live="polite" [id]="id">Validando…</p>
    } @else if (control.valid && visible() && !control.errors && valorPresente()) {
      <p class="field-feedback valid" [id]="id">{{ valido || 'Dato válido.' }}</p>
    } @else if (ejemplo) {
      <p class="form-help" [id]="id">Ejemplo: {{ ejemplo }}.</p>
    }
  `,
})
export class FieldFeedbackComponent {
  @HostBinding('attr.id') readonly hostId = null;
  @Input({ required: true }) control!: AbstractControl;
  @Input({ required: true }) id!: string;
  @Input() etiqueta = 'Este campo';
  @Input() ejemplo = '';
  @Input() invalido = '';
  @Input() valido = '';
  @Input() submitted = false;

  visible(): boolean {
    return this.submitted || !!this.control.touched || !!this.control.dirty;
  }

  valorPresente(): boolean {
    return this.control.value !== null && this.control.value !== undefined && this.control.value !== '';
  }

  mensaje(): string {
    if (this.invalido) return this.invalido;
    const errores = this.control.errors;
    if (!errores) return '';
    if (errores['required']) return `Completa ${this.etiqueta.toLowerCase()}.`;
    if (errores['email']) return `Ingresa un correo válido.${this.ejemplo ? ` Ejemplo: ${this.ejemplo}.` : ''}`;
    if (errores['minlength']) return `${this.etiqueta} debe tener al menos ${errores['minlength'].requiredLength} caracteres.`;
    if (errores['maxlength']) return `${this.etiqueta} no puede superar ${errores['maxlength'].requiredLength} caracteres.`;
    if (errores['min']) return `${this.etiqueta} debe ser mayor o igual a ${errores['min'].min}.`;
    if (errores['max']) return `${this.etiqueta} debe ser menor o igual a ${errores['max'].max}.`;
    if (errores['pattern']) return `${this.etiqueta} no tiene el formato requerido.${this.ejemplo ? ` Ejemplo: ${this.ejemplo}.` : ''}`;
    if (errores['documento']) return 'El número debe coincidir con el tipo de documento seleccionado.';
    return `Revisa ${this.etiqueta.toLowerCase()}.`;
  }
}
