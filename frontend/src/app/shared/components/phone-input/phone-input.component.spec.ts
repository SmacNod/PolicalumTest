import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { PhoneInputComponent } from './phone-input.component';

@Component({
  standalone: true,
  imports: [FormsModule, PhoneInputComponent],
  template: `<app-phone-input [(ngModel)]="phone"></app-phone-input>`,
})
class PhoneInputHostComponent {
  phone = '';
}

describe('PhoneInputComponent', () => {
  let fixture: ComponentFixture<PhoneInputHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [PhoneInputHostComponent] }).compileComponents();
    fixture = TestBed.createComponent(PhoneInputHostComponent);
    fixture.detectChanges();
  });

  it('keeps a clean nine-digit model while presenting Peru formatting', () => {
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = '9 87-654321';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(input.value).toBe('987 654 321');
    expect(fixture.componentInstance.phone).toBe('987654321');
    expect(fixture.nativeElement.querySelector('.phone-prefix')?.textContent).toContain('+51');
  });

  it('conserva correctamente un celular pegado con prefijo internacional', () => {
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = '+51 987654321';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.phone).toBe('987654321');
    expect(input.value).toBe('987 654 321');
  });
});
