export const REPORT_AREAS = [
  'Área Comercial',
  'Área Financiera',
  'Área de Inventario y Logística',
  'Área de Abastecimiento',
  'Área de Talento Humano',
  'Área de Control y Auditoría',
] as const;

export type ReportArea = (typeof REPORT_AREAS)[number];
export const DISENO_REPORTE: Record<ReportArea, string> = {
  'Área Comercial': 'comercial',
  'Área Financiera': 'financiera',
  'Área de Inventario y Logística': 'inventario',
  'Área de Abastecimiento': 'abastecimiento',
  'Área de Talento Humano': 'personal',
  'Área de Control y Auditoría': 'auditoria',
};
export type ReportSource =
  | 'ventas'
  | 'productos-mas-vendidos'
  | 'productos-estrella'
  | 'rentabilidad'
  | 'clientes'
  | 'proveedores'
  | 'caja'
  | 'stock'
  | 'inventario-valorizado'
  | 'kardex'
  | 'movimientos'
  | 'stock-bajo'
  | 'rotacion'
  | 'cotizaciones'
  | 'devoluciones'
  | 'reembolsos'
  | 'flujo-financiero'
  | 'gastos-externos'
  | 'cuentas-por-pagar'
  | 'resultados-financieros'
  | 'despachos-movilidades'
  | 'compras'
  | 'recepciones-costos'
  | 'personal'
  | 'asistencias'
  | 'auditoria-sistema'
  | 'actividad-usuarios';

export interface ReportCatalogItem {
  id: string;
  name: string;
  description: string;
  area: ReportArea;
  icon: string;
  source?: ReportSource;
  exportModule?: string;
  roles?: readonly string[];
}

const OPERACION = ['ROLE_ADMIN', 'ROLE_MULTIFUNCIONAL'] as const;

