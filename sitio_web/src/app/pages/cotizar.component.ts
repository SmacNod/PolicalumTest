import { Component, OnInit, effect, inject, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CarritoService } from '../core/carrito.service';
import { CmsStore } from '../core/cms.store';
import { EmpresaStore } from '../core/empresa.store';
import { CotizacionCreada, FormatoCotizacion, LineaCarrito, VistaCotizacion } from '../core/models';
import { PortalApi, mensajeError, pen } from '../core/portal.api';
import { ClienteCuentaService } from '../core/cliente-cuenta.service';
import { FieldFeedbackComponent } from '../shared/field-feedback.component';

@Component({
  selector: 'app-cotizar',
  imports: [ReactiveFormsModule, RouterLink, FieldFeedbackComponent],
  templateUrl: './cotizar.component.html',
  styleUrl: './cotizar.component.css',
})
export class CotizarComponent implements OnInit {
  private readonly api = inject(PortalApi);
  private readonly cms = inject(CmsStore);
  private readonly cuenta = inject(ClienteCuentaService);
  readonly carrito = inject(CarritoService);
  readonly marca = inject(EmpresaStore);
  readonly pen = pen;
  readonly formato = signal<FormatoCotizacion | null>(null);
  readonly vista = signal<VistaCotizacion | null>(null);
  readonly enviando = signal(false);
  readonly calculando = signal(false);
  readonly error = signal('');
  readonly intentado = signal(false);
  readonly paso = signal<1 | 2 | 3>(1);
  readonly creada = signal<CotizacionCreada | null>(null);
  private vistaPayload: ReturnType<CotizarComponent['crearPayloadVista']> | null = null;
  readonly form = inject(FormBuilder).nonNullable.group({
    ruc: ['', [Validators.required, Validators.pattern(/^(?:\d{8}|\d{11})$/)]],
    razonSocial: ['', [Validators.required, Validators.maxLength(200)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    telefono: ['', [Validators.required, Validators.pattern(/^[0-9+()\- ]{6,20}$/)]],
    distrito: ['', Validators.required],
    observaciones: ['', Validators.maxLength(2000)],
    website: [''],
  });

  constructor() {
    effect(() => {
      const secuencia = this.cms.cambiosPublicos();
      const invalidacion = this.cms.invalidacion?.();
      if (secuencia > 0 && (!invalidacion || invalidacion.tipo === 'general' ||
        invalidacion.tipo === 'catalogo' || invalidacion.tipo === 'servicios')) {
        untracked(() => this.cargarFormato(true));
      }
    });
  }

  ngOnInit(): void {
    const sesion = this.cuenta.sesion();
    if (sesion) {
      this.form.patchValue({
        ruc: sesion.documento ?? '',
        razonSocial: sesion.nombre,
        correo: sesion.email,
        telefono: sesion.telefono ?? '',
      });
    }
    this.cargarFormato();
  }

  private cargarFormato(silencioso = false): void {
    this.api.formatoCotizacion().subscribe({
      next: (formato) => {
        const anterior = this.formato();
        if (silencioso && anterior && JSON.stringify(anterior) !== JSON.stringify(formato) && this.vista()) {
          this.vista.set(null);
          this.vistaPayload = null;
          this.error.set('Las reglas de cotización cambiaron en el ERP. Recalcula antes de enviar.');
        }
        this.formato.set(formato);
      },
      error: () => {
        if (!silencioso) this.error.set('No se pudo cargar el formato de cotización del ERP.');
      },
    });
  }

  lineas(): LineaCarrito[] {
    return this.carrito.snapshot();
  }

  realizar(): void {
    this.intentado.set(true);
    this.error.set('');
    this.vista.set(null);
    this.vistaPayload = null;
    if (!this.lineas().length) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Revisa el documento, el nombre o razón social, el correo, el teléfono y el distrito.');
      window.setTimeout(() => document.querySelector<HTMLElement>('.quote-form .ng-invalid:not(form)')?.focus(), 0);
      return;
    }
    this.calculando.set(true);
    const payload = this.crearPayloadVista();
    this.api.vistaCotizacion(payload).subscribe({
      next: (vista) => {
        this.vista.set(vista);
        this.vistaPayload = payload;
        this.paso.set(2);
        this.calculando.set(false);
      },
      error: (error: unknown) => {
        this.calculando.set(false);
        this.error.set(mensajeError(error));
      },
    });
  }

  enviar(): void {
    if (this.enviando() || this.form.invalid || !this.lineas().length || !this.vista()) return;
    const payload = this.crearPayloadVista();
    if (!this.vistaPayload || JSON.stringify(payload) !== JSON.stringify(this.vistaPayload)) {
      this.vista.set(null);
      this.vistaPayload = null;
      this.error.set('Cambiaste el distrito o los productos. Realiza la cotización nuevamente antes de enviarla.');
      return;
    }
    this.enviando.set(true);
    this.error.set('');
    const valor = this.form.getRawValue();
    this.api.cotizar({
      ruc: valor.ruc,
      razonSocial: valor.razonSocial,
      correo: valor.correo,
      telefono: valor.telefono,
      distrito: payload.distrito,
      observaciones: valor.observaciones || undefined,
      website: valor.website,
      lineas: payload.lineas,
    }, this.cuenta.token()).subscribe({
      next: (creada) => {
        this.creada.set(creada);
        this.paso.set(3);
        this.enviando.set(false);
        this.carrito.vaciar();
      },
      error: (error: unknown) => {
        this.enviando.set(false);
        this.error.set(mensajeError(error));
      },
    });
  }

  revisarDatos(): void {
    this.paso.set(1);
  }

  revisarResumen(): void {
    if (this.vista()) this.paso.set(2);
  }

  private crearPayloadVista() {
    return {
      distrito: this.form.controls.distrito.value,
      lineas: this.lineas().map((linea) => ({
        productoId: linea.productoId,
        fraccionId: linea.fraccionId || undefined,
        cantidad: linea.cantidad,
      })),
    };
  }

  whatsapp(creada: CotizacionCreada): string | null {
    const numero = this.marca.empresa().whatsapp;
    if (!numero) return null;
    const texto = `Hola POLICALUM, acabo de enviar la cotización de ${creada.clienteNombre ?? 'mi empresa'} por ${pen(creada.total)}. Quedo atento.`;
    return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
  }

  imprimir(): void {
    window.print();
  }

  pdf(): void {
    const id = this.creada()?.id;
    if (!id) return;
    this.api.pdfCotizacion(id, this.cuenta.token()).subscribe({
      next: (pdf) => {
        const url = URL.createObjectURL(pdf);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = `cotizacion-${id}.pdf`;
        enlace.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      error: (error) => this.error.set(mensajeError(error)),
    });
  }
}
