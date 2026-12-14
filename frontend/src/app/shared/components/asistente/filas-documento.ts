export interface FilaDocumento { hoja: string; nombre: string; sku?: string; cantidad: number | null; }

/** Lee solamente tablas con cabeceras reconocibles; nunca interpreta cantidades ambiguas. */
export function extraerFilasDocumento(hoja: string, filas: unknown[][]): FilaDocumento[] {
  const normalizar = (valor: unknown) => String(valor ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const indice = filas.findIndex(f => f.some(v => /descripcion.*(producto|material)/.test(normalizar(v))) && f.some(v => /cantidad/.test(normalizar(v))));
  if (indice < 0) return [];
  const columnas = filas[indice].map(normalizar);
  const producto = columnas.findIndex(v => /descripcion.*(producto|material)/.test(v));
  const codigo = columnas.findIndex(v => /^(codigo|sku|codigo sku|cod\.?)$/.test(v));
  const cantidad = columnas.findIndex(v => /cantidad/.test(v));
  return filas.slice(indice + 1).flatMap(fila => {
    const nombre = String(fila[producto] ?? '').trim();
    if (!nombre) return [];
    const texto = String(fila[cantidad] ?? '').trim().replace(',', '.');
    const numero = /^\d+(?:\.\d{0,4})?$/.test(texto) ? Number(texto) : null;
    const sku = codigo >= 0 ? String(fila[codigo] ?? '').trim().slice(0, 100) : '';
    return [{ hoja, nombre: nombre.slice(0, 100), ...(sku ? {sku} : {}), cantidad: numero !== null && numero > 0 ? numero : null }];
  });
}
