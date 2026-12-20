import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { CmsStore } from '../core/cms.store';
import { ServicioPublico } from '../core/models';
import { PortalApi, pen, mensajeError } from '../core/portal.api';

@Component({
  selector: 'app-servicios',
  imports: [RouterLink],
  template: `
    <section class="services-hero" data-tone="dark">
      <div class="services-hero-image" aria-hidden="true"></div>
      <div class="services-hero-shade" aria-hidden="true"></div>
      <div class="wrap">
        <span class="eyebrow">Servicios</span>
        <h1>Cada detalle,<br><em>a tu medida.</em></h1>
        <p>Corte, preparación, asesoría y coordinación de entrega para transformar ideas en espacios.</p>
        <div class="services-hero-actions">
          <a class="btn btn-primary" routerLink="/cotizar">Cotizar mi proyecto ↗</a>
          <a class="btn btn-outline" routerLink="/materiales">Explorar materiales</a>
        </div>
      </div>
    </section>
    <section class="service-numbers-section">
      <div class="wrap service-numbers">
        <div class="service-number-copy">
          <span class="eyebrow">POLICALUM en movimiento</span>
          <h2 data-motion-text>Una visión clara. Soluciones conectadas.</h2>
          <p>Indicadores construidos sólo con información pública del ERP.</p>
        </div>
        <div class="service-number">
          <strong data-motion-count [attr.data-count]="categorias().length">{{ categorias().length }}</strong>
          <span>Familias de materiales<br>publicadas</span>
        </div>
        <div class="service-number">
          <strong data-motion-count [attr.data-count]="productos()">{{ productos() }}</strong>
          <span>Productos disponibles<br>en catálogo</span>
        </div>
        <div class="service-number">
          <strong data-motion-count [attr.data-count]="sedes().length">{{ sedes().length }}</strong>
          <span>Sedes publicadas<br>para atención</span>
        </div>
      </div>
    </section>
    <section class="section services-section">
      <div class="wrap">
        <div class="section-head">
          <div><span class="eyebrow">Acompañamiento</span><h2>De la idea a la <em>entrega.</em></h2></div>
          <p>Servicios publicados por el ERP. Su precio y disponibilidad se confirman en la cotización.</p>
        </div>
        @if (cargando()) { <p class="portfolio-state" role="status">Cargando servicios…</p> }
        @if (error()) { <div class="alert" role="alert"><p>{{ error() }}</p><button class="btn" type="button" (click)="cargar()">Reintentar</button></div> }
        @if (!cargando() && !error() && !servicios().length) {
          <div class="empty-state">
            <p class="kicker">Servicios ERP</p>
            <h2>Todavía no hay servicios publicados.</h2>
            <p>No mostramos capacidades comerciales no confirmadas. Puedes consultar con ventas la opción adecuada para tu proyecto.</p>
            <a class="btn btn-primary" routerLink="/contacto">Consultar disponibilidad →</a>
          </div>
        } @else if (servicios().length) {
          <div class="services-premium-grid">
            @for (servicio of servicios(); track servicio.id; let i = $index) {
              <article class="service-premium-card" [class.active]="i === servicioActivo()" (click)="servicioActivo.set(i)">
                <small class="service-index">0{{ i + 1 }}</small>
                <div class="service-motion-art" [attr.data-service-art]="i % 4" aria-hidden="true">
                  @switch (i % 4) {
                    @case (0) { <span class="art-cut-a"></span><span class="art-cut-b"></span> }
                    @case (1) { <span class="art-fraction f1"></span><span class="art-fraction f2"></span><span class="art-fraction f3"></span> }
                    @case (2) { <span class="art-box"></span><span class="art-box side"></span> }
                    @default { <span class="art-truck"></span><span class="art-road"></span> }
                  }
                </div>
                <h3>{{ servicio.nombre }}</h3>
                <p>{{ servicio.descripcion || 'Servicio publicado desde el ERP.' }}</p>
                <p class="product-price">{{ pen(servicio.precio) }}</p>
                <a routerLink="/cotizar">Consultar servicio ↗</a>
              </article>
            }
          </div>
        }
      </div>
    </section>
  `,
})
export class ServiciosComponent implements OnInit {
  private readonly api = inject(PortalApi);
  private readonly cms = inject(CmsStore);
  private solicitud?: Subscription;
  readonly pen = pen;
  readonly servicios = signal<ServicioPublico[]>([]);
  readonly cargando = signal(true);
  readonly error = signal('');
  readonly categorias = signal<unknown[]>([]);
  readonly sedes = signal<unknown[]>([]);
  readonly productos = signal(0);
  readonly servicioActivo = signal(0);

  constructor() {
    effect(() => {
      const secuencia = this.cms.cambiosPublicos();
      const invalidacion = this.cms.invalidacion?.();
      if (secuencia <= 0) return;
      if (!invalidacion || this.cms.afecta('servicios')) this.cargar(true);
      if (!invalidacion || invalidacion.tipo === 'general' || invalidacion.tipo === 'catalogo') this.cargarResumen();
    });
  }

  ngOnInit(): void {
    this.cargar();
    this.cargarResumen();
  }

  private cargarResumen(): void {
    this.api.categorias().subscribe({ next: (lista) => this.categorias.set(lista), error: () => undefined });
    this.api.sedes().subscribe({ next: (lista) => this.sedes.set(lista), error: () => undefined });
    this.api.productos({ page: 0, size: 1 }).subscribe({
      next: (pagina) => this.productos.set(pagina.totalElements ?? pagina.content?.length ?? 0),
      error: () => undefined,
    });
  }

  cargar(silencioso = false): void {
    if (!silencioso) {
      this.cargando.set(true);
      this.error.set('');
    }
    this.solicitud?.unsubscribe();
    this.solicitud = this.api.servicios().subscribe({
      next: (lista) => {
        this.servicios.set(lista);
        this.error.set('');
        this.cargando.set(false);
      },
      error: (error: unknown) => {
        if (!silencioso || !this.servicios().length) this.error.set(mensajeError(error));
        this.cargando.set(false);
      },
    });
  }
}