export const REPORT_CATALOG: ReportCatalogItem[] = [
  { id: 'ventas', name: 'Reporte de Ventas', description: 'Consulta operaciones, importes, comprobantes y evolución comercial por periodo.', area: 'Área Comercial', icon: 'cart', source: 'ventas', exportModule: 'reporte_ventas' },
  { id: 'productos-mas-vendidos', name: 'Reporte de Productos Más Vendidos', description: 'Compara productos por unidades vendidas en el periodo consultado.', area: 'Área Comercial', icon: 'chart', source: 'productos-mas-vendidos' },
  { id: 'productos-estrella', name: 'Reporte de Productos Estrella', description: 'Analiza los productos con mayor contribución de ingresos.', area: 'Área Comercial', icon: 'star', source: 'productos-estrella', exportModule: 'reporte_estrella' },
  { id: 'cotizaciones', name: 'Reporte de Cotizaciones', description: 'Estado y evolución de las cotizaciones emitidas.', area: 'Área Comercial', icon: 'clipboard', source: 'cotizaciones' },
  { id: 'devoluciones', name: 'Reporte de Devoluciones', description: 'Consulta devoluciones asociadas a ventas y sus estados.', area: 'Área Comercial', icon: 'refresh', source: 'devoluciones' },
  { id: 'reembolsos', name: 'Reporte de Reembolsos', description: 'Consulta reembolsos registrados y sus medios de pago.', area: 'Área Comercial', icon: 'card', source: 'reembolsos' },
  { id: 'clientes', name: 'Reporte de Clientes', description: 'Ranking de clientes según compras, monto neto y frecuencia.', area: 'Área Comercial', icon: 'users', source: 'clientes', exportModule: 'reporte_clientes' },

  { id: 'rentabilidad', name: 'Reporte de Rentabilidad', description: 'Contrasta ingresos netos y costos estimados por producto o servicio.', area: 'Área Financiera', icon: 'trendingUp', source: 'rentabilidad', exportModule: 'reporte_rentabilidad' },
  { id: 'flujo-financiero', name: 'Reporte de Flujo Financiero', description: 'Resume ingresos y egresos registrados en el flujo financiero.', area: 'Área Financiera', icon: 'wallet', source: 'flujo-financiero' },
  { id: 'gastos-externos', name: 'Reporte de Gastos Externos', description: 'Consulta retiros y egresos empresariales registrados por periodo.', area: 'Área Financiera', icon: 'receipt', source: 'gastos-externos' },
  { id: 'cuentas-por-pagar', name: 'Reporte de Cuentas por Pagar', description: 'Revisa saldos, vencimientos y pagos a proveedores.', area: 'Área Financiera', icon: 'wallet', source: 'cuentas-por-pagar' },
  { id: 'caja-arqueos', name: 'Reporte de Caja y Arqueos', description: 'Analiza aperturas, cierres, efectivo esperado, declarado y diferencias.', area: 'Área Financiera', icon: 'cash', source: 'caja', exportModule: 'reporte_arqueos' },
  { id: 'resultados-financieros', name: 'Reporte de Resultados Financieros', description: 'Consulta resultados consolidados con base en operaciones registradas.', area: 'Área Financiera', icon: 'chart', source: 'resultados-financieros' },

  { id: 'stock', name: 'Reporte de Stock e Inventario', description: 'Existencias consolidadas, niveles bajos, agotados y valorización disponible.', area: 'Área de Inventario y Logística', icon: 'layers', source: 'stock', roles: OPERACION },
  { id: 'inventario-valorizado', name: 'Reporte de Inventario Valorizado', description: 'Valor de existencias calculado con los costos registrados.', area: 'Área de Inventario y Logística', icon: 'cash', source: 'inventario-valorizado' },
  { id: 'kardex', name: 'Reporte de Kardex y Movimientos de Inventario', description: 'Historial de entradas, salidas, referencias y stock resultante.', area: 'Área de Inventario y Logística', icon: 'chart', source: 'kardex', roles: OPERACION },
  { id: 'movimientos-inventario', name: 'Reporte de Movimientos de Inventario', description: 'Consulta movimientos de inventario por fecha, producto y referencia relacionados con el kardex.', area: 'Área de Inventario y Logística', icon: 'refresh', source: 'movimientos', roles: OPERACION },
  { id: 'stock-bajo', name: 'Reporte de Productos con Stock Bajo', description: 'Identifica productos cuyo saldo se encuentra bajo el mínimo configurado.', area: 'Área de Inventario y Logística', icon: 'alert', source: 'stock-bajo', roles: OPERACION },
  { id: 'rotacion-productos', name: 'Reporte de Rotación de Productos', description: 'Ordena productos por unidades vendidas en el periodo consultado.', area: 'Área de Inventario y Logística', icon: 'trendingUp', source: 'rotacion' },
  { id: 'despachos-movilidades', name: 'Reporte de Despachos y Movilidades', description: 'Consulta despachos y asignaciones logísticas registradas.', area: 'Área de Inventario y Logística', icon: 'car', source: 'despachos-movilidades', roles: OPERACION },

  { id: 'compras', name: 'Reporte de Compras', description: 'Consulta órdenes de compra y sus estados.', area: 'Área de Abastecimiento', icon: 'truck', source: 'compras' },
  { id: 'proveedores', name: 'Reporte de Proveedores', description: 'Ranking de proveedores según compras, recepción y montos registrados.', area: 'Área de Abastecimiento', icon: 'building', source: 'proveedores', exportModule: 'reporte_proveedores' },
  { id: 'recepciones-costos', name: 'Reporte de Recepciones y Costos Reales', description: 'Revisa recepciones y costos capturados al recibir compras.', area: 'Área de Abastecimiento', icon: 'box', source: 'recepciones-costos' },

  { id: 'personal', name: 'Reporte de Personal', description: 'Consulta información administrativa de personal registrada en el sistema.', area: 'Área de Talento Humano', icon: 'people', source: 'personal' },
  { id: 'asistencias', name: 'Reporte de Asistencias', description: 'Consulta registros de asistencia por empleado y periodo.', area: 'Área de Talento Humano', icon: 'check', source: 'asistencias' },

  { id: 'auditoria-sistema', name: 'Reporte de Auditoría del Sistema', description: 'Consulta eventos de auditoría registrados por los módulos.', area: 'Área de Control y Auditoría', icon: 'search', source: 'auditoria-sistema' },
  { id: 'actividad-usuarios', name: 'Reporte de Actividad de Usuarios', description: 'Consulta actividad registrada para las cuentas del sistema.', area: 'Área de Control y Auditoría', icon: 'users', source: 'actividad-usuarios' },
];

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
}

export function filterReportCatalog(
  query: string,
  area: ReportArea | 'Todas',
  favoriteIds: ReadonlySet<string>,
  favoritesOnly: boolean,
  role = 'ROLE_ADMIN',
): ReportCatalogItem[] {
  const term = normalizar(query.trim());
  return REPORT_CATALOG.filter((report) => {
    const matchesText = !term || normalizar(`${report.id} ${report.name} ${report.description} ${report.area}`).includes(term);
    const matchesArea = area === 'Todas' || report.area === area;
    const matchesFavorite = !favoritesOnly || favoriteIds.has(report.id);
    const matchesRole = (report.roles ?? ['ROLE_ADMIN']).includes(role);
    return matchesText && matchesArea && matchesFavorite && matchesRole;
  });
}

export function canViewReport(report: ReportCatalogItem, role: string): boolean {
  return (report.roles ?? ['ROLE_ADMIN']).includes(role);
}
