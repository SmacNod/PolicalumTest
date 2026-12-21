import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, ElementRef, OnDestroy, OnInit, computed, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TarjetaCatalogoComponent } from '../components/tarjeta-catalogo.component';
import { atributosDe, entradasCatalogo, variantesDe } from '../core/catalogo-publico';
import { CmsStore } from '../core/cms.store';
import { CategoriaPublica, ProductoPublico } from '../core/models';
import { PortalApi, media, mensajeError } from '../core/portal.api';
import { environment } from '../../environments/environment';

const COLORES: ReadonlyArray<readonly [string, string]> = [
  ['transparente', 'Transparente'],
  ['cristal', 'Cristal'],
  ['bronce', 'Bronce'],
  ['ahumado', 'Ahumado'],
  ['humo', 'Humo'],
  ['opalino', 'Opalino'],
  ['ópalo', 'Ópalo'],
  ['opal', 'Opal'],
  ['lechoso', 'Lechoso'],
  ['blanco', 'Blanco'],
  ['azul', 'Azul'],
  ['verde', 'Verde'],
  ['rojo', 'Rojo'],
  ['gris', 'Gris'],
  ['negro', 'Negro'],
  ['amarillo', 'Amarillo'],
  ['naranja', 'Naranja'],
];

function textoDe(producto: ProductoPublico): string {
  return `${producto.nombre} ${producto.descripcion ?? ''}`.toLocaleLowerCase('es');
}

function tipoDe(producto: ProductoPublico): string {
  const tipo = atributosDe(producto)['Tipo'];
  if (tipo) return tipo;
  const nombre = producto.nombre.toLocaleLowerCase('es');
  if (nombre.includes('alveolar')) return 'Alveolar';
  if (nombre.includes('sólido') || nombre.includes('solido')) return 'Sólido';
  if (nombre.includes('perfil')) return 'Perfil';
  return 'Accesorio';
}

function materialDe(producto: ProductoPublico): string {
  const nombre = producto.nombre.toLocaleLowerCase('es');
  const texto = `${nombre} ${textoDe(producto)}`;
  if (nombre.includes('neopreno') || texto.includes('neopreno')) return 'Neopreno';
  if (nombre.includes('silicona') || texto.includes('silicona')) return 'Silicona';
  if (nombre.includes('aluminio') || nombre.includes('perfil')) return 'Aluminio';
  if (nombre.includes('policarbonato') || texto.includes('policarbonato')) return 'Policarbonato';
  return '';
}

function presentacionDe(producto: ProductoPublico): string {
  const unidad = (producto.unidad ?? '').toUpperCase();
  if (unidad.startsWith('PLANCHA')) return 'Plancha';
  if (unidad.startsWith('BARRA')) return 'Barra';
  if (unidad === 'UNID' || unidad === 'UNIDAD' || unidad === 'UND') return 'Unidad';
  if (!unidad) return '';
  return unidad.charAt(0) + unidad.slice(1).toLowerCase();
}

function colorDe(producto: ProductoPublico): string {
  const color = atributosDe(producto)['Color'];
  if (color) return color;
  const texto = textoDe(producto);
  return COLORES.find(([clave]) => texto.includes(clave))?.[1] ?? '';
}

function espesorDe(producto: ProductoPublico): string {
  const publicado = atributosDe(producto)['Espesor'];
  if (publicado) return publicado;
  const medida = textoDe(producto).match(/(\d+(?:[.,]\d+)?)\s*mm\b/);
  return medida ? `${medida[1].replace(',', '.')} mm` : '';
}

