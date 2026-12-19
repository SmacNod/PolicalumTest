import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { vi } from 'vitest';
import { ColumnDef } from '../../models/ui.models';
import { DataTableComponent } from './data-table.component';

@Component({
  standalone: true,
  imports: [CommonModule, DataTableComponent],
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../../../../styles/policalum-visual-system.css', '../../../../styles/components.css'],
  template: `
    <main class="app-content">
      <app-data-table [columns]="columns" [rows]="rows" [totalElements]="rows.length" [totalPages]="1">
        <ng-template #rowActions>
          <button type="button" class="table-action-icon" title="Ver" aria-label="Ver">Ver</button>
          <button type="button" class="table-action-icon info" title="Editar" aria-label="Editar">Editar</button>
          <button type="button" class="table-action-icon danger" title="Eliminar" aria-label="Eliminar">Eliminar</button>
          <button *ngIf="fourthAction" type="button" class="table-action-icon warning" title="Descargar" aria-label="Descargar">Descargar</button>
        </ng-template>
      </app-data-table>
    </main>
  `,
})
class DataTableHostComponent {
  fourthAction = false;
  columns: ColumnDef[] = [
    { key: 'nombre', label: 'Cliente' },
    { key: 'correo', label: 'Correo' },
    { key: 'telefono', label: 'Teléfono' },
    { key: 'estado', label: 'Estado', kind: 'badge' as const, badge: { ACTIVO: 'success' as const } },
    { key: 'saldo', label: 'Saldo', kind: 'money' as const, align: 'end' as const },
  ];
  rows = [{ id: 1, nombre: 'Ana Pérez', correo: 'ana@example.test', telefono: '555-1010', estado: 'ACTIVO', saldo: 120.5, metodoPago: 'YAPE' }];
}

function setMobileMode(fixture: ReturnType<typeof TestBed.createComponent>, mode: 'cards' | 'sheet' | 'matrix'): void {
  const component = fixture.debugElement.query(By.directive(DataTableComponent)).componentInstance as DataTableComponent;
  (component as unknown as { mobileMode: 'cards' | 'sheet' | 'matrix' }).mobileMode = mode;
  fixture.detectChanges();
}

