import { Component, DestroyRef, OnInit, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, Subscription, switchMap } from 'rxjs';
import { Meta, Title } from '@angular/platform-browser';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TarjetaCatalogoComponent } from '../components/tarjeta-catalogo.component';
import { VisorProductoComponent } from '../components/visor-producto.component';
import { CarritoService } from '../core/carrito.service';
import { TemporadasStore } from '../core/temporadas.store';
import { atributosDe, EntradaCatalogo, entradasCatalogo, opcionesConfiguracion, seleccionarAtributo, variantesDe } from '../core/catalogo-publico';
import { CmsStore } from '../core/cms.store';
import { PortalApi, cortePalabras, media, mensajeError, pen } from '../core/portal.api';
import { ProductoPublico, VarianteCatalogoPublica } from '../core/models';
import { SeoService } from '../core/seo.service';
import { FieldFeedbackComponent } from '../shared/field-feedback.component';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-producto',
  imports: [ReactiveFormsModule, RouterLink, VisorProductoComponent, TarjetaCatalogoComponent, FieldFeedbackComponent],
  templateUrl: './producto.component.html',
  styleUrl: './producto.component.css',
})
export class ProductoComponent implements OnInit {
  private readonly api = inject(PortalApi);
  private readonly cms = inject(CmsStore);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly titulo = inject(Title);
  private readonly meta = inject(Meta);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  readonly carrito = inject(CarritoService);
  private readonly temporadas = inject(TemporadasStore);
  readonly catalogoDemostracion = environment.apiMode === 'mock';
  private cercanos?: Subscription;
  readonly producto = signal<ProductoPublico | null>(null);
  readonly variantes = signal<VarianteCatalogoPublica[]>([]);
  readonly fotoElegida = signal('');
  readonly fotos = computed(() => {
    const item = this.producto();
    return item ? [...new Set([item.imagenUrl, ...(item.imagenes ?? [])].map(media).filter((url): url is string => !!url))] : [];
  });
  readonly configuracion = computed(() => {
    const actual = this.producto();
    return actual ? opcionesConfiguracion(this.variantes(), actual) : [];
  });
  readonly referenciasCompatibles = computed(() => this.configuracion().at(-1)?.candidatas ?? this.variantes());
  readonly especificaciones = computed(() => {
    const actual = this.producto();
    return actual ? Object.entries(atributosDe(actual)) : [];
  });
  readonly relacionados = signal<EntradaCatalogo[]>([]);
  readonly interes = signal<EntradaCatalogo[]>([]);
  readonly nuevos = signal<EntradaCatalogo[]>([]);
  readonly error = signal('');
  readonly aviso = signal('');
  readonly form = this.fb.nonNullable.group({
    fraccionId: [''],
    cantidad: [1, [Validators.required, Validators.min(0.0001)]],
  });

  constructor() {
    effect(() => {
      const secuencia = this.cms.cambiosPublicos();
      const invalidacion = this.cms.invalidacion?.();
      if (secuencia > 0 && (!invalidacion || this.cms.afecta('catalogo'))) this.refrescarActual();
    });
  }

  ngOnInit(): void {
    this.route.paramMap.pipe(
      switchMap((params) => {
        this.aviso.set('');
        this.error.set('');
        this.producto.set(null);
        this.form.reset({ fraccionId: '', cantidad: 1 });
        this.variantes.set([]);
        this.relacionados.set([]);
        this.interes.set([]);
        this.nuevos.set([]);
        this.cercanos?.unsubscribe();
        const id = params.get('id');
        return id ? this.api.producto(id).pipe(catchError((error: unknown) => {
          this.error.set(mensajeError(error));
          return EMPTY;
        })) : EMPTY;
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (producto) => this.aplicarProducto(producto, false),
    });
  }

  private refrescarActual(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;
    this.api.producto(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (producto) => {
        if (this.route.snapshot.paramMap.get('id') === id) this.aplicarProducto(producto, true);
      },
      error: () => undefined,
    });
  }

  private aplicarProducto(producto: ProductoPublico, preservarFormulario: boolean): void {
    const variantes = variantesDe(producto);
    this.variantes.set(variantes);
    const actual = this.producto();
    const seleccion = preservarFormulario ? variantes.find((sku) => sku.id === actual?.id) ?? producto : producto;
    this.aplicarVariante(seleccion, preservarFormulario && seleccion.id === actual?.id);
    this.seo.product(producto);
    this.titulo.setTitle(`${producto.nombre} | POLICALUM`);
    const resumen = cortePalabras(producto.descripcion, 24) || `${producto.nombre} con precio y stock publicados desde el almacén.`;
    this.meta.updateTag({ name: 'description', content: resumen });
    this.cargarCercanos(producto);
  }

