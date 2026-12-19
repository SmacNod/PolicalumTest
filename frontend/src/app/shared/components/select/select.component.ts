import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, HostListener, Input, Output, forwardRef, ChangeDetectionStrategy, ViewChild } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { SelectOption } from '../../models/ui.models';
import { IconComponent } from '../icon/icon.component';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-select',
  standalone: true,
  imports: [CommonModule, IconComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SelectComponent), multi: true }],
  template: `
    <div class="select-box">
      <button
        #trigger
        type="button"
        class="input select-trigger"
        [id]="inputId"
        [disabled]="disabled"
        [attr.aria-expanded]="open"
        [attr.aria-controls]="listId"
        aria-haspopup="listbox"
        (click)="toggle()">
        {{ currentLabel }}
      </button>
      <div class="select-menu" *ngIf="open" [id]="listId" role="listbox" [attr.aria-activedescendant]="activeOptionId">
        <div class="select-search">
          <app-icon name="search" aria-hidden="true"></app-icon>
          <input
            #searchInput
            class="input"
            type="search"
            [attr.aria-label]="'Buscar ' + placeholder"
            [value]="query"
            (input)="onQuery($event)"
            (keydown)="onSearchKeydown($event)"
            autocomplete="off"
            placeholder="Escribe para filtrar…" />
        </div>
        <button type="button" class="select-option" *ngIf="clearable" (click)="choose('')">{{ placeholder }}</button>
        <button
          type="button"
          class="select-option"
          *ngFor="let option of filtered; let index = index"
          [id]="optionId(index)"
          role="option"
          [class.is-active]="index === activeIndex"
          [attr.aria-selected]="option.value === value"
          (click)="choose(option.value)">
          {{ option.label }}
        </button>
        <p *ngIf="!filtered.length" class="field-hint" style="padding:8px 12px">Sin coincidencias</p>
      </div>
    </div>
  `,
})
export class SelectComponent implements ControlValueAccessor {
  @Input() options: SelectOption[] = [];
  @Input() placeholder = 'Seleccionar';
  @Input() inputId = '';
  @Input() clearable = true;
  @Output() search = new EventEmitter<string>();
  @ViewChild('searchInput') private searchInput?: ElementRef<HTMLInputElement>;
  @ViewChild('trigger') private trigger?: ElementRef<HTMLButtonElement>;
  open = false;
  query = '';
  value = '';
  disabled = false;
  activeIndex = -1;
  readonly listId = `select-list-${Math.random().toString(36).slice(2, 8)}`;
  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor(private readonly host: ElementRef<HTMLElement>) {}

  get filtered(): SelectOption[] {
    const options = this.options ?? [];
    const term = this.query.trim().toLowerCase();
    if (!term) return options;
    return options.filter((option) => (option?.label ?? '').toLowerCase().includes(term));
  }

  get currentLabel(): string {
    return (this.options ?? []).find((option) => option?.value === this.value)?.label || this.placeholder;
  }

  get activeOptionId(): string | null {
    return this.activeIndex >= 0 ? this.optionId(this.activeIndex) : null;
  }

  onQuery(event: Event): void {
    this.query = (event.target as HTMLInputElement).value;
    this.activeIndex = this.filtered.length ? 0 : -1;
    this.search.emit(this.query);
  }

  toggle(): void {
    if (this.disabled) return;
    this.open = !this.open;
    if (this.open) setTimeout(() => this.searchInput?.nativeElement.focus());
  }

  choose(value: string): void {
    this.value = value;
    this.onChange(value);
    this.onTouched();
    this.open = false;
    this.query = '';
    this.activeIndex = -1;
    setTimeout(() => this.trigger?.nativeElement.focus());
  }

  onSearchKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.open = false;
      setTimeout(() => this.trigger?.nativeElement.focus());
      return;
    }

    if (event.key === 'ArrowDown' && this.filtered.length) {
      event.preventDefault();
      this.activeIndex = (this.activeIndex + 1) % this.filtered.length;
      return;
    }

    if (event.key === 'ArrowUp' && this.filtered.length) {
      event.preventDefault();
      this.activeIndex = this.activeIndex <= 0 ? this.filtered.length - 1 : this.activeIndex - 1;
      return;
    }

    if (event.key === 'Enter' && this.activeIndex >= 0) {
      event.preventDefault();
      this.choose(this.filtered[this.activeIndex].value);
    }
  }

  optionId(index: number): string {
    return `${this.listId}-option-${index}`;
  }

  writeValue(value: string | null): void {
    this.value = value ?? '';
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled = disabled;
  }

  @HostListener('document:click', ['$event'])
  closeOnOutside(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.open = false;
  }
}
