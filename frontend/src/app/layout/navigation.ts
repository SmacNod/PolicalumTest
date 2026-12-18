export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: string;
  roles?: string[];
}

export interface NavSection {
  id: string;
  label: string;
  items: NavItem[];
}

const ADMIN = ['ROLE_ADMIN'];
const AMBOS = ['ROLE_ADMIN', 'ROLE_MULTIFUNCIONAL'];

export const NAV_SECTIONS: NavSection[] = [
  {
    id: 'inicio',
    label: 'Inicio',
    items: [
      { id: 'dashboard', label: 'Dashboard', path: '/inicio', icon: 'home', roles: AMBOS },
      { id: 'asistente', label: 'Asistente IA', path: '/asistente', icon: 'star', roles: AMBOS },
      { id: 'notificaciones', label: 'Notificaciones', path: '/modules/notificaciones', icon: 'bell', roles: AMBOS },
    ],
  },
  {
    id: 'ventas',
    label: 'Operaciones',
    items: [
      { id: 'pos', label: 'POS', path: '/ventas/pos', icon: 'cash', roles: AMBOS },
      { id: 'preformas', label: 'Borrador POS', path: '/modules/preformas', icon: 'file', roles: AMBOS },
      { id: 'turnos-caja', label: 'Caja', path: '/modules/turnos-caja', icon: 'calendar', roles: AMBOS },
      { id: 'ventas', label: 'Historial de Ventas', path: '/modules/ventas', icon: 'cart', roles: AMBOS },
      { id: 'cotizaciones', label: 'Cotizaciones', path: '/modules/cotizaciones', icon: 'clipboard', roles: AMBOS },
      { id: 'devoluciones', label: 'Devoluciones', path: '/modules/devoluciones', icon: 'refresh', roles: AMBOS },
      { id: 'reembolsos', label: 'Reembolsos', path: '/modules/reembolsos', icon: 'card', roles: AMBOS },
    ],
  },
  {
    id: 'crm',
    label: 'CRM',
    items: [
      { id: 'clientes', label: 'Clientes', path: '/modules/clientes', icon: 'users', roles: AMBOS },
      { id: 'mensajes-web', label: 'Mensajes Web', path: '/modules/mensajes-web', icon: 'mail', roles: AMBOS },
      { id: 'portafolio-web', label: 'Proyectos Web', path: '/modules/portafolio-web', icon: 'image', roles: AMBOS },
      { id: 'gestor-web', label: 'Ajustes del Sitio Web', path: '/modules/gestor-web', icon: 'globe', roles: ADMIN },
    ],
  },
  {
    id: 'inventario',
    label: 'Inventario y Logística',
    items: [
      { id: 'productos', label: 'Productos', path: '/modules/productos', icon: 'box', roles: AMBOS },
      { id: 'servicios', label: 'Servicios', path: '/modules/servicios', icon: 'wrench', roles: AMBOS },
      { id: 'categorias', label: 'Categorías', path: '/modules/categorias', icon: 'folder', roles: AMBOS },
      { id: 'catalogo-fracciones', label: 'Fracciones', path: '/modules/catalogo-fracciones', icon: 'grid', roles: AMBOS },
      { id: 'almacenes', label: 'Almacenes', path: '/modules/almacenes', icon: 'warehouse', roles: AMBOS },
      { id: 'despachos', label: 'Despachos', path: '/modules/despachos', icon: 'pin', roles: AMBOS },
      { id: 'movilidades', label: 'Movilidades', path: '/modules/movilidades', icon: 'car', roles: AMBOS },
    ],
  },
  {
    id: 'compras',
    label: 'Abastecimiento',
    items: [
      { id: 'compras', label: 'Compras', path: '/modules/compras', icon: 'truck', roles: AMBOS },
      { id: 'proveedores', label: 'Proveedores', path: '/modules/proveedores', icon: 'building', roles: AMBOS },
    ],
  },
  {
    id: 'finanzas',
    label: 'Contabilidad y Finanzas',
    items: [
      { id: 'finanzas', label: 'Flujo Financiero', path: '/modules/finanzas', icon: 'trendingUp', roles: ADMIN },
      { id: 'cuentas-por-pagar', label: 'Cuentas por pagar', path: '/modules/cuentas-por-pagar', icon: 'wallet', roles: ADMIN },
      { id: 'facturacion-electronica', label: 'Facturación SUNAT', path: '/modules/facturacion-electronica', icon: 'receipt', roles: ADMIN },
    ],
  },
  {
    id: 'rrhh',
    label: 'Talento Humano',
    items: [
      { id: 'rrhh', label: 'Personal', path: '/modules/rrhh', icon: 'people', roles: ADMIN },
      { id: 'asistencias', label: 'Asistencias', path: '/asistencias', icon: 'check', roles: AMBOS },
    ],
  },
  {
    id: 'reportes',
    label: 'Reportes',
    items: [
      { id: 'reportes', label: 'Centro de Reportes', path: '/modules/reportes', icon: 'report', roles: AMBOS },
    ],
  },
  {
    id: 'administracion',
    label: 'Configuración',
    items: [
      { id: 'configuracion', label: 'Parámetros Globales', path: '/modules/configuracion', icon: 'sliders', roles: ADMIN },
      { id: 'sedes', label: 'Sedes', path: '/modules/sedes', icon: 'map', roles: ADMIN },
      { id: 'users', label: 'Usuarios', path: '/modules/users', icon: 'user', roles: ADMIN },
      { id: 'roles', label: 'Roles', path: '/modules/roles', icon: 'shield', roles: ADMIN },
    ],
  },
];

export const QUICK_LINKS = [
  { label: 'Dashboard', path: '/inicio', icon: 'home', roles: AMBOS },
  { label: 'POS', path: '/ventas/pos', icon: 'cash', roles: AMBOS },
  { label: 'Centro de Reportes', path: '/modules/reportes', icon: 'report', roles: AMBOS },
  { label: 'Ventas', path: '/modules/ventas', icon: 'cart', roles: AMBOS },
  { label: 'Asistencia', path: '/asistencias', icon: 'check', roles: AMBOS },
  { label: 'Asistente IA', path: '/asistente', icon: 'star', roles: AMBOS },
  { label: 'Notificaciones', path: '/modules/notificaciones', icon: 'bell', roles: AMBOS },
  { label: 'Turnos de Caja', path: '/modules/turnos-caja', icon: 'calendar', roles: AMBOS },
  { label: 'Cotizaciones', path: '/modules/cotizaciones', icon: 'clipboard', roles: AMBOS },
  { label: 'Devoluciones', path: '/modules/devoluciones', icon: 'refresh', roles: AMBOS },
  { label: 'Reembolsos', path: '/modules/reembolsos', icon: 'card', roles: AMBOS },
  { label: 'Clientes', path: '/modules/clientes', icon: 'users', roles: AMBOS },
  { label: 'Productos', path: '/modules/productos', icon: 'box', roles: AMBOS },
  { label: 'Compras', path: '/modules/compras', icon: 'truck', roles: AMBOS },
  { label: 'Proveedores', path: '/modules/proveedores', icon: 'building', roles: AMBOS },
];
