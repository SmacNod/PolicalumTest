import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { PenPipe } from '../../../shared/pipes/format.pipes';
import { MarcaService } from '../../../shared/services/marca.service';
import { problemText } from '../../../shared/utils/feedback';
import { ComprobanteSunat, FacturacionElectronicaApiService, FacturacionElectronicaPanel } from '../data-access/facturacion-electronica.api';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-facturacion-sunat',
  standalone: true,
  imports: [CommonModule, RouterLink, PenPipe],
  templateUrl: './facturacion-sunat.component.html',
  styleUrls: ['./facturacion-sunat.component.css'],
})
export class FacturacionSunatComponent implements OnInit, OnChanges, OnDestroy {
  @Input() sedeId = '';
  @Input() compacto = false;
  panel: FacturacionElectronicaPanel | null = null;
  error: string | null = null;
  private readonly destroy$ = new Subject<void>();
  private readonly recarga$ = new Subject<void>();

  private iniciado = false;

  constructor(private readonly api: FacturacionElectronicaApiService, readonly marca: MarcaService) {}

  ngOnInit(): void { this.iniciado = true; this.cargar(); }
  ngOnChanges(): void { if (this.iniciado) this.cargar(); }
  ngOnDestroy(): void { this.recarga$.next(); this.recarga$.complete(); this.destroy$.next(); this.destroy$.complete(); }

  get rucVisible(): string {
    const ruc = this.panel?.ruc?.trim();
    return ruc ? ruc : '20·········';
  }

  get historialVisible(): ComprobanteSunat[] {
    const historial = this.panel?.historial ?? [];
    return this.compacto ? historial.slice(0, 3) : historial;
  }

  get ultimaFactura(): ComprobanteSunat | undefined {
    return this.panel?.ultimaFactura
      ?? this.panel?.historial?.find(({ tipoComprobante }) => tipoComprobante === 'FACTURA');
  }

  get ultimaBoleta(): ComprobanteSunat | undefined {
    return this.panel?.ultimaBoleta
      ?? this.panel?.historial?.find(({ tipoComprobante }) => tipoComprobante === 'BOLETA');
  }

  tipoEtiqueta(tipo: ComprobanteSunat['tipoComprobante']): string {
    if (tipo === 'FACTURA') return 'Factura';
    if (tipo === 'BOLETA') return 'Boleta';
    if (tipo === 'TICKET') return 'Ticket';
    return 'Sin tipo';
  }

  estadoEtiqueta(estado: string | undefined): string {
    if (estado === 'ACEPTADO') return 'Aceptado';
    if (estado === 'RECHAZADO') return 'Rechazado';
    if (estado === 'ANULADO') return 'Anulado';
    return this.panel?.enlaceCodigo === 'ACTIVO' ? 'Pendiente' : 'Local · no enviado';
  }

  estadoClase(estado: string | undefined): string { return estado || 'PENDIENTE'; }
  montoClase(row: ComprobanteSunat): string { return row.estadoCdr === 'RECHAZADO' || row.estadoCdr === 'ANULADO' ? 'monto-bad' : 'monto-ok'; }

  cargar(): void {
    this.recarga$.next();
    this.api.panel(this.sedeId ? { sedeId: this.sedeId } : {}).pipe(takeUntil(this.recarga$), takeUntil(this.destroy$)).subscribe({
      next: (panel) => { this.panel = panel; this.error = null; },
      error: (error: unknown) => { this.error = problemText(error); },
    });
  }

}
