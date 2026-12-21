import { FamiliaCatalogoPublica, ProductoPublico, VarianteCatalogoPublica } from './models';

export interface EntradaCatalogo {
  clave: string;
  producto: ProductoPublico;
  familia?: FamiliaCatalogoPublica;
  variantes: VarianteCatalogoPublica[];
}

const orden = ['Modelo', 'Color', 'Espesor', 'Medida', 'Acabado'];
const claveDe = (nombre: string) => nombre.trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('es');
const etiquetas: Record<string, string> = {
  modelo: 'Modelo',
  color: 'Color',
  espesor: 'Espesor',
  medida: 'Medida',
  dimensiones: 'Medida',
  acabado: 'Acabado',
};
const etiqueta = (nombre: string) => {
  const clave = claveDe(nombre);
  return Object.hasOwn(etiquetas, clave) ? etiquetas[clave] : nombre.trim();
};

export function atributosDe(variante: VarianteCatalogoPublica): Record<string, string> {
  const atributos = Object.fromEntries(
    Object.entries(variante.atributos ?? {})
      .filter(([nombre, valor]) => nombre.trim() && typeof valor === 'string' && valor.trim())
      .map(([nombre, valor]) => [etiqueta(nombre), valor.trim()]),
  );
  if (variante.modelo?.trim()) atributos['Modelo'] = variante.modelo.trim();
  return atributos;
}

export function variantesDe(producto: ProductoPublico): VarianteCatalogoPublica[] {
  const registros = new Map([[producto.id, producto]]);
  for (const variante of producto.variantes ?? []) {
    if (!variante.id || registros.has(variante.id)) continue;
    if (variante.familia && variante.familia.id !== producto.familia?.id) continue;
    registros.set(variante.id, { ...variante, familia: variante.familia ?? producto.familia });
  }
  return [...registros.values()];
}

export function entradasCatalogo(productos: ProductoPublico[]): EntradaCatalogo[] {
  const entradas = new Map<string, EntradaCatalogo>();
  for (const producto of productos) {
    const familia = producto.familia;
    const clave = familia?.id ? `familia:${familia.id}` : `sku:${producto.id}`;
    const entrada = entradas.get(clave);
    if (entrada) {
      const registros = new Map(entrada.variantes.map((variante) => [variante.id, variante]));
      for (const variante of variantesDe(producto)) registros.set(variante.id, variante);
      entrada.variantes = [...registros.values()];
    } else {
      entradas.set(clave, { clave, producto, familia, variantes: variantesDe(producto) });
    }
  }
  return [...entradas.values()];
}

export function nombresAtributos(variantes: VarianteCatalogoPublica[]): string[] {
  const nombres = new Set(variantes.flatMap((variante) => Object.keys(atributosDe(variante))));
  return [...orden.filter((nombre) => nombres.delete(nombre)), ...[...nombres].sort((a, b) => a.localeCompare(b, 'es'))];
}

export function opcionesConfiguracion(variantes: VarianteCatalogoPublica[], actual: VarianteCatalogoPublica) {
  const atributosActuales = atributosDe(actual);
  let candidatas = variantes;
  return nombresAtributos(variantes).map((nombre) => {
    const seleccion = atributosActuales[nombre] ?? '';
    const opciones = [...new Set(candidatas.map((variante) => atributosDe(variante)[nombre] ?? ''))];
    const muestras = new Map<string, string>();
    if (nombre === 'Color' || nombre === 'Acabado') {
      for (const variante of [actual, ...candidatas]) {
        const valor = atributosDe(variante)[nombre];
        const imagen = variante.imagenUrl || variante.imagenes?.[0];
        if (valor && imagen && !muestras.has(valor)) muestras.set(valor, imagen);
      }
    }
    candidatas = candidatas.filter((variante) => (atributosDe(variante)[nombre] ?? '') === seleccion);
    return { nombre, seleccion, opciones, candidatas, muestras };
  });
}

export function seleccionarAtributo(
  variantes: VarianteCatalogoPublica[], actual: VarianteCatalogoPublica, nombre: string, valor: string,
): VarianteCatalogoPublica | undefined {
  const nombres = nombresAtributos(variantes);
  const indice = nombres.indexOf(nombre);
  if (indice < 0) return undefined;
  const originales = atributosDe(actual);
  return variantes.filter((variante) => {
    const atributos = atributosDe(variante);
    return (atributos[nombre] ?? '') === valor && nombres.slice(0, indice).every((anterior) =>
      (atributos[anterior] ?? '') === (originales[anterior] ?? ''));
  }).sort((a, b) => {
    const coincidencias = (variante: VarianteCatalogoPublica) => nombres.slice(indice + 1)
      .filter((siguiente) => atributosDe(variante)[siguiente] === originales[siguiente]).length;
    return coincidencias(b) - coincidencias(a) || Number(b.disponible) - Number(a.disponible);
  })[0];
}
