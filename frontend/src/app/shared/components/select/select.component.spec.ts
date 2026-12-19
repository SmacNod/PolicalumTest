import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { SelectOption } from '../../models/ui.models';
import { SelectComponent } from './select.component';

@Component({
  standalone: true,
  imports: [FormsModule, SelectComponent],
  template: `<app-select [options]="options" [(ngModel)]="value"></app-select>`,
})
class SelectHostComponent {
  options: SelectOption[] = [
    { value: 'peru', label: 'Perú' },
    { value: 'chile', label: 'Chile' },
    { value: 'colombia', label: 'Colombia' },
  ];
  value = '';
}

describe('SelectComponent', () => {
  let fixture: ComponentFixture<SelectHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SelectHostComponent] }).compileComponents();
    fixture = TestBed.createComponent(SelectHostComponent);
    fixture.detectChanges();
  });

  it('selects the highlighted filtered option with the keyboard', () => {
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('.select-box > button')?.click();
    fixture.detectChanges();

    const search = root.querySelector<HTMLInputElement>('.select-menu input[type="search"]')!;
    search.value = 'co';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();

    expect(fixture.componentInstance.value).toBe('colombia');
    expect(root.querySelector('.select-menu')).toBeNull();
    expect(root.querySelector('.select-box > button')?.textContent?.trim()).toBe('Colombia');
  });

  it('restores focus to the trigger after Escape or selection', async () => {
    const root = fixture.nativeElement as HTMLElement;
    const trigger = root.querySelector<HTMLButtonElement>('.select-box > button')!;
    trigger.click();
    fixture.detectChanges();
    const search = root.querySelector<HTMLInputElement>('.select-menu input[type="search"]')!;

    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    expect(document.activeElement).toBe(trigger);

    trigger.click();
    fixture.detectChanges();
    const option = root.querySelectorAll<HTMLButtonElement>('.select-option')[1];
    option.click();
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    expect(document.activeElement).toBe(trigger);
  });
});
