import { NAV_SECTIONS } from './navigation';

const POR_AREA = {
  control: ['inicio', 'asistente', 'notificaciones'],
  transaccion: ['pos', 'ventas', 'preformas', 'cotizaciones', 'devoluciones', 'reembolsos', 'turnos-caja'],
  relacion: ['clientes', 'mensajes-web', 'pedidos-web', 'portafolio-web', 'gestor-web'],
  inventario: ['productos', 'servicios', 'categorias', 'catalogo-fracciones', 'almacenes', 'stock', 'kardex'],
  logistica: ['despachos', 'movilidades', 'compras', 'proveedores', 'sedes'],
  analisis: ['finanzas', 'cuentas-por-pagar', 'facturacion-electronica', 'reportes'],
  equipo: ['rrhh', 'asistencias', 'perfil', 'users'],
  gobierno: ['auditoria', 'configuracion', 'roles'],
} as const;

type Area = keyof typeof POR_AREA;
const areas = new Map<string, Area>(
  (Object.keys(POR_AREA) as Area[]).flatMap(area => POR_AREA[area].map(modulo => [modulo, area] as const)),
);
const enlaces = new Map(NAV_SECTIONS.flatMap(seccion => seccion.items.map(item => [item.id, item] as const)));

const fueraDelMenu = new Map([
  ['stock', { icon: 'layers', label: 'Stock' }],
  ['kardex', { icon: 'clock', label: 'Kardex' }],
  ['auditoria', { icon: 'shield', label: 'Auditoría' }],
  ['perfil', { icon: 'user', label: 'Mi perfil' }],
]);

type Composicion = 'panel' | 'registro' | 'catalogo' | 'flujo' | 'bandeja' | 'editor' | 'cronologia' | 'mapa';
type Identidad = readonly [Composicion, string, string];

const disenos: Record<string, Identidad> = {
  inicio: ['panel', '#075e6b', '#a2f0e7'],
  asistente: ['bandeja', '#16536a', '#a6e3fa'],
  notificaciones: ['cronologia', '#276859', '#b0ecd9'],
  pos: ['flujo', '#164c8d', '#acd0ff'],
  ventas: ['registro', '#254d9e', '#a9c5ff'],
  preformas: ['bandeja', '#4d5095', '#c4c5ff'],
  cotizaciones: ['flujo', '#3e5190', '#bac8fb'],
  devoluciones: ['cronologia', '#655087', '#dcc8f4'],
  reembolsos: ['registro', '#704c73', '#e9c9ed'],
  'turnos-caja': ['panel', '#245f58', '#aeebdc'],
  clientes: ['catalogo', '#784579', '#ecc2f0'],
  'mensajes-web': ['bandeja', '#14646e', '#a6e7ee'],
  'pedidos-web': ['flujo', '#34618c', '#b3ddfb'],
  'portafolio-web': ['catalogo', '#715382', '#e6c7f4'],
  'gestor-web': ['editor', '#574784', '#d4c5fb'],
  productos: ['catalogo', '#186349', '#9eebcc'],
  servicios: ['catalogo', '#31684e', '#b6e9cd'],
  categorias: ['editor', '#385e45', '#c0ebcd'],
  'catalogo-fracciones': ['flujo', '#246554', '#a7ebd4'],
  almacenes: ['mapa', '#386456', '#b5e7d4'],
  stock: ['panel', '#286734', '#b6e9b5'],
  kardex: ['cronologia', '#25666b', '#a8e9e9'],
  despachos: ['flujo', '#175d80', '#a8def6'],
  movilidades: ['mapa', '#345d86', '#b5d9fc'],
  compras: ['registro', '#175e70', '#a9e8f2'],
  proveedores: ['catalogo', '#285b76', '#b2e0f5'],
  sedes: ['mapa', '#265e63', '#a7e9e6'],
  finanzas: ['panel', '#4b489d', '#c1c1ff'],
  'cuentas-por-pagar': ['registro', '#604d93', '#d8c8fa'],
  'facturacion-electronica': ['flujo', '#414d84', '#c2ccf5'],
  reportes: ['catalogo', '#514da1', '#cbc5ff'],
  rrhh: ['catalogo', '#526223', '#d8ea9d'],
  asistencias: ['cronologia', '#436231', '#cae6ae'],
  perfil: ['editor', '#536435', '#d4e8af'],
  users: ['catalogo', '#506249', '#c7e9bd'],
  auditoria: ['cronologia', '#425973', '#c2d7f1'],
  configuracion: ['editor', '#4b5773', '#c8d5f2'],
  roles: ['editor', '#55537f', '#d7d2f5'],
};

const subrutas: Record<string, Identidad> = {
  temporadas: ['editor', '#6a4e82', '#e2c6f4'],
};

export function espacioErp(url: string) {
  const [raiz, hijo, subvista] = url.split(/[?#]/, 1)[0].split('/').filter(Boolean);
  const modulo = raiz === 'modules' || raiz === 'ventas' || raiz === 'cuenta' ? hijo : raiz;
  const identidad = enlaces.get(modulo) ?? fueraDelMenu.get(modulo);
  const [composicion, claro, oscuro] = (modulo === 'gestor-web' ? subrutas[subvista] : undefined)
    ?? disenos[modulo] ?? disenos['inicio'];
  return {
    modulo: modulo || 'inicio',
    subvista: subvista || null,
    composicion,
    claro,
    oscuro,
    area: areas.get(modulo) ?? 'control',
    icono: identidad?.icon ?? 'home',
    etiqueta: modulo === 'inicio' ? '' : identidad?.label ?? '',
  };
}
