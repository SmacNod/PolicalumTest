import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DataTableComponent } from './data-table.component';

@Component({
  standalone: true,
  imports: [DataTableComponent],
  template: `
    <app-data-table [columns]="columns" [rows]="rows" [totalElements]="rows.length" [totalPages]="1">
      <ng-template #rowActions>
        <button type="button" class="table-action-icon" aria-label="Editar">Editar</button>
        <button type="button" class="table-action-icon danger" aria-label="Eliminar">Eliminar</button>
      </ng-template>
    </app-data-table>
  `,
})
class DataTableHostComponent {
  columns = [{ key: 'nombre', label: 'Nombre' }];
  rows = [{ id: 1, nombre: 'Registro de prueba' }];
}

describe('DataTableComponent acciones', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [DataTableHostComponent] }).compileComponents();
  });

  it('mantiene las acciones agrupadas en una sola fila en escritorio y en la tarjeta móvil', () => {
    const fixture = TestBed.createComponent(DataTableHostComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    const desktopActions = root.querySelector('.desktop-table td.col-actions > .table-actions');
    expect(desktopActions?.querySelectorAll('button')).toHaveLength(2);

    root.querySelector<HTMLButtonElement>('.mobile-record-header')?.click();
    fixture.detectChanges();
    const mobileActions = root.querySelector('.mobile-record-actions > .table-actions');
    expect(mobileActions?.querySelectorAll('button')).toHaveLength(2);
    fixture.destroy();
  });
});
