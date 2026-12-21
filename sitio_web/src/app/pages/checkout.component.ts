import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { CarritoService } from '../core/carrito.service';
import { ClienteCuentaService } from '../core/cliente-cuenta.service';
import { PedidoWeb, SedePublica } from '../core/models';
import { PortalApi, mensajeError, pen } from '../core/portal.api';
import { FieldFeedbackComponent } from '../shared/field-feedback.component';

declare global {
  interface Window {
    Izipay?: new (args: { config: Record<string, unknown> }) => {
      LoadForm(args: { authorization: string; keyRSA: string; callbackResponse: (respuesta: unknown) => void }): void;
    };
  }
}

@Component({
  selector: 'app-checkout',
  imports: [ReactiveFormsModule, RouterLink, FieldFeedbackComponent],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.css',
})
export class CheckoutComponent implements OnInit {
  private readonly api = inject(PortalApi);
  private readonly cuenta = inject(ClienteCuentaService);
  private readonly carrito = inject(CarritoService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  readonly pen = pen;
  readonly paso = signal(1);
  readonly sedes = signal<SedePublica[]>([]);
  readonly pedido = signal<PedidoWeb | null>(null);
  readonly ocupado = signal(false);
  readonly error = signal('');
  readonly intentado = signal(false);
  readonly lineas = this.carrito.snapshot();
  readonly totalLocal = this.lineas.reduce((suma, linea) => suma + linea.precio * linea.cantidad, 0);
  readonly cotizacionId = signal(this.route.snapshot.queryParamMap.get('cotizacion') ?? '');
  readonly datos = this.fb.nonNullable.group({
    sedeId: ['', Validators.required],
    tipoDocumento: ['DNI', Validators.required],
    numeroDocumento: ['', [Validators.required, Validators.pattern(/^\d{8,11}$/)]],
    modalidad: ['RECOJO' as 'RECOJO' | 'DOMICILIO' | 'AGENCIA', Validators.required],
    distrito: [''],
    direccion: ['', Validators.maxLength(255)],
    observaciones: ['', Validators.maxLength(2000)],
  });

  ngOnInit(): void {
    const sesion = this.cuenta.sesion();
    if (sesion?.documento) {
      this.datos.controls.numeroDocumento.setValue(sesion.documento);
      this.datos.controls.tipoDocumento.setValue(sesion.documento.length === 11 ? 'RUC' : 'DNI');
    }
    this.api.sedes().subscribe({
      next: (sedes) => {
        this.sedes.set(sedes);
        if (sedes[0]?.id) this.datos.controls.sedeId.setValue(sedes[0].id);
      },
      error: (error) => this.error.set(mensajeError(error)),
    });
  }

  siguiente(): void {
    this.intentado.set(true);
    if (this.paso() === 1) {
      if ((!this.lineas.length && !this.cotizacionId()) || !this.datos.controls.sedeId.valid
        || this.datos.controls.numeroDocumento.invalid || this.datos.controls.tipoDocumento.invalid) {
        this.datos.markAllAsTouched();
        this.enfocarInvalido();
        this.error.set('Selecciona una sede para continuar.');
        return;
      }
      this.error.set('');
      this.intentado.set(false);
      this.ocupado.set(true);
      const valor = this.datos.getRawValue();
      this.cuenta.completarPerfil({
        tipoDocumento: valor.tipoDocumento,
        numeroDocumento: valor.numeroDocumento,
        direccion: valor.direccion || undefined,
        telefono: this.cuenta.sesion()?.telefono ?? '',
      }).subscribe({
        next: () => { this.ocupado.set(false); this.paso.set(2); },
        error: (error: unknown) => { this.ocupado.set(false); this.error.set(mensajeError(error)); },
      });
      return;
    }
    if (this.paso() === 2) {
      if (this.datos.controls.modalidad.value !== 'RECOJO' &&
          (!this.datos.controls.distrito.value.trim() || !this.datos.controls.direccion.value.trim())) {
        this.datos.markAllAsTouched();
        this.enfocarInvalido();
        this.error.set('Indica distrito y dirección para despacho.');
        return;
      }
      this.error.set('');
      this.intentado.set(false);
      this.paso.set(3);
    }
  }

  anterior(): void {
    this.error.set('');
    this.intentado.set(false);
    this.paso.update((paso) => Math.max(1, paso - 1));
  }

  crearPedido(): void {
    if (this.ocupado() || (!this.lineas.length && !this.cotizacionId())) return;
    this.ocupado.set(true);
    this.error.set('');
    const valor = this.datos.getRawValue();
    const solicitud = this.cotizacionId()
      ? this.api.pedidoDesdeCotizacion(this.cotizacionId(), {
          modalidadEntrega: valor.modalidad,
          distrito: valor.distrito || undefined,
          direccionEntrega: valor.direccion || undefined,
          observaciones: valor.observaciones || undefined,
        }, this.cuenta.token())
      : this.api.crearPedido({
      sedeId: valor.sedeId,
      modalidadEntrega: valor.modalidad,
      distrito: valor.distrito || undefined,
      direccionEntrega: valor.direccion || undefined,
      observaciones: valor.observaciones || undefined,
      lineas: this.lineas.map((linea) => ({
        productoId: linea.productoId, fraccionId: linea.fraccionId || undefined, cantidad: linea.cantidad,
      })),
    }, this.cuenta.token());
    solicitud.subscribe({
      next: (pedido) => {
        this.pedido.set(pedido);
        this.ocupado.set(false);
      },
      error: (error: unknown) => {
        this.ocupado.set(false);
        this.error.set(mensajeError(error));
      },
    });
  }

  pagar(): void {
    const pedido = this.pedido();
    if (!pedido || this.ocupado()) return;
    this.ocupado.set(true);
    this.api.iniciarIzipay(pedido.id, this.cuenta.token()).subscribe({
      next: (checkout) => {
        this.cargarSdk(checkout.checkoutScript)
          .then(() => {
            if (!window.Izipay) throw new Error('El SDK de Izipay no está disponible.');
            const pago = new window.Izipay({ config: checkout.config });
            pago.LoadForm({
              authorization: checkout.authorization,
              keyRSA: checkout.keyRsa,
              callbackResponse: () => void this.router.navigate(['/seguimiento']),
            });
          })
          .catch((error: unknown) => this.error.set(error instanceof Error ? error.message : 'No se pudo abrir Izipay.'))
          .finally(() => this.ocupado.set(false));
      },
      error: (error: unknown) => {
        this.ocupado.set(false);
        this.error.set(mensajeError(error));
      },
    });
  }

  private cargarSdk(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (window.Izipay) return resolve();
      const existente = document.querySelector<HTMLScriptElement>(`script[data-izipay="${src}"]`);
      if (existente) {
        existente.addEventListener('load', () => resolve(), { once: true });
        existente.addEventListener('error', () => reject(new Error('No se pudo cargar el checkout.')), { once: true });
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.defer = true;
      script.dataset['izipay'] = src;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('No se pudo cargar el checkout de Izipay.'));
      document.head.appendChild(script);
    });
  }

  private enfocarInvalido(): void {
    window.setTimeout(() => document.querySelector<HTMLElement>('.ng-invalid:not(form)')?.focus(), 0);
  }
}
