import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { atributosDe, EntradaCatalogo } from '../core/catalogo-publico';
import { cortePalabras, media } from '../core/portal.api';
import { VisorProductoComponent } from './visor-producto.component';

@Component({
  selector: 'app-tarjeta-catalogo',
  imports: [RouterLink, VisorProductoComponent],
  styleUrl: './tarjeta-catalogo.component.css',
  template: `
    <article class="tile catalogo-tarjeta" [class.lista]="lista()">
      <div class="catalogo-tarjeta-foto">
        <app-visor [src]="imagen()" [alt]="nombre()" [nombre]="nombre()" />
      </div>
      <div class="catalogo-tarjeta-texto">
        <p class="catalogo-tarjeta-ref">{{ referencia() }}</p>
        <h3>{{ nombre() }}</h3>
        @if (descripcion(); as texto) { <p class="catalogo-tarjeta-descripcion">{{ texto }}</p> }
        @if (modelos() > 1 || variantes() > 1 || colores() > 1) {
          <p class="catalogo-tarjeta-opciones">
            @if (modelos() > 1) { <span>{{ modelos() }} modelos</span> }
            @else if (variantes() > 1) { <span>{{ variantes() }} variantes</span> }
            @if (colores() > 1) { <span>{{ colores() }} colores</span> }
          </p>
        }
        <a class="catalogo-tarjeta-enlace" [routerLink]="['/catalogo', entrada().producto.id]"
          [attr.aria-label]="'Explorar producto: ' + nombre()">Explorar producto <span aria-hidden="true">↗</span></a>
      </div>
    </article>
  `,
})
export class TarjetaCatalogoComponent {
  readonly entrada = input.required<EntradaCatalogo>();
  readonly lista = input(false);
  readonly nombre = computed(() => this.entrada().familia?.nombre || this.entrada().producto.nombre);
  readonly imagen = computed(() => media(this.entrada().familia?.imagenUrl || this.entrada().producto.imagenUrl));
  readonly descripcion = computed(() => cortePalabras(this.entrada().familia?.descripcion || this.entrada().producto.descripcion, 16));
  readonly referencia = computed(() => {
    const entrada = this.entrada();
    return entrada.familia?.referencia || entrada.producto.codigoSku || entrada.producto.categoriaNombre || 'Materiales';
  });
  readonly variantes = computed(() => this.entrada().variantes.length);
  readonly modelos = computed(() => new Set(this.entrada().variantes.map((sku) => atributosDe(sku)['Modelo']).filter(Boolean)).size);
  readonly colores = computed(() => new Set(this.entrada().variantes.map((sku) => atributosDe(sku)['Color']).filter(Boolean)).size);
}
