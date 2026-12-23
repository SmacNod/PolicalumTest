import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormFieldComponent } from './form-field.component';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, FormFieldComponent],
  template: `
    <app-form-field label="Correo" inputId="test-email" [error]="error">
      <input id="test-email" type="email" [formControl]="control">
    </app-form-field>
  `,
})
class FormFieldHostComponent {
  readonly control = new FormControl('', Validators.required);
  error: string | null = null;
}

describe('FormFieldComponent accessibility', () => {
  let fixture: ComponentFixture<FormFieldHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [FormFieldHostComponent] }).compileComponents();
    fixture = TestBed.createComponent(FormFieldHostComponent);
    fixture.detectChanges();
  });

  it('links the visible inline error to the field and exposes invalid state', () => {
    fixture.componentInstance.error = 'Este campo es obligatorio.';
    fixture.detectChanges();
    fixture.componentInstance.control.markAsTouched();
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    const error = fixture.nativeElement.querySelector('.field-error') as HTMLElement;
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(error.id);
    expect(error.textContent?.trim()).toBe('Este campo es obligatorio.');
  });

  it('muestra el error del control proyectado aunque el formulario no declare un error manual', () => {
    fixture.componentInstance.control.markAsTouched();
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(fixture.nativeElement.querySelector('.field-error')?.textContent).toContain('obligatorio');
    fixture.componentInstance.control.setValue('usuario@example.com');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.field-error')).toBeNull();
  });
});
