import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, Injectable, Input, OnInit, forwardRef, inject } from '@angular/core';
import { AbstractControl, ControlValueAccessor, FormsModule, NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator } from '@angular/forms';
import { map, shareReplay } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SelectOption } from '../../models/ui.models';
import { SelectComponent } from '../select/select.component';

interface Ubigeo {
  codigo: string;
  departamento: string;
  provincia: string;
  distrito: string;
}

@Injectable({ providedIn: 'root' })
export class UbigeosService {
  readonly options$ = inject(HttpClient).get<Ubigeo[]>(environment.apiUrl + '/api/v1/ubigeos').pipe(
    map(rows => rows.map(row => ({
      value: row.codigo,
      label: row.codigo + ' · ' + row.distrito + ' / ' + row.provincia + ' / ' + row.departamento,
    }))),
    shareReplay(1),
  );
}

@Component({
  selector: 'app-ubigeo-select',
  standalone: true,
  imports: [FormsModule, SelectComponent],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => UbigeoSelectComponent), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => UbigeoSelectComponent), multi: true },
  ],
  template: `
    <app-select [inputId]="inputId" [options]="options" [placeholder]="loading ? 'Cargando distritos…' : 'Seleccionar distrito'"
      [ngModel]="value" (ngModelChange)="choose($event)" [ngModelOptions]="{standalone: true}"
      [disabled]="disabled || loading || failed"></app-select>
    @if (failed) {
      <small role="alert">No se pudo cargar el catálogo INEI. <button type="button" class="btn btn-ghost btn-sm" (click)="load()">Reintentar</button></small>
    }
    @if (!loading && !failed && value && !codes.has(value)) {
      <small role="alert">El código guardado ({{ value }}) no pertenece al catálogo. Selecciona un distrito.</small>
    }
  `,
})
export class UbigeoSelectComponent implements ControlValueAccessor, Validator, OnInit {
  @Input() inputId = '';
  options: SelectOption[] = [];
  codes = new Set<string>();
  value = '';
  disabled = false;
  loading = true;
  failed = false;
  private readonly service = inject(UbigeosService);
  private readonly cdr = inject(ChangeDetectorRef);
  private change = (_value: string) => {};
  private touched = () => {};
  private validateChange = () => {};

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.failed = false;
    this.validateChange();
    this.service.options$.subscribe({
      next: options => {
        this.options = options;
        this.codes = new Set(options.map(option => option.value));
        this.loading = false;
        this.validateChange();
        this.cdr.markForCheck();
      },
      error: () => {
        this.failed = true;
        this.loading = false;
        this.validateChange();
        this.cdr.markForCheck();
      },
    });
  }

  choose(value: string): void {
    this.value = value;
    this.change(value);
    this.touched();
  }

  writeValue(value: string | null): void { this.value = value ?? ''; }
  registerOnChange(fn: (value: string) => void): void { this.change = fn; }
  registerOnTouched(fn: () => void): void { this.touched = fn; }
  setDisabledState(disabled: boolean): void { this.disabled = disabled; }
  registerOnValidatorChange(fn: () => void): void { this.validateChange = fn; }
  validate(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    return this.loading || this.failed || !this.codes.has(control.value) ? { ubigeo: true } : null;
  }
}
