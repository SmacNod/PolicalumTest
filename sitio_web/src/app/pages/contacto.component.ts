import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { EmpresaStore } from '../core/empresa.store';
import { PortalApi, mensajeError } from '../core/portal.api';
import { ClienteCuentaService } from '../core/cliente-cuenta.service';
import { FieldFeedbackComponent } from '../shared/field-feedback.component';
import { ayudaDocumento, documentoIdentidad } from '../shared/documento.validator';

@Component({
  selector: 'app-contacto',
  imports: [ReactiveFormsModule, FieldFeedbackComponent],
  templateUrl: './contacto.component.html',
  styleUrl: './contacto.component.css',
})
export class ContactoComponent {
  private readonly api = inject(PortalApi);
  private readonly cuenta = inject(ClienteCuentaService);
  readonly marca = inject(EmpresaStore);
  readonly enviado = signal(false);
  readonly error = signal('');
  readonly enviando = signal(false);
  readonly intentado = signal(false);
  readonly form = inject(FormBuilder).nonNullable.group({
    tipo: ['CONSULTA', Validators.required],
    nombre: ['', [Validators.required, Validators.maxLength(120)]],
    documentoTipo: ['DNI'],
    documentoNumero: ['', [Validators.maxLength(20), documentoIdentidad('documentoTipo')]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    telefono: ['', [Validators.required, Validators.pattern(/^[0-9+()\- ]{6,20}$/)]],
    empresa: ['', Validators.maxLength(150)],
    direccion: ['', Validators.maxLength(200)],
    bien: ['', Validators.maxLength(160)],
    monto: ['', Validators.maxLength(40)],
    pedido: ['', [Validators.required, Validators.maxLength(1000)]],
    mensaje: ['', [Validators.required, Validators.maxLength(2000)]],
    website: [''],
  });
  readonly ayudaDocumento = ayudaDocumento;

  constructor() {
    const sesion = this.cuenta.sesion();
    if (sesion) this.form.patchValue({
      nombre: sesion.nombre, correo: sesion.email, telefono: sesion.telefono ?? '',
      documentoNumero: sesion.documento ?? '',
      documentoTipo: sesion.documento?.length === 11 ? 'RUC' : 'DNI',
    });
    this.form.controls.tipo.valueChanges.subscribe((tipo) => this.ajustar(tipo));
    this.form.controls.documentoTipo.valueChanges.subscribe(() => this.form.controls.documentoNumero.updateValueAndValidity());
  }

  esLibro(): boolean {
    const tipo = this.form.controls.tipo.value;
    return tipo === 'RECLAMO' || tipo === 'QUEJA';
  }

  enviar(): void {
    this.intentado.set(true);
    this.ajustar(this.form.controls.tipo.value);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set(this.esLibro()
        ? 'Completa nombre, documento, correo, teléfono, dirección, el producto o servicio, el pedido y el detalle.'
        : 'Completa nombre, correo, teléfono, el pedido y el detalle.');
      window.setTimeout(() => document.querySelector<HTMLElement>('.libro-form .ng-invalid:not(form)')?.focus(), 0);
      return;
    }
    this.enviando.set(true);
    this.error.set('');
    const valor = this.form.getRawValue();
    this.api.contacto({
      tipo: valor.tipo,
      nombre: valor.nombre,
      documentoTipo: valor.documentoTipo || undefined,
      documentoNumero: valor.documentoNumero || undefined,
      correo: valor.correo,
      telefono: valor.telefono,
      empresa: valor.empresa || undefined,
      direccion: valor.direccion || undefined,
      bien: valor.bien || undefined,
      monto: valor.monto || undefined,
      pedido: valor.pedido,
      mensaje: valor.mensaje,
      website: valor.website,
    }, this.cuenta.token()).subscribe({
      next: () => {
        this.enviando.set(false);
        this.enviado.set(true);
        this.form.reset({ tipo: 'CONSULTA', documentoTipo: 'DNI' });
      },
      error: (error: unknown) => {
        this.enviando.set(false);
        this.error.set(mensajeError(error));
      },
    });
  }

  private ajustar(tipo: string): void {
    const libro = tipo === 'RECLAMO' || tipo === 'QUEJA';
    this.exigir('documentoNumero', libro, 20);
    this.exigir('direccion', libro, 200);
    this.exigir('bien', libro, 160);
  }

  private exigir(campo: 'documentoNumero' | 'direccion' | 'bien', obligatorio: boolean, tope: number): void {
    const control = this.form.controls[campo];
    const validadores = [Validators.maxLength(tope), ...(campo === 'documentoNumero' ? [documentoIdentidad('documentoTipo')] : [])];
    control.setValidators(obligatorio ? [Validators.required, ...validadores] : validadores);
    control.updateValueAndValidity({ emitEvent: false });
  }
}
