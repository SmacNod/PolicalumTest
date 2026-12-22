import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CarritoService } from '../core/carrito.service';
import { TemporadasStore } from '../core/temporadas.store';
import { CoberturaResponse, ProductoPublico } from '../core/models';
import { PortalApi, mensajeError, pen } from '../core/portal.api';
import { FieldFeedbackComponent } from '../shared/field-feedback.component';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';

@Component({
  selector: 'app-calculadora',
  imports: [ReactiveFormsModule, RouterLink, FieldFeedbackComponent],
  templateUrl: './calculadora.component.html',
})
export class CalculadoraComponent implements OnInit {
  private readonly api = inject(PortalApi);
  private readonly carrito = inject(CarritoService);
  private readonly temporadas = inject(TemporadasStore);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  readonly pen = pen;
  readonly productos = signal<ProductoPublico[]>([]);
  readonly resultado = signal<CoberturaResponse | null>(null);
  readonly calculando = signal(false);
  readonly error = signal('');
  readonly intentado = signal(false);
  readonly color = signal<'cristal' | 'bronce' | 'opal' | 'azul'>('cristal');
  readonly dimensiones = signal({ largo: 6, ancho: 8 });
  readonly form = this.fb.nonNullable.group({
    productoId: ['', Validators.required],
    largo: [6, [Validators.required, Validators.min(.1)]],
    ancho: [8, [Validators.required, Validators.min(.1)]],
    areas: [1, [Validators.required, Validators.min(1), Validators.max(100)]],
  });

  constructor() {
    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((valor) => {
      this.dimensiones.set({
        largo: Number(valor.largo) || .1,
        ancho: Number(valor.ancho) || .1,
      });
    });
  }

  ngOnInit(): void {
    this.api.productos({ size: 100, page: 0 }).subscribe({
      next: (pagina) => {
        const lista = pagina.content.filter((producto) =>
          producto.disponible && producto.precioVisible !== false && producto.unidad?.toUpperCase().includes('PLANCHA'));
        this.productos.set(lista);
        if (lista[0]) this.form.controls.productoId.setValue(lista[0].id);
      },
      error: (error: unknown) => this.error.set(mensajeError(error)),
    });
  }

  productoSeleccionado = () => this.productos().find((item) => item.id === this.form.controls.productoId.value);
  largoVista = () => Math.max(.1, this.dimensiones().largo);
  anchoVista = () => Math.max(.1, this.dimensiones().ancho);
  colorPlancha = () => ({
    cristal: '#82d9ef', bronce: '#b88750', opal: '#e8edf0', azul: '#4b8fc4',
  })[this.color()];
  proporcionFraccion = () => {
    const resultado = this.resultado();
    if (!resultado?.columnas || !resultado?.filas) return 1;
    return Math.max(.18, Math.min(1, 1 / Math.max(resultado.columnas, 1)));
  };
  anchoVisual = () => `${Math.max(35, Math.min(100, this.anchoVista() / 10 * 100))}%`;
  largoVisual = () => `${Math.max(22, Math.min(100, this.largoVista() / 8 * 100))}%`;

  calcular(): void {
    this.intentado.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Revisa las dimensiones y la cantidad de áreas.');
      window.setTimeout(() => document.querySelector<HTMLElement>('.quote-form .ng-invalid:not(form)')?.focus(), 0);
      return;
    }
    const valor = this.form.getRawValue();
    this.resultado.set(null);
    this.calculando.set(true);
    this.error.set('');
    this.api.calcularCobertura(valor.productoId, Math.round(valor.largo * 1000),
      Math.round(valor.ancho * 1000), valor.areas).subscribe({
      next: (resultado) => {
        this.resultado.set(resultado);
        this.calculando.set(false);
      },
      error: (error: unknown) => {
        this.error.set(mensajeError(error));
        this.calculando.set(false);
      },
    });
  }

  agregar(origen?: EventTarget | null): void {
    const resultado = this.resultado();
    const producto = this.productos().find((item) => item.id === resultado?.productoId);
    if (!resultado || !producto) return;
    this.carrito.agregar({
      productoId: producto.id, nombre: producto.nombre, precio: producto.precioPublico,
      cantidad: resultado.planchas, imagenUrl: producto.imagenUrl, unidad: producto.unidad || 'plancha',
    });
    this.temporadas.celebrar(origen);
  }
}
