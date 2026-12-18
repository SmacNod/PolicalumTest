import { describe, expect, it } from 'vitest';
import { NAV_SECTIONS, QUICK_LINKS } from './navigation';
import { IconComponent } from '../shared/components/icon/icon.component';

describe('NAV_SECTIONS', () => {
  it('shows the requested business areas in the requested order', () => {
    expect(NAV_SECTIONS.map((section) => section.label)).toEqual([
      'Inicio',
      'Operaciones',
      'CRM',
      'Inventario y Logística',
      'Abastecimiento',
      'Contabilidad y Finanzas',
      'Talento Humano',
      'Reportes',
      'Configuración',
    ]);
  });

  it('assigns a different icon to every module', () => {
    const items = NAV_SECTIONS.flatMap((section) => section.items);
    const glyphs = items.map((item) => {
      const icon = new IconComponent();
      icon.name = item.icon;
      return icon.path;
    });

    expect(new Set(items.map((item) => item.icon)).size).toBe(items.length);
    expect(new Set(glyphs).size).toBe(items.length);
  });

  it('keeps each module under its requested heading and in order', () => {
    expect(NAV_SECTIONS.map((section) => section.items.map((item) => item.label))).toEqual([
      ['Dashboard', 'Asistente IA', 'Notificaciones'],
      ['POS', 'Borrador POS', 'Caja', 'Historial de Ventas', 'Cotizaciones', 'Devoluciones', 'Reembolsos'],
      ['Clientes', 'Mensajes Web', 'Proyectos Web', 'Ajustes del Sitio Web'],
      ['Productos', 'Servicios', 'Categorías', 'Fracciones', 'Almacenes', 'Despachos', 'Movilidades'],
      ['Compras', 'Proveedores'],
      ['Flujo Financiero', 'Cuentas por pagar', 'Facturación SUNAT'],
      ['Personal', 'Asistencias'],
      ['Centro de Reportes'],
      ['Parámetros Globales', 'Sedes', 'Usuarios', 'Roles'],
    ]);
  });

  it('offers prioritized quick links without independent stock navigation', () => {
    expect(QUICK_LINKS.map(({ label, path }) => [label, path])).toEqual([
      ['Dashboard', '/inicio'],
      ['POS', '/ventas/pos'],
      ['Centro de Reportes', '/modules/reportes'],
      ['Ventas', '/modules/ventas'],
      ['Asistencia', '/asistencias'],
      ['Asistente IA', '/asistente'],
      ['Notificaciones', '/modules/notificaciones'],
      ['Turnos de Caja', '/modules/turnos-caja'],
      ['Cotizaciones', '/modules/cotizaciones'],
      ['Devoluciones', '/modules/devoluciones'],
      ['Reembolsos', '/modules/reembolsos'],
      ['Clientes', '/modules/clientes'],
      ['Productos', '/modules/productos'],
      ['Compras', '/modules/compras'],
      ['Proveedores', '/modules/proveedores'],
    ]);
  });

  it('keeps every quick link pointed at a real sidebar destination', () => {
    const sidebarPaths = new Set(NAV_SECTIONS.flatMap((section) => section.items.map((item) => item.path)));
    expect(QUICK_LINKS.every(({ path }) => sidebarPaths.has(path))).toBe(true);
  });

  it('keeps every sidebar destination once, removes direct stock and kardex links, and preserves roles', () => {
    const items = NAV_SECTIONS.flatMap((section) => section.items);
    const ids = items.map((item) => item.id);

    expect(items).toHaveLength(33);
    expect(new Set(ids).size).toBe(33);
    expect(ids).not.toContain('stock');
    expect(ids).not.toContain('kardex');
    expect(ids).not.toContain('auditoria');
    expect(items.find((item) => item.id === 'dashboard')?.path).toBe('/inicio');
    expect(items.find((item) => item.id === 'turnos-caja')?.path).toBe('/modules/turnos-caja');
    expect(items.find((item) => item.id === 'reportes')?.label).toBe('Centro de Reportes');
    expect(items.find((item) => item.id === 'reportes')?.roles).toEqual(['ROLE_ADMIN', 'ROLE_MULTIFUNCIONAL']);
    expect(items.find((item) => item.id === 'gestor-web')?.roles).toEqual(['ROLE_ADMIN']);
    expect(items.find((item) => item.id === 'clientes')?.roles).toEqual(['ROLE_ADMIN', 'ROLE_MULTIFUNCIONAL']);
  });
});
