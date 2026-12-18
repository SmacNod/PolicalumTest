import { describe, expect, it, vi } from 'vitest';
import { DashboardAdminPageComponent } from './dashboard-admin-page.component';
import { obtenerRangoDashboard } from './dashboard-date-range';

describe('obtenerRangoDashboard', () => {
  const referencia = new Date(2026, 11, 17, 12);

  it('uses the seven-day range including the selected day', () => {
    expect(obtenerRangoDashboard('7D', referencia)).toEqual({
      desde: '2026-12-11',
      hasta: '2026-12-17',
      agrupacion: 'DIA',
      meses: 1,
    });
  });

  it('usa 30 días incluyendo el día seleccionado', () => {
    expect(obtenerRangoDashboard('30D', referencia)).toEqual({
      desde: '2026-11-18',
      hasta: '2026-12-17',
      agrupacion: 'DIA',
      meses: 1,
    });
  });

  it('agrupa el rango de 90 días por semana', () => {
    expect(obtenerRangoDashboard('90D', referencia)).toEqual({
      desde: '2026-09-19',
      hasta: '2026-12-17',
      agrupacion: 'SEMANA',
      meses: 3,
    });
  });

  it('cubre los siete meses calendario seleccionados', () => {
    expect(obtenerRangoDashboard('7M', referencia)).toEqual({
      desde: '2026-06-01',
      hasta: '2026-12-17',
      agrupacion: 'MES',
      meses: 7,
    });
  });

  it('recarga el periodo seleccionado conservando la sede actual', () => {
    const dashboard = Object.create(DashboardAdminPageComponent.prototype) as DashboardAdminPageComponent;
    dashboard.periodo = '30D';
    dashboard.sedeId = 'sede-1';
    const recargar = vi.spyOn(dashboard, 'cargar').mockImplementation(() => undefined);

    dashboard.cambiarPeriodo('90D');

    expect(dashboard.periodo).toBe('90D');
    expect(recargar).toHaveBeenCalledWith('sede-1');
  });

  it('no recarga si se vuelve a seleccionar el mismo periodo', () => {
    const dashboard = Object.create(DashboardAdminPageComponent.prototype) as DashboardAdminPageComponent;
    dashboard.periodo = '30D';
    const recargar = vi.spyOn(dashboard, 'cargar').mockImplementation(() => undefined);

    dashboard.cambiarPeriodo('30D');

    expect(recargar).not.toHaveBeenCalled();
  });

  it('escala las barras de comparación y evita valores inválidos', () => {
    const dashboard = Object.create(DashboardAdminPageComponent.prototype) as DashboardAdminPageComponent;

    expect(dashboard.anchoBarra(25, 100)).toBe(25);
    expect(dashboard.anchoBarra(150, 100)).toBe(100);
    expect(dashboard.anchoBarra(10, 0)).toBe(0);
  });

  it('orders recent sales, quotes, and stock movements by their real timestamps', () => {
    const dashboard = Object.create(DashboardAdminPageComponent.prototype) as DashboardAdminPageComponent;
    const build = Reflect.get(DashboardAdminPageComponent.prototype, 'construirActividades');
    expect(typeof build).toBe('function');
    if (typeof build !== 'function') return;

    const actividades = Reflect.apply(build, dashboard, [
      [{ id: 'v1', createdAt: '2026-12-17T15:00:00', serieCorrelativo: 'F001-1', clienteNombre: 'Ana', total: 320 }],
      [{ id: 'q1', createdAt: '2026-12-17T14:00:00', estado: 'EMITIDA', clienteNombre: 'Luis' }],
      [{ id: 'k1', createdAt: '2026-12-17T13:00:00', tipoMovimiento: 'ENTRADA', productoNombre: 'Plancha', cantidadMovida: 3 }],
    ]) as Array<{ tipo: string; id: string }>;

    expect(actividades.map(({ tipo, id }) => `${tipo}-${id}`)).toEqual([
      'venta-v1',
      'cotizacion-q1',
      'inventario-k1',
    ]);
  });

  it('calcula el porcentaje neto y lo limita al rango del indicador', () => {
    const dashboard = Object.create(DashboardAdminPageComponent.prototype) as DashboardAdminPageComponent;
    dashboard.resumen = { total: 200, neto: 150 };
    expect(dashboard.porcentajeNeto).toBe(75);

    dashboard.resumen = { total: 0, neto: 150 };
    expect(dashboard.porcentajeNeto).toBe(0);
  });

  it('reduce el eje de fechas a cinco etiquetas legibles', () => {
    const dashboard = Object.create(DashboardAdminPageComponent.prototype) as DashboardAdminPageComponent;
    dashboard.etiquetas = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];

    expect(dashboard.etiquetasVisibles).toEqual(['a', 'c', 'f', 'h', 'j']);
  });

  it('usa la misma escala vertical para comparar ambas series', () => {
    const dashboard = Object.create(DashboardAdminPageComponent.prototype) as DashboardAdminPageComponent;
    dashboard.ingresos = [10, 20];
    dashboard.gastos = [0, 5];

    expect(dashboard.puntos(dashboard.ingresos)).toEqual([[0, 53], [100, 14]]);
    expect(dashboard.puntos(dashboard.gastos)).toEqual([[0, 92], [100, 72.5]]);
  });

  it('lets the user switch the sales chart between line and bar views', () => {
    const dashboard = Object.create(DashboardAdminPageComponent.prototype) as DashboardAdminPageComponent;
    const seleccionar = Reflect.get(DashboardAdminPageComponent.prototype, 'cambiarTipoGrafico');
    expect(typeof seleccionar).toBe('function');
    if (typeof seleccionar !== 'function') return;

    Reflect.apply(seleccionar, dashboard, ['barras']);
    expect(Reflect.get(dashboard, 'tipoGrafico')).toBe('barras');
  });

  it('scales sales bars from zero and keeps every rectangle within the chart frame', () => {
    const dashboard = Object.create(DashboardAdminPageComponent.prototype) as DashboardAdminPageComponent;
    const construirBarras = Reflect.get(DashboardAdminPageComponent.prototype, 'barrasGrafico');
    expect(typeof construirBarras).toBe('function');
    if (typeof construirBarras !== 'function') return;

    const barras = Reflect.apply(construirBarras, dashboard, [[0, 50, 100]]) as Array<{
      x: number;
      y: number;
      ancho: number;
      alto: number;
    }>;

    expect(barras).toHaveLength(3);
    expect(barras[0]).toMatchObject({ y: 92, alto: 0 });
    expect(barras[1]).toMatchObject({ y: 53, alto: 39 });
    expect(barras[2]).toMatchObject({ y: 14, alto: 78 });
    expect(barras.every(({ x, y, ancho, alto }) => x >= 0 && x + ancho <= 100 && y >= 0 && y + alto <= 100)).toBe(true);
  });

  it('does not create infinite bar geometry when all sales are zero', () => {
    const dashboard = Object.create(DashboardAdminPageComponent.prototype) as DashboardAdminPageComponent;
    const construirBarras = Reflect.get(DashboardAdminPageComponent.prototype, 'barrasGrafico');
    expect(typeof construirBarras).toBe('function');
    if (typeof construirBarras !== 'function') return;

    const barras = Reflect.apply(construirBarras, dashboard, [[0, 0]]) as Array<{ y: number; alto: number }>;

    expect(barras.every(({ y, alto }) => Number.isFinite(y) && Number.isFinite(alto))).toBe(true);
  });
});