function unicos(valores: string[]): string[] {
  return [...new Set(valores.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
}

function esUltima(producto: ProductoPublico): boolean {
  const stock = Number(producto.stock ?? 0);
  return producto.disponible && stock > 0 && stock <= 8;
}

@Component({
  selector: 'app-catalogo',
  imports: [TarjetaCatalogoComponent, NgTemplateOutlet, RouterLink],
  templateUrl: './catalogo.component.html',
  styleUrl: './catalogo.component.css',
})
export class CatalogoComponent implements OnInit, OnDestroy {
  private readonly api = inject(PortalApi);
  private readonly cms = inject(CmsStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private solicitud?: Subscription;
  private solicitudVista = 0;
  private readonly panelFiltros = viewChild<ElementRef<HTMLDialogElement>>('panelFiltros');
  readonly categorias = signal<CategoriaPublica[]>([]);
  readonly productos = signal<ProductoPublico[]>([]);
  readonly pagina = signal(0);
  readonly paginas = signal(0);
  readonly total = signal(0);
  readonly categoriaId = signal('');
  readonly vista = signal('');
  readonly q = signal('');
  readonly orden = signal<'reciente' | 'precio' | 'nombre'>('reciente');
  readonly soloStock = signal(false);
  readonly soloDestacado = signal(false);
  readonly soloCorte = signal(false);
  readonly soloUltimas = signal(false);
  readonly tipo = signal('');
  readonly material = signal('');
  readonly presentacion = signal('');
  readonly color = signal('');
  readonly espesor = signal('');
  readonly atributos = signal<Record<string, string>>({});
  readonly vistaLista = signal(localStorage.getItem('policalum-vista') === 'lista');
  readonly filtrosAbiertos = signal(false);
  readonly filtrosCompactos = signal(false);
  readonly cargando = signal(true);
  readonly descargandoCatalogo = signal(false);
  readonly errorCatalogo = signal('');
  readonly error = signal('');
  readonly enCache = signal(false);
  readonly catalogoDemostracion = environment.apiMode === 'mock';
  readonly titulo = computed(() => {
    if (this.q()) return 'Resultados';
    if (this.vista() === 'destacados') return 'Destacados';
    if (this.vista() === 'ofertas') return 'Ofertas';
    const id = this.categoriaId();
    if (!id) return 'Todos los productos';
    return this.categorias().find((categoria) => categoria.id === id)?.nombre ?? 'Colección';
  });
  private readonly referencias = computed(() =>
    [...new Map(this.productos().flatMap(variantesDe).map((sku) => [sku.id, sku])).values()]);
  readonly espesores = computed(() => unicos(this.referencias().map(espesorDe)));
  readonly tipos = computed(() => unicos(this.referencias().map(tipoDe)));
  readonly materiales = computed(() => unicos(this.referencias().map(materialDe)));
  readonly presentaciones = computed(() => unicos(this.referencias().map(presentacionDe)));
  readonly colores = computed(() => unicos(this.referencias().map(colorDe)));
  readonly atributosDisponibles = computed(() => ['Modelo', 'Medida', 'Acabado'].map((nombre) => ({
    nombre,
    valores: unicos(this.referencias().map((sku) => atributosDe(sku)[nombre] ?? '')),
  })).filter((atributo) => atributo.valores.length));
  readonly hayDestacados = computed(() => this.referencias().some((producto) => producto.destacado));
  readonly hayCortes = computed(() => this.referencias().some((producto) => producto.esFraccionable));
  readonly hayUltimas = computed(() => this.referencias().some(esUltima));
  readonly hayFiltro = computed(() =>
    this.vista() === 'ofertas' || this.soloStock() || this.soloDestacado() || this.soloCorte() || this.soloUltimas()
    || Boolean(this.tipo() || this.material() || this.presentacion() || this.color() || this.espesor())
    || Object.values(this.atributos()).some(Boolean));
  readonly filtrosActivos = computed(() => [
    this.vista() === 'ofertas', this.soloStock(), this.soloDestacado(), this.soloCorte(),
    this.soloUltimas(), !!this.tipo(), !!this.material(), !!this.presentacion(), !!this.color(), !!this.espesor(),
    ...Object.values(this.atributos()),
  ].filter(Boolean).length);

  imagenCategoria(categoria: CategoriaPublica): string {
    const publicada = media(categoria.imagenUrl);
    if (publicada) return publicada;
    const nombre = categoria.nombre.toLocaleLowerCase('es');
    const archivo = nombre.includes('alveolar') ? 'material-alveolar'
      : /s[oó]lido/.test(nombre) ? 'material-solid'
      : nombre.includes('perfil') ? 'material-profiles'
      : /accesorio|fijaci/.test(nombre) ? 'material-fixings' : 'applications';
    return `/images/premium-2027/${archivo}-small.webp`;
  }

  elegirAtributo(nombre: string, valor: string): void {
    this.atributos.update((actuales) => ({ ...actuales, [nombre]: valor }));
  }

  buscar(evento: Event, consulta: string): void {
    evento.preventDefault();
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: consulta.trim() || null, page: null },
      queryParamsHandling: 'merge',
      scroll: 'manual',
    });
  }

  abrirFiltros(boton: HTMLButtonElement): void {
    const panel = this.panelFiltros()?.nativeElement;
    if (!panel || panel.open) return;
    boton.focus({ preventScroll: true });
    panel.showModal();
    this.filtrosAbiertos.set(true);
  }

  cerrarFiltros(): void {
    this.panelFiltros()?.nativeElement.close();
    this.filtrosAbiertos.set(false);
  }

  cerrarDesdeFondo(evento: MouseEvent, panel: HTMLDialogElement): void {
    if (evento.target === panel && evento.clientX >= panel.getBoundingClientRect().right) {
      this.cerrarFiltros();
    }
  }

  constructor() {
    effect(() => {
      const secuencia = this.cms.cambiosPublicos();
      const invalidacion = this.cms.invalidacion?.();
      if (secuencia > 0 && (!invalidacion || this.cms.afecta('catalogo'))) {
        this.api.categorias().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
          next: (lista) => this.categorias.set(lista),
          error: () => undefined,
        });
        this.cargar(true);
      }
    });
  }
  ngOnDestroy(): void {
    this.solicitud?.unsubscribe();
  }

  readonly visibles = computed(() => {
    let lista = [...this.referencias()];
    if (this.vista() === 'ofertas') lista = lista.filter((producto) => producto.oferta);
    if (this.soloDestacado()) lista = lista.filter((producto) => producto.destacado);
    if (this.soloCorte()) lista = lista.filter((producto) => producto.esFraccionable);
    if (this.soloStock()) lista = lista.filter((producto) => producto.disponible);
    if (this.soloUltimas()) lista = lista.filter(esUltima);
    if (this.tipo()) lista = lista.filter((producto) => tipoDe(producto) === this.tipo());
    if (this.material()) lista = lista.filter((producto) => materialDe(producto) === this.material());
    if (this.presentacion()) lista = lista.filter((producto) => presentacionDe(producto) === this.presentacion());
    if (this.color()) lista = lista.filter((producto) => colorDe(producto) === this.color());
    const mm = this.espesor();
    if (mm) lista = lista.filter((producto) => espesorDe(producto) === mm);
    const atributos = Object.entries(this.atributos()).filter(([, valor]) => valor);
    if (atributos.length) lista = lista.filter((sku) => {
      const disponibles = atributosDe(sku);
      return atributos.every(([nombre, valor]) => disponibles[nombre] === valor);
    });
    if (this.orden() === 'precio') lista.sort((a, b) =>
      (a.precioVisible === false ? Infinity : a.precioPublico) - (b.precioVisible === false ? Infinity : b.precioPublico));
    if (this.orden() === 'nombre') lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    return lista;
  });
  readonly entradas = computed(() => {
    const agrupadas = new Map(entradasCatalogo(this.productos()).map((entrada) => [entrada.clave, entrada]));
    return entradasCatalogo(this.visibles()).map((entrada) => ({
      ...entrada,
      variantes: agrupadas.get(entrada.clave)?.variantes ?? entrada.variantes,
    }));
  });

  ngOnInit(): void {
    const consulta = window.matchMedia('(max-width: 767px), (max-width: 1023px) and (max-height: 500px)');
    const actualizarAncho = () => {
      if (!consulta.matches) this.cerrarFiltros();
      this.filtrosCompactos.set(consulta.matches);
    };
    actualizarAncho();
    consulta.addEventListener('change', actualizarAncho);
    this.destroyRef.onDestroy(() => consulta.removeEventListener('change', actualizarAncho));

    this.api.categorias().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (lista) => this.categorias.set(lista), error: () => undefined });
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.categoriaId.set(params.get('categoria') ?? '');
      this.vista.set(params.get('vista') ?? '');
      this.q.set(params.get('q') ?? '');
      this.pagina.set(Number(params.get('page') ?? '0') || 0);
      this.cargar();
    });
  }

  cambiarVista(lista: boolean): void {
    const solicitud = ++this.solicitudVista;
    if (this.vistaLista() === lista) return;
    const aplicar = () => {
      if (solicitud !== this.solicitudVista || this.destroyRef.destroyed) return;
      this.vistaLista.set(lista);
      localStorage.setItem('policalum-vista', lista ? 'lista' : 'cuadros');
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        document.documentElement.dataset['connection'] === 'constrained' ||
        !document.startViewTransition) {
      aplicar();
      return;
    }
    const transition = document.startViewTransition(aplicar);
    // Una pulsación posterior puede interrumpir la instantánea anterior.
    void transition.ready.catch(() => undefined);
    void transition.finished.catch(() => undefined);
  }

  ordenar(valor: string): void {
    if (valor === 'precio' || valor === 'nombre' || valor === 'reciente') this.orden.set(valor);
  }

  verOfertas(activo: boolean): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { vista: activo ? 'ofertas' : null },
      queryParamsHandling: 'merge',
      scroll: this.filtrosAbiertos() ? 'manual' : undefined,
    });
  }

  limpiar(): void {
    this.soloStock.set(false);
    this.soloDestacado.set(false);
    this.soloCorte.set(false);
    this.soloUltimas.set(false);
    this.tipo.set('');
    this.material.set('');
    this.presentacion.set('');
    this.color.set('');
    this.espesor.set('');
    this.atributos.set({});
    if (this.vista() === 'ofertas') this.verOfertas(false);
  }

  mover(delta: number): void {
    const siguiente = this.pagina() + delta;
    if (siguiente < 0 || siguiente >= this.paginas()) return;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: siguiente || null },
      queryParamsHandling: 'merge',
    });
  }

  reintentar(): void {
    this.cargar();
  }

  descargarCatalogo(): void {
    if (this.descargandoCatalogo()) return;
    this.descargandoCatalogo.set(true);
    this.errorCatalogo.set('');
    this.api.catalogoPdf().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (pdf) => {
        const url = URL.createObjectURL(pdf);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = 'catalogo-policalum.pdf';
        enlace.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        this.descargandoCatalogo.set(false);
      },
      error: (error: unknown) => {
        this.errorCatalogo.set(mensajeError(error));
        this.descargandoCatalogo.set(false);
      },
    });
  }

  private cargar(silencioso = false): void {
    this.solicitud?.unsubscribe();
    if (!silencioso) {
      this.cargando.set(true);
      this.error.set('');
    }
    if (this.vista() === 'destacados' && !this.q() && !this.categoriaId()) {
      this.solicitud = this.api.destacados().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (lista) => {
          this.enCache.set(false);
          this.productos.set(lista);
          this.paginas.set(1);
          this.total.set(lista.length);
          this.cargando.set(false);
        },
        error: (error: unknown) => {
          this.cargando.set(false);
          if (!silencioso || !this.productos().length) this.error.set(mensajeError(error));
        },
      });
      return;
    }
    this.solicitud = this.api.productos({
      categoriaId: this.categoriaId() || undefined,
      q: this.q().trim() || undefined,
      page: this.pagina(),
      size: 48,
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (pagina) => {
        this.enCache.set(Boolean(pagina.enCache));
        this.productos.set(pagina.content ?? []);
        this.paginas.set(pagina.totalPages ?? 0);
        this.total.set(pagina.totalElements ?? 0);
        this.cargando.set(false);
        if (pagina.enCache) this.error.set('Sin conexión con el servidor. Sigues viendo el último catálogo guardado en este navegador.');
      },
      error: (error: unknown) => {
        this.cargando.set(false);
        if (!silencioso || !this.productos().length) this.error.set(mensajeError(error));
      },
    });
  }
}
