import { of } from 'rxjs';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ClientesApiService } from '../../clientes/data-access/clientes.api';
import { CotizacionesApiService } from '../../cotizaciones/data-access/cotizaciones.api';
import { KardexApiService } from '../../kardex/data-access/kardex.api';
import { PreformasApiService } from '../../preformas/data-access/preformas.api';
import { ReportesApiService } from '../../reportes/data-access/reportes.api';
import { StockApiService } from '../../stock/data-access/stock.api';
import { VentasApiService } from '../../ventas/data-access/ventas.api';
import { DashboardAdminPageComponent } from './dashboard-admin-page.component';
import { CajaSessionService } from '../../../shared/services/caja-session.service';
import { TemporadaErpService } from '../../../shared/services/temporada-erp.service';

describe('DashboardAdminPageComponent', () => {
  it('renders only the requested executive dashboard and real pending summary', async () => {
    const cotizaciones = { GetApiV1CotizacionesDashboard: () => of({ pendientesWeb: 2 }), GetApiV1Cotizaciones: () => of({ content: [] }) };
    await TestBed.configureTestingModule({
      imports: [DashboardAdminPageComponent],
      providers: [
        provideRouter([]),
        { provide: TemporadaErpService, useValue: { tema: () => null } },
        { provide: ReportesApiService, useValue: { GetApiV1ReportesVentasResumen: () => of({ total: 541.53, cantidad: 3, periodos: [] }), GetApiV1ReportesProductosEstrella: () => of({ items: [] }) } },
        { provide: StockApiService, useValue: { GetApiV1StockDashboard: () => of({ productosConStock: 8, alertasBajoMinimo: 1 }) } },
        { provide: VentasApiService, useValue: { GetApiV1Ventas: () => of({ content: [] }) } },
        { provide: ClientesApiService, useValue: { GetApiV1Clientes: () => of({ totalElements: 3 }) } },
        { provide: CotizacionesApiService, useValue: cotizaciones },
        { provide: PreformasApiService, useValue: { GetApiV1PreformasDashboard: () => of({ abiertasAhora: 1 }) } },
        { provide: KardexApiService, useValue: { GetApiV1KardexMovimientos: () => of({ content: [] }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(DashboardAdminPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    TestBed.inject(CajaSessionService).recordar({ id: 'turno-1', estado: 'ABIERTO' } as never);
    fixture.detectChanges();

    expect(root.textContent).not.toContain('Actividad reciente');
    expect(root.textContent).not.toContain('Facturación electrónica SUNAT');
    expect(root.querySelector('.pending-message')?.textContent).toContain('1 borrador POS');
    expect(root.querySelector('.pending-message')?.textContent).toContain('2 cotizaciones abiertas');
    expect(root.querySelector('.pending-message')?.textContent).toContain('Turno activo');
    expect(root.querySelectorAll('.dashboard-kpi')).toHaveLength(4);
  });
});
