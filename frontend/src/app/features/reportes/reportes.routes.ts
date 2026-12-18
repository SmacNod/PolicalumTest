import { Routes } from '@angular/router';

export const REPORTES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/report-catalog-page.component').then((module) => module.ReportCatalogPageComponent),
    title: 'Centro de Reportes',
    data: { section: 'Reportes', breadcrumb: 'Centro de Reportes' },
  },
  {
    path: ':reportId',
    loadComponent: () => import('./pages/report-detail-page.component').then((module) => module.ReportDetailPageComponent),
    title: 'Detalle del reporte',
    data: { section: 'Reportes', breadcrumb: 'Detalle del reporte' },
  },
];
