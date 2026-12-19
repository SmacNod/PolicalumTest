import { CommonModule } from '@angular/common';
import { Component, HostListener, Input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { ReportService } from '../../services/report.service';

@Component({
  selector: 'app-export-buttons',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="export-wrap">
      <button type="button" class="btn btn-ghost" (click)="abierto = !abierto" [disabled]="generando" aria-haspopup="menu" [attr.aria-expanded]="abierto">
        <span class="spinner" *ngIf="generando" aria-hidden="true"></span>
        {{ generando ? estado : 'Exportar' }}
      </button>
      <div
        class="export-progress"
        *ngIf="generando && progreso !== null"
        role="progressbar"
        [attr.aria-valuenow]="progreso"
        [attr.aria-valuetext]="estado"
        aria-valuemin="0"
        aria-valuemax="100">
        <span [style.width.%]="progreso"></span>
      </div>
      <div class="export-menu" *ngIf="abierto" role="menu">
        <button type="button" role="menuitem" (click)="bajar('pdf')"><app-icon name="file"></app-icon> Descargar PDF</button>
        <button type="button" role="menuitem" (click)="bajar('xlsx')"><app-icon name="chart"></app-icon> Descargar Excel</button>
      </div>
    </div>
  `,
  styles: [`
    .export-wrap { position: relative; }
    .export-progress { position: absolute; right: 0; bottom: -4px; left: 0; height: 3px; overflow: hidden; border-radius: 99px; background: var(--color-bg-subtle); }
    .export-progress span { display: block; height: 100%; background: var(--color-primary); transition: width 140ms ease-out; }
    .export-menu {
      position: absolute;
      right: 0;
      z-index: 30;
      min-width: 12rem;
      margin-top: 0.35rem;
      padding: 0.35rem;
      border: 1px solid var(--color-border);
      border-radius: 12px;
      background: var(--color-surface);
      box-shadow: var(--shadow-lg);
    }
    .export-menu button {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      width: 100%;
      text-align: left;
      border: 0;
      background: transparent;
      color: var(--color-text);
      border-radius: 8px;
      padding: 0.55rem 0.7rem;
      cursor: pointer;
    }
    .export-menu button:hover { background: var(--color-bg-subtle); }
    .spinner {
      width: 0.8rem;
      height: 0.8rem;
      border: 2px solid currentColor;
      border-right-color: transparent;
      border-radius: 50%;
      display: inline-block;
      animation: giro 0.7s linear infinite;
    }
    @keyframes giro { to { transform: rotate(360deg); } }
  `],
})
export class ExportButtonsComponent {
  @Input() modulo = 'ventas';
  @Input() filtros = '';
  abierto = false;
  generando = false;
  progreso: number | null = null;
  formato: 'pdf' | 'xlsx' = 'pdf';

  get estado(): string {
    return exportStatusText(this.progreso, this.formato);
  }

  constructor(private readonly reportes: ReportService) {}

  bajar(formato: 'pdf' | 'xlsx'): void {
    this.abierto = false;
    this.generando = true;
    this.formato = formato;
    this.progreso = null;
    this.reportes.descargarConProgreso(this.modulo, formato, this.filtros, (progreso) => {
      this.progreso = progreso;
    }).subscribe({
      next: () => { this.progreso = 100; this.generando = false; },
      error: () => { this.generando = false; this.progreso = null; },
    });
  }

  @HostListener('document:click', ['$event'])
  cerrar(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('app-export-buttons')) this.abierto = false;
  }
}

export function exportStatusText(progreso: number | null, formato: 'pdf' | 'xlsx'): string {
  const nombre = formato === 'xlsx' ? 'Excel' : 'PDF';
  if (progreso === 100) return `${nombre} descargado`;
  if (progreso === null) return `Generando ${nombre}…`;
  return `Descargando ${nombre} ${progreso} %`;
}