  private aplicarVariante(producto: VarianteCatalogoPublica, preservarFormulario: boolean): void {
    const cantidad = this.producto()?.unidad === producto.unidad ? this.form.controls.cantidad.value : 1;
    this.producto.set(producto);
    if (!preservarFormulario) this.fotoElegida.set('');
    const fraccionActual = this.form.controls.fraccionId.value;
    const fraccionDisponible = producto.fracciones.some((fraccion) => fraccion.id === fraccionActual);
    const fraccionInicial = producto.fracciones[0]?.id ?? '';
    this.form.patchValue({
      fraccionId: producto.esFraccionable
        ? preservarFormulario && fraccionDisponible ? fraccionActual : fraccionInicial
        : '',
      cantidad: preservarFormulario ? this.form.controls.cantidad.value : cantidad,
    });
  }

  elegirAtributo(nombre: string, valor: string): void {
    const actual = this.producto();
    if (!actual) return;
    const seleccion = seleccionarAtributo(this.variantes(), actual, nombre, valor);
    if (seleccion) this.elegirReferencia(seleccion.id);
  }

  elegirReferencia(id: string): void {
    const seleccion = this.variantes().find((sku) => sku.id === id);
    if (!seleccion || id === this.producto()?.id) return;
    this.aviso.set('');
    this.aplicarVariante(seleccion, false);
  }

  private cargarCercanos(actual: ProductoPublico): void {
    this.cercanos?.unsubscribe();
    const solicitud = new Subscription();
    this.cercanos = solicitud;
    const usados = new Set(entradasCatalogo([actual]).map((entrada) => entrada.clave));
    const elegible = (entrada: EntradaCatalogo) => !usados.has(entrada.clave);
    solicitud.add(this.api.productos({ page: 0, size: 48 }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (pagina) => {
        const todos = entradasCatalogo(pagina.content ?? []).filter(elegible);
        const relacionados = todos.filter((entrada) => entrada.producto.categoriaId === actual.categoriaId).slice(0, 4);
        relacionados.forEach((entrada) => usados.add(entrada.clave));
        const interes = todos.filter(elegible).slice(0, 4);
        interes.forEach((entrada) => usados.add(entrada.clave));
        this.relacionados.set(relacionados);
        this.interes.set(interes);
        solicitud.add(this.api.productos({ page: 0, size: 12, sort: 'createdAt,desc' }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
          next: (recientes) => this.nuevos.set(entradasCatalogo(recientes.content ?? []).filter(elegible).slice(0, 4)),
          error: () => this.nuevos.set([]),
        }));
      },
      error: () => undefined,
    }));
  }

  readonly foto = computed(() => this.fotos().find((url) => url === this.fotoElegida()) ?? this.fotos()[0] ?? null);
  readonly fichaTecnica = computed(() => media(this.producto()?.fichaTecnicaUrl));
  readonly media = media;

  precioVisible(producto: ProductoPublico): string {
    if (producto.precioVisible === false) return 'Consultar precio';
    const fraccion = producto.fracciones.find((item) => item.id === this.form.controls.fraccionId.value);
    return pen(fraccion ? fraccion.precio : producto.precioPublico);
  }

  precioAnterior(producto: ProductoPublico): string {
    const fraccion = producto.fracciones.find((item) => item.id === this.form.controls.fraccionId.value);
    const lista = Number(fraccion ? fraccion.precioLista : producto.precioLista);
    const actual = Number(fraccion ? fraccion.precio : producto.precioPublico);
    if (!producto.oferta || !(lista > actual)) return '';
    return pen(lista);
  }

  descuento(producto: ProductoPublico): number {
    const lista = Number(producto.precioLista);
    const actual = Number(producto.precioPublico);
    if (!producto.oferta || !(lista > actual)) return 0;
    return Math.round(((lista - actual) / lista) * 100);
  }

  subtotal(producto: ProductoPublico): string {
    const fraccion = producto.fracciones.find((item) => item.id === this.form.controls.fraccionId.value);
    const cantidad = Number(this.form.controls.cantidad.value);
    return pen(Number(fraccion ? fraccion.precio : producto.precioPublico) * (Number.isFinite(cantidad) ? cantidad : 0));
  }

  cortes(producto: ProductoPublico): string {
    return producto.fracciones.map((fraccion) => fraccion.nombre).join(' · ');
  }

  agregar(producto: ProductoPublico, origen?: EventTarget | null): void {
    if (this.form.invalid || !producto.disponible || producto.precioVisible === false || this.producto()?.id !== producto.id) return;
    const fraccion = producto.fracciones.find((item) => item.id === this.form.controls.fraccionId.value);
    if (producto.esFraccionable && !fraccion) {
      this.aviso.set('Elige el corte de la plancha.');
      return;
    }
    this.carrito.agregar({
      productoId: producto.id,
      nombre: producto.nombre,
      fraccionId: fraccion?.id,
      fraccionNombre: fraccion?.nombre,
      precio: Number(fraccion ? fraccion.precio : producto.precioPublico),
      cantidad: Number(this.form.controls.cantidad.value),
      imagenUrl: producto.imagenUrl,
      unidad: producto.unidad || 'UNID',
    });
    this.aviso.set('Agregado al carrito.');
    this.temporadas.celebrar(origen);
  }
}
