import { fechaLocal } from '../../../shared/utils/fecha-local';

export type DashboardPeriodo = '7D' | '30D' | '90D' | '7M';

export interface DashboardRango {
  desde: string;
  hasta: string;
  agrupacion: 'DIA' | 'SEMANA' | 'MES';
  meses: number;
}

export function obtenerRangoDashboard(periodo: DashboardPeriodo, referencia: Date = new Date()): DashboardRango {
  const hasta = fechaLocal(referencia);

  if (periodo === '7D') {
    const desde = new Date(referencia);
    desde.setDate(desde.getDate() - 6);
    return { desde: fechaLocal(desde), hasta, agrupacion: 'DIA', meses: 1 };
  }

  if (periodo === '90D') {
    const desde = new Date(referencia);
    desde.setDate(desde.getDate() - 89);
    return { desde: fechaLocal(desde), hasta, agrupacion: 'SEMANA', meses: 3 };
  }

  if (periodo === '7M') {
    const desde = new Date(referencia.getFullYear(), referencia.getMonth() - 6, 1);
    return { desde: fechaLocal(desde), hasta, agrupacion: 'MES', meses: 7 };
  }

  const desde = new Date(referencia);
  desde.setDate(desde.getDate() - 29);
  return { desde: fechaLocal(desde), hasta, agrupacion: 'DIA', meses: 1 };
}
