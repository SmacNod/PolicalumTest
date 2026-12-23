import { Injectable } from '@angular/core';
import { BehaviorSubject, map } from 'rxjs';
import { LineaCarrito, ProductoPublico } from './models';

const CLAVE = 'policalum-carrito';
const CLAVE_DIA = 'policalum-carrito-dia';

@Injectable({ providedIn: 'root' })
export class CarritoService {
  private readonly lineas$ = new BehaviorSubject<LineaCarrito[]>(this.leer());
  readonly lineas = this.lineas$.asObservable();
  readonly piezas = this.lineas.pipe(map((lista) => lista.reduce((total, linea) => total + linea.cantidad, 0)));
  readonly total = this.lineas.pipe(map((lista) => lista.reduce((total, linea) => total + linea.precio * linea.cantidad, 0)));

  snapshot(): LineaCarrito[] {
    return this.lineas$.value;
  }

  agregar(linea: LineaCarrito): void {
    const actual = [...this.lineas$.value];
    const indice = actual.findIndex((item) => item.productoId === linea.productoId && (item.fraccionId ?? '') === (linea.fraccionId ?? ''));
    if (indice >= 0) {
      actual[indice] = { ...actual[indice], cantidad: redondear(actual[indice].cantidad + linea.cantidad) };
    } else {
      actual.push({ ...linea, cantidad: redondear(linea.cantidad) });
    }
    this.publicar(actual);
  }

  cambiarCantidad(indice: number, cantidad: number): void {
    const actual = [...this.lineas$.value];
    if (!actual[indice]) return;
    actual[indice] = { ...actual[indice], cantidad: redondear(Math.max(cantidad, 0.0001)) };
    this.publicar(actual);
  }

  quitar(indice: number): void {
    this.publicar(this.lineas$.value.filter((_, i) => i !== indice));
  }

  vaciar(): void {
    this.publicar([]);
  }

  tiene(productoId: string): boolean {
    return this.lineas$.value.some((linea) => linea.productoId === productoId);
  }

  actualizarProducto(producto: ProductoPublico): void {
    const actual = this.lineas$.value;
    const actualizadas = actual.map((linea) => {
      if (linea.productoId !== producto.id) return linea;
      const fraccion = linea.fraccionId
        ? producto.fracciones.find((item) => item.id === linea.fraccionId)
        : undefined;
      const disponible = producto.disponible && producto.precioVisible !== false && (!linea.fraccionId || !!fraccion);
      const actualizada: LineaCarrito = {
        ...linea,
        nombre: producto.nombre,
        precio: producto.precioVisible === false ? linea.precio : fraccion?.precio ?? (linea.fraccionId ? linea.precio : producto.precioPublico),
        fraccionNombre: fraccion?.nombre ?? linea.fraccionNombre,
        imagenUrl: producto.imagenUrl,
        unidad: producto.unidad || linea.unidad,
        disponible,
      };
      return Object.keys(actualizada).every((clave) =>
        Reflect.get(actualizada, clave) === Reflect.get(linea, clave))
        ? linea
        : actualizada;
    });
    if (actualizadas.some((linea, indice) => linea !== actual[indice])) this.publicar(actualizadas);
  }

  marcarNoDisponible(productoId: string): void {
    this.publicar(this.lineas$.value.map(linea => linea.productoId === productoId ? { ...linea, disponible: false } : linea));
  }

  /** El carrito quedó de otro día y conviene preguntar si se descarta. */
  deOtroDia(): boolean {
    if (!this.lineas$.value.length) return false;
    const guardado = localStorage.getItem(CLAVE_DIA);
    return !guardado || guardado !== hoy();
  }

  confirmarDia(): void {
    localStorage.setItem(CLAVE_DIA, hoy());
  }

  private publicar(lista: LineaCarrito[]): void {
    this.lineas$.next(lista);
    localStorage.setItem(CLAVE, JSON.stringify(lista));
    localStorage.setItem(CLAVE_DIA, hoy());
  }

  private leer(): LineaCarrito[] {
    try {
      const crudo = localStorage.getItem(CLAVE);
      const lista = crudo ? JSON.parse(crudo) as LineaCarrito[] : [];
      return Array.isArray(lista) ? lista : [];
    } catch {
      return [];
    }
  }
}

function redondear(valor: number): number {
  return Math.round(valor * 10000) / 10000;
}

function hoy(): string {
  const fecha = new Date();
  return `${fecha.getFullYear()}-${fecha.getMonth() + 1}-${fecha.getDate()}`;
}

export function enlaceWhatsapp(numero: string, lineas: LineaCarrito[], total: number, formato: (valor: number) => string): string {
  const detalle = lineas.map((linea) => {
    const corte = linea.fraccionNombre ? ` (${linea.fraccionNombre})` : '';
    return `• ${linea.nombre}${corte} x ${linea.cantidad} = ${formato(linea.precio * linea.cantidad)}`;
  }).join('\n');
  const texto = `Hola POLICALUM, quiero comprar este pedido:\n${detalle}\nTotal aproximado: ${formato(total)}`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}