describe('DataTableComponent responsive', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [DataTableHostComponent] }).compileComponents();
  });

  it('shows key data, status, and actions on a card before expanding the remaining fields', () => {
    const fixture = TestBed.createComponent(DataTableHostComponent);
    fixture.detectChanges();
    const mobile = fixture.nativeElement.querySelector('.mobile-table') as HTMLElement;
    const root = fixture.nativeElement as HTMLElement;
    const statusBadge = mobile.querySelector('.mobile-record-status .badge');
    const mobileMenu = mobile.querySelector<HTMLElement>('.mobile-record-actions .table-actions-menu');
    const desktopMenu = root.querySelector<HTMLElement>('.desktop-table td.col-actions .table-actions-menu');

    expect(statusBadge).not.toBeNull();
    expect(statusBadge?.textContent ?? '').toContain('ACTIVO');
    expect(mobileMenu?.classList.contains('is-open')).toBe(false);
    expect(mobileMenu?.querySelector('.table-actions-trigger')?.getAttribute('aria-label')).toBe('Acciones del registro');
    expect(mobileMenu?.querySelectorAll('.table-actions button')).toHaveLength(3);
    expect(desktopMenu?.querySelectorAll('.table-actions button')).toHaveLength(3);
    expect(mobile.textContent).toContain('Ver más');
    expect(mobile.textContent).not.toContain('555-1010');

    mobile.querySelector<HTMLButtonElement>('.mobile-record-more')?.click();
    fixture.detectChanges();
    expect(mobile.querySelector('.mobile-record-details')?.textContent).toContain('555-1010');
    fixture.destroy();
  });

  it('opens a bottom sheet with every field and action from a compact financial row', () => {
    const fixture = TestBed.createComponent(DataTableHostComponent);
    setMobileMode(fixture, 'sheet');
    const root = fixture.nativeElement as HTMLElement;
    const row = root.querySelector<HTMLButtonElement>('.mobile-compact-row');

    expect(row).not.toBeNull();
    row!.click();
    fixture.detectChanges();

    const sheet = root.querySelector('.mobile-sheet-backdrop');
    const actionsMenu = sheet?.querySelector<HTMLElement>('.mobile-sheet-actions .table-actions-menu');
    expect(sheet?.textContent).toContain('555-1010');
    expect(actionsMenu?.classList.contains('is-open')).toBe(false);
    expect(actionsMenu?.querySelectorAll('.table-actions button')).toHaveLength(3);
    sheet?.querySelector<HTMLButtonElement>('[aria-label="Cerrar detalles"]')?.click();
    fixture.detectChanges();
    expect(root.querySelector('.mobile-sheet-backdrop')).toBeNull();
    fixture.destroy();
  });

  it('closes the mobile sheet with Escape and restores focus to its row', async () => {
    const fixture = TestBed.createComponent(DataTableHostComponent);
    setMobileMode(fixture, 'sheet');
    const root = fixture.nativeElement as HTMLElement;
    const row = root.querySelector<HTMLButtonElement>('.mobile-compact-row')!;
    row.focus();
    row.click();
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(root.querySelector('.mobile-sheet-backdrop')).toBeNull();
    expect(document.activeElement).toBe(row);
    fixture.destroy();
  });

  it('keeps a matrix table available with a horizontal-scroll hint', () => {
    const fixture = TestBed.createComponent(DataTableHostComponent);
    setMobileMode(fixture, 'matrix');
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.table-wrap.is-matrix .desktop-table')).not.toBeNull();
    expect(root.querySelector('.table-scroll-hint')?.textContent).toContain('Desliza horizontalmente');
    fixture.destroy();
  });

  it('supports keyboard sorting and exposes sortable headers as interactive', () => {
    const fixture = TestBed.createComponent(DataTableHostComponent);
    fixture.componentInstance.columns[0].sortable = true;
    fixture.detectChanges();
    const component = fixture.debugElement.query(By.directive(DataTableComponent)).componentInstance as DataTableComponent;
    const sortChange = vi.fn();
    component.sortChange.subscribe(sortChange);
    const header = fixture.nativeElement.querySelector('.desktop-table th.sortable') as HTMLElement;

    expect(header.getAttribute('role')).toBe('button');
    expect(header.getAttribute('tabindex')).toBe('0');
    header.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(sortChange).toHaveBeenCalledWith({ key: 'nombre', direction: 'asc' });
    fixture.destroy();
  });

  it('renders payment methods as accessible, color-keyed icons', () => {
    const fixture = TestBed.createComponent(DataTableHostComponent);
    fixture.componentInstance.columns = [
      { key: 'metodoPago', label: 'Método', kind: 'payment' },
    ];
    fixture.detectChanges();

    const chip = (fixture.nativeElement as HTMLElement).querySelector('.payment-method-chip');
    expect(chip?.getAttribute('data-payment-method')).toBe('YAPE');
    expect(chip?.getAttribute('aria-label')).toBe('Yape');
    expect(chip?.querySelector('app-icon')).not.toBeNull();
    fixture.destroy();
  });

  it('shows up to three row actions inline and keeps larger action sets in an overlay menu', () => {
    const fixture = TestBed.createComponent(DataTableHostComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const menu = root.querySelector<HTMLElement>('.desktop-table .table-actions-menu')!;
    const trigger = menu.querySelector<HTMLButtonElement>('.table-actions-trigger')!;
    const actions = menu.querySelector<HTMLElement>('.table-actions')!;

    expect(menu.tagName).toBe('DIV');
    expect(menu.closest('details')).toBeNull();
    expect(getComputedStyle(trigger).display).toBe('none');
    expect(getComputedStyle(actions).display).toBe('flex');
    expect(getComputedStyle(actions).position).toBe('static');
    expect(getComputedStyle(actions).flexDirection).toBe('row');
    expect(getComputedStyle(actions).flexWrap).toBe('nowrap');
    fixture.destroy();

    const manyActionsFixture = TestBed.createComponent(DataTableHostComponent);
    manyActionsFixture.componentInstance.fourthAction = true;
    manyActionsFixture.detectChanges();
    const manyActionsMenu = (manyActionsFixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.desktop-table .table-actions-menu')!;
    const manyActionsTrigger = manyActionsMenu.querySelector<HTMLButtonElement>('.table-actions-trigger')!;
    const manyActions = manyActionsMenu.querySelector<HTMLElement>('.table-actions')!;
    expect(manyActions.querySelectorAll(':scope > *')).toHaveLength(4);
    expect(manyActionsMenu.classList.contains('is-open')).toBe(false);
    expect(manyActionsMenu.matches('.table-actions-menu:has(> .table-actions > :nth-child(4)):not(.is-open)')).toBe(true);
    expect(getComputedStyle(manyActionsTrigger).display).toBe('grid');
    expect(getComputedStyle(manyActions).display).toBe('none');

    manyActionsTrigger.click();
    manyActionsFixture.detectChanges();
    expect(manyActionsMenu.classList.contains('is-open')).toBe(true);
    expect(getComputedStyle(manyActions).top).toBe('auto');
    expect(getComputedStyle(manyActions).bottom).toBe('calc(100% + 5px)');
    expect(getComputedStyle(manyActions).position).toBe('absolute');

    document.body.dispatchEvent(new Event('click', { bubbles: true }));
    manyActionsFixture.detectChanges();
    expect(manyActionsMenu.classList.contains('is-open')).toBe(false);
    manyActionsFixture.destroy();
  });

});
