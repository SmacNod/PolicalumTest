export interface ProductoCoincidencia { id:string; nombre:string; codigoSku?:string; esFraccionable?:boolean }
const colores = new Set(['bronce','cristal','transparente','negro','blanco','azul','verde','gris','opal']);
const tipos = new Set(['plancha','tapa','tubo','perfil','tornillo']);
const excluir = new Set(['de','del','con','para','por','en','un','una','el','la','los','las','y','sin','barra','unidad']);
export function palabrasProducto(texto: string): string[] {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/[a-z]+|\d+(?:[.,]\d+)?/g)?.map(p => p.replace(',','.').replace(/s$/, '')) .filter(p => !excluir.has(p)) ?? [];
}
export function terminosProducto(texto: string): string[] {
  return [...new Set(palabrasProducto(texto).filter(p => p.length >= 4 && !colores.has(p)))].slice(0,3);
}
export function ordenarCoincidencias(texto: string, productos: ProductoCoincidencia[]): ProductoCoincidencia[] {
  const buscadas = palabrasProducto(texto);
  const coloresBuscados = buscadas.filter(p => colores.has(p));
  const medidas = buscadas.filter(p => /^\d/.test(p));
  const resultados = productos.map(producto => {
    const existentes = palabrasProducto(producto.nombre);
    const colorProducto = existentes.filter(p => colores.has(p));
    const tipoBuscado = buscadas.filter(p => tipos.has(p));
    const tipoProducto = existentes.filter(p => tipos.has(p));
    if (tipoBuscado.length && tipoProducto.length && !tipoBuscado.some(t => tipoProducto.includes(t))) return {producto,score:0};
    const medidasProducto = existentes.filter(p => /^\d/.test(p));
    if (coloresBuscados.length && colorProducto.length && !coloresBuscados.some(c => colorProducto.includes(c))) return {producto,score:0};
    if (medidas.length && medidasProducto.length && !medidas.some(m => medidasProducto.includes(m))) return {producto,score:0};
    const coincidencias = buscadas.filter(p => existentes.includes(p));
    const palabras = buscadas.filter(p => p.length >= 4 && !colores.has(p));
    if (palabras.length > 1 && coincidencias.filter(p => palabras.includes(p)).length < 2) return {producto,score:0};
    return {producto,score: coincidencias.reduce((n,p) => n + (colores.has(p) || /^\d/.test(p) ? 3 : 2), 0)};
  });
  return resultados.filter(r => r.score > 0).sort((a,b) => b.score-a.score || a.producto.nombre.localeCompare(b.producto.nombre)).slice(0,8).map(r => r.producto);
}
