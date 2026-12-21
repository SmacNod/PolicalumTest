
import { CommonModule } from '@angular/common';
import {
  Component,
  ContentChild,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  TemplateRef,
  ChangeDetectionStrategy,
  ViewChild
} from '@angular/core';

import { ColumnDef } from '../../models/ui.models';
import { FechaPipe, NumeroPipe, PenPipe } from '../../pipes/format.pipes';
import { displayText, readPath } from '../../utils/feedback';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { PaginationComponent } from '../pagination/pagination.component';
import { PaymentMethodComponent } from '../payment-method/payment-method.component';

@Component({
  selector: 'app-data-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [
    CommonModule,
    PenPipe,
    FechaPipe,
    NumeroPipe,
    EmptyStateComponent,
    PaginationComponent,
    PaymentMethodComponent
  ],
  template: `
    <section
      class="table-wrap"
      [class.is-refreshing]="loading && rows.length"
      [class.has-error]="!!error"
      [class.is-matrix]="mobileMode === 'matrix'"
      [class.is-compact-sheet]="mobileMode === 'sheet'"
    >

      <!-- MENSAJE DE ERROR -->
      <div *ngIf="error" class="alert alert-error table-error">
        <div class="table-error-content">
          <strong>No se pudieron cargar los datos</strong>
          <p>{{ error }}</p>

          <p *ngIf="status" class="text-xs">
            Código {{ status }}
          </p>
        </div>

        <button
          type="button"
          class="btn btn-ghost btn-sm"
          (click)="retry.emit()"
        >
          Reintentar
        </button>
      </div>

      <!-- ====================================== -->
      <!-- VISTA ESCRITORIO / TABLET -->
      <!-- ====================================== -->

      <div
        class="table-scroll desktop-table"
        *ngIf="(!loading || rows.length) && (!error || rows.length)"
        [attr.role]="mobileMode === 'matrix' ? 'region' : null"
        [attr.aria-label]="mobileMode === 'matrix' ? 'Tabla comparativa con desplazamiento horizontal' : null"
        [attr.tabindex]="mobileMode === 'matrix' ? '0' : null"
      >
        <table class="table">
          <thead>
            <tr>
              <th
                *ngFor="let column of columns; trackBy: trackColumn"
                [style.width]="column.width"
                [ngClass]="{
                  sortable: !!column.sortable,
                  'align-end': column.align === 'end',
                  'align-center': column.align === 'center'
                }"
                (click)="sort(column)"
                (keydown)="sortWithKeyboard($event, column)"
                [attr.role]="column.sortable ? 'button' : null"
                [attr.tabindex]="column.sortable ? '0' : null"
                [attr.aria-sort]="aria(column)"
                [class.sortable]="!!column.sortable"
              >
                <span>{{ column.label }}</span>

                <span
                  *ngIf="column.sortable"
                  class="sort-mark"
                  aria-hidden="true"
                >
                  {{ mark(column) }}
                </span>
              </th>

              <th *ngIf="actions" class="col-actions">
                Acciones
              </th>
            </tr>
          </thead>

          <tbody>
            <tr
              *ngFor="let row of rows; let index = index; trackBy: track"
              (click)="rowClick.emit(row)"
              [class.clickable-row]="rowClickable"
            >
              <td
                *ngFor="let column of columns; trackBy: trackColumn"
                [ngClass]="{
                  'align-end': column.align === 'end',
                  'align-center': column.align === 'center'
                }"
              >
                <ng-container
                  [ngTemplateOutlet]="cellTemplate"
                  [ngTemplateOutletContext]="{
                    $implicit: row,
                    column: column
                  }"
                ></ng-container>
              </td>

              <td
                *ngIf="actions"
                class="col-actions"
                (click)="$event.stopPropagation(); closeActionMenu()"
              >
                <div
                  class="table-actions-menu"
                  [class.is-open]="isActionMenuOpen(row, index, 'desktop')"
                  (click)="$event.stopPropagation()"
                >
                  <button
                    type="button"
                    class="table-actions-trigger"
                    aria-label="Acciones del registro"
                    title="Acciones"
                    [attr.aria-expanded]="isActionMenuOpen(row, index, 'desktop')"
                    [attr.aria-controls]="actionMenuId(row, index, 'desktop')"
                    (click)="toggleActionMenu(row, index, 'desktop')"
                  >⋮</button>
                  <div class="table-actions" [id]="actionMenuId(row, index, 'desktop')" (click)="closeActionMenu()">
                    <ng-container
                      *ngTemplateOutlet="actions; context: { $implicit: row }"
                    ></ng-container>
                  </div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="table-scroll-hint" *ngIf="mobileMode === 'matrix'" role="note">
        <span>Desliza horizontalmente para ver más columnas</span>
        <span aria-hidden="true">↔</span>
      </p>

      <!-- ====================================== -->
      <!-- VISTA MÓVIL: TARJETAS CON TRES DATOS -->
      <!-- ====================================== -->

      <div
        class="mobile-table mobile-card-table"
        *ngIf="mobileMode === 'cards' && (!loading || rows.length) && (!error || rows.length)"
      >
        <article
          class="mobile-record"
          *ngFor="let row of rows; let index = index; trackBy: track"
          [class.is-expanded]="isExpanded(row, index)"
        >
          <div class="mobile-record-summary">
            <button
              type="button"
              class="mobile-record-header"
              (click)="toggleExpanded(row, index)"
              [attr.aria-expanded]="isExpanded(row, index)"
              [attr.aria-controls]="instanceId + '-mobile-details-' + index"
            >
              <span class="mobile-record-heading">
                <span class="mobile-record-index">Ítem {{ index + 1 + (page * size) }}</span>
                <span class="mobile-record-main">
                  <strong class="mobile-record-title">
                    <ng-container *ngIf="mobileTitleColumn as column; else mobileTitleFallback">
                      <ng-container *ngTemplateOutlet="cellTemplate; context: { $implicit: row, column: column }"></ng-container>
                    </ng-container>
                    <ng-template #mobileTitleFallback>{{ mobileTitle(row) }}</ng-template>
                  </strong>
                  <span class="mobile-record-subtitle" *ngIf="mobileSubtitleColumn as column">
                    <ng-container *ngTemplateOutlet="cellTemplate; context: { $implicit: row, column: column }"></ng-container>
                  </span>
                </span>
              </span>
              <span
                class="mobile-record-chevron"
                [class.rotated]="isExpanded(row, index)"
                aria-hidden="true"
              >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="m6 9 6 6 6-6"></path>
                </svg>
              </span>
            </button>

            <div class="mobile-record-quick-fields" *ngIf="mobileQuickColumns.length">
              <div
                class="mobile-record-quick-field"
                [class.mobile-record-status]="isStatusColumn(column)"
                *ngFor="let column of mobileQuickColumns; trackBy: trackColumn"
              >
                <span class="mobile-field-label">{{ column.label }}</span>
                <div
                  class="mobile-field-value"
                  [ngClass]="{
                    'align-end': column.align === 'end',
                    'align-center': column.align === 'center'
                  }"
                >
                  <ng-container
                    [ngTemplateOutlet]="cellTemplate"
                    [ngTemplateOutletContext]="{ $implicit: row, column: column }"
                  ></ng-container>
                </div>
              </div>
            </div>

            <div class="mobile-record-actions" *ngIf="actions">
              <span class="mobile-actions-label">Acciones</span>
              <div
                class="table-actions-menu"
                [class.is-open]="isActionMenuOpen(row, index, 'mobile')"
                (click)="$event.stopPropagation()"
              >
                <button
                  type="button"
                  class="table-actions-trigger"
                  aria-label="Acciones del registro"
                  title="Acciones"
                  [attr.aria-expanded]="isActionMenuOpen(row, index, 'mobile')"
                  [attr.aria-controls]="actionMenuId(row, index, 'mobile')"
                  (click)="toggleActionMenu(row, index, 'mobile')"
                >⋮</button>
                <div class="table-actions" [id]="actionMenuId(row, index, 'mobile')" (click)="closeActionMenu()">
                  <ng-container *ngTemplateOutlet="actions; context: { $implicit: row }"></ng-container>
                </div>
              </div>
            </div>

            <button
              *ngIf="rowClickable"
              type="button"
              class="mobile-record-view"
              (click)="rowClick.emit(row)"
            >Ver registro</button>

            <button
              *ngIf="mobileDetailColumns.length"
              type="button"
              class="mobile-record-more"
              (click)="toggleExpanded(row, index)"
              [attr.aria-expanded]="isExpanded(row, index)"
              [attr.aria-controls]="instanceId + '-mobile-details-' + index"
            >
              <span>{{ isExpanded(row, index) ? 'Ver menos' : 'Ver más' }}</span>
              <span aria-hidden="true">{{ isExpanded(row, index) ? '−' : '+' }}</span>
            </button>
          </div>

          <div
            class="mobile-record-details"
            *ngIf="isExpanded(row, index) && mobileDetailColumns.length"
            [id]="instanceId + '-mobile-details-' + index"
          >
            <div class="mobile-record-fields">
              <div class="mobile-record-field" *ngFor="let column of mobileDetailColumns; trackBy: trackColumn">
                <span class="mobile-field-label">{{ column.label }}</span>
                <div
                  class="mobile-field-value"
                  [ngClass]="{
                    'align-end': column.align === 'end',
                    'align-center': column.align === 'center'
                  }"
                >
                  <ng-container
                    *ngTemplateOutlet="cellTemplate; context: { $implicit: row, column: column }"
                  ></ng-container>
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>

      <!-- VISTA MÓVIL: LISTADO DENSO Y PANEL INFERIOR -->
      <div
        class="mobile-table mobile-compact-list"
        *ngIf="mobileMode === 'sheet' && (!loading || rows.length) && (!error || rows.length)"
      >
        <button
          type="button"
          class="mobile-compact-row"
          *ngFor="let row of rows; trackBy: track"
          (click)="openMobileSheet(row)"
          aria-haspopup="dialog"
          [attr.aria-label]="'Ver detalles de ' + mobileTitle(row)"
        >
          <span class="mobile-compact-copy">
            <strong class="mobile-compact-title">
              <ng-container *ngIf="mobileTitleColumn as column; else compactTitleFallback">
                <ng-container *ngTemplateOutlet="cellTemplate; context: { $implicit: row, column: column }"></ng-container>
              </ng-container>
              <ng-template #compactTitleFallback>{{ mobileTitle(row) }}</ng-template>
            </strong>
            <small class="mobile-compact-subtitle" *ngIf="mobileSubtitleColumn as column">
              <ng-container *ngTemplateOutlet="cellTemplate; context: { $implicit: row, column: column }"></ng-container>
            </small>
          </span>
          <span class="mobile-compact-trailing" *ngIf="mobileThirdColumn as column">
            <span class="mobile-compact-label">{{ column.label }}</span>
            <span
              class="mobile-compact-value"
              [ngClass]="{
                'align-end': column.align === 'end',
                'align-center': column.align === 'center'
              }"
            >
              <ng-container *ngTemplateOutlet="cellTemplate; context: { $implicit: row, column: column }"></ng-container>
            </span>
          </span>
          <span class="mobile-compact-chevron" aria-hidden="true">›</span>
        </button>
      </div>

      <div class="mobile-sheet-backdrop" *ngIf="mobileSheetOpen" (click)="closeMobileSheet()">
        <section
          #mobileSheet
          class="mobile-sheet"
          role="dialog"
          aria-modal="true"
          tabindex="-1"
          [attr.aria-labelledby]="instanceId + '-mobile-sheet-title'"
          (keydown)="trapMobileSheetFocus($event)"
          (click)="$event.stopPropagation()"
        >
          <header class="mobile-sheet-header" *ngIf="mobileSheetRow as sheetRow">
            <div class="mobile-sheet-heading">
              <h2 [id]="instanceId + '-mobile-sheet-title'">
                <ng-container *ngIf="mobileTitleColumn as column; else sheetTitleFallback">
                  <ng-container *ngTemplateOutlet="cellTemplate; context: { $implicit: sheetRow, column: column }"></ng-container>
                </ng-container>
                <ng-template #sheetTitleFallback>{{ mobileTitle(sheetRow) }}</ng-template>
              </h2>
              <p *ngIf="mobileSubtitleColumn as column">
                <ng-container *ngTemplateOutlet="cellTemplate; context: { $implicit: sheetRow, column: column }"></ng-container>
              </p>
            </div>
            <button type="button" class="mobile-sheet-close" aria-label="Cerrar detalles" (click)="closeMobileSheet()">
              Cerrar
            </button>
          </header>

          <div class="mobile-sheet-scroll" *ngIf="mobileSheetRow as sheetRow">
            <div class="mobile-record-fields">
              <div class="mobile-record-field" *ngFor="let column of columns; trackBy: trackColumn">
                <span class="mobile-field-label">{{ column.label }}</span>
                <div
                  class="mobile-field-value"
                  [ngClass]="{
                    'align-end': column.align === 'end',
                    'align-center': column.align === 'center'
                  }"
                >
                  <ng-container *ngTemplateOutlet="cellTemplate; context: { $implicit: sheetRow, column: column }"></ng-container>
                </div>
              </div>
            </div>

            <div class="mobile-sheet-actions" *ngIf="actions">
              <span class="mobile-actions-label">Acciones disponibles</span>
              <div
                class="table-actions-menu"
                [class.is-open]="isActionMenuOpen(sheetRow, 0, 'sheet')"
                (click)="$event.stopPropagation()"
              >
                <button
                  type="button"
                  class="table-actions-trigger"
                  aria-label="Acciones del registro"
                  title="Acciones"
                  [attr.aria-expanded]="isActionMenuOpen(sheetRow, 0, 'sheet')"
                  [attr.aria-controls]="actionMenuId(sheetRow, 0, 'sheet')"
                  (click)="toggleActionMenu(sheetRow, 0, 'sheet')"
                >⋮</button>
                <div class="table-actions" [id]="actionMenuId(sheetRow, 0, 'sheet')" (click)="closeActionMenu()">
                  <ng-container *ngTemplateOutlet="actions; context: { $implicit: sheetRow }"></ng-container>
                </div>
              </div>
            </div>

            <button *ngIf="rowClickable" type="button" class="mobile-record-view" (click)="rowClick.emit(sheetRow)">
              Ver registro
            </button>
          </div>
        </section>
      </div>

      <!-- ====================================== -->
      <!-- PLANTILLA COMPARTIDA DE CELDAS -->
      <!-- ====================================== -->

      <ng-template #cellTemplate let-row let-column="column">

        <ng-container [ngSwitch]="column.kind || 'text'">

          <!-- DINERO -->
          <span *ngSwitchCase="'money'">
            {{ cell(row, column.key) | pen }}
          </span>

          <!-- FECHA -->
          <span *ngSwitchCase="'date'">
            {{ cell(row, column.key) | fecha }}
          </span>

          <!-- NÚMERO -->
          <span *ngSwitchCase="'number'">
            {{ cell(row, column.key) | numero }}
          </span>

          <!-- BOOLEANO -->
          <span
            *ngSwitchCase="'bool'"
            class="badge"
            [class.badge-success]="truthy(row, column.key)"
            [class.badge-neutral]="!truthy(row, column.key)"
          >
            {{ truthy(row, column.key) ? 'Sí' : 'No' }}
          </span>

          <!-- ETIQUETA -->
          <app-payment-method
            *ngSwitchCase="'payment'"
            [method]="text(row, column.key)"
          ></app-payment-method>

          <span
            *ngSwitchCase="'badge'"
            class="badge"
            [ngClass]="badgeClass(row, column)"
          >
            {{ text(row, column.key) }}
          </span>

          <!-- TEXTO -->
          <span *ngSwitchDefault>
            {{ text(row, column.key) }}
          </span>

        </ng-container>

      </ng-template>

      <!-- CARGANDO -->
      <div *ngIf="loading && !rows.length && !error" aria-busy="true" aria-label="Cargando registros">
        <div class="table-scroll desktop-table">
          <table class="table">
            <thead><tr><th *ngFor="let column of columns" [style.width]="column.width">{{ column.label }}</th><th *ngIf="actions">Acciones</th></tr></thead>
            <tbody aria-hidden="true">
              <tr *ngFor="let row of skeletonRows"><td *ngFor="let column of columns"><span class="operational-skeleton cell-skeleton"></span></td><td *ngIf="actions"><span class="operational-skeleton cell-skeleton"></span></td></tr>
            </tbody>
          </table>
        </div>
        <div *ngIf="mobileMode !== 'matrix'" class="mobile-table mobile-card-table" aria-hidden="true">
          <article *ngFor="let row of skeletonRows" class="mobile-record">
            <div class="mobile-record-summary"><span class="operational-skeleton cell-skeleton"></span><span class="operational-skeleton cell-skeleton"></span><span class="operational-skeleton cell-skeleton"></span></div>
          </article>
        </div>
      </div>

      <!-- SIN REGISTROS -->
      <app-empty-state
        *ngIf="!loading && !error && !rows.length"
        [title]="emptyTitle"
        [message]="emptyMessage"
        [actionLabel]="emptyAction"
        (action)="empty.emit()"
      ></app-empty-state>

      <!-- PAGINACIÓN -->
      <app-pagination
        *ngIf="!error || rows.length"
        [pageSizeId]="instanceId + '-page-size'"
        [page]="page"
        [size]="size"
        [totalElements]="totalElements"
        [totalPages]="totalPages"
        (pageChange)="pageChange.emit($event)"
        (sizeChange)="sizeChange.emit($event)"
      ></app-pagination>

    </section>
  `
})
export class DataTableComponent {
  get skeletonRows(): number[] { return Array.from({ length: Math.max(1, Math.min(this.size, 20)) }, (_, i) => i); }

  @Input() columns: ColumnDef[] = [];
  @Input() rows: unknown[] = [];
  @Input() mobileMode: 'cards' | 'sheet' | 'matrix' = 'cards';
  @Input() mobileSummaryKeys: string[] = [];

  @Input() loading = false;
  @Input() error: string | null = null;
  @Input() status: number | null = null;

  @Input() page = 0;
  @Input() size = 20;

  @Input() totalElements = 0;
  @Input() totalPages = 0;

  @Input() sortField = '';
  @Input() sortDirection: 'asc' | 'desc' = 'asc';

  @Input() emptyTitle = 'Sin registros';
  @Input() emptyMessage = 'Cuando existan datos, aparecerán en esta tabla.';
  @Input() emptyAction = '';

  /**
   * Permite habilitar o deshabilitar el clic sobre las filas.
   */
  @Input() rowClickable = false;

  /**
   * Campo principal mostrado en la cabecera móvil.
   * Si no se especifica, se utiliza la primera columna.
   */
  @Input() mobileTitleKey = '';

  /**
   * Campo secundario mostrado en la cabecera móvil.
   * Si no se especifica, se utiliza la segunda columna.
   */
  @Input() mobileSubtitleKey = '';

  @Output() sortChange = new EventEmitter<{
    key: string;
    direction: 'asc' | 'desc'
  }>();

  @Output() pageChange = new EventEmitter<number>();
  @Output() sizeChange = new EventEmitter<number>();
  @Output() rowClick = new EventEmitter<unknown>();
  @Output() retry = new EventEmitter<void>();
  @Output() empty = new EventEmitter<void>();

  @ContentChild('rowActions')
  actions?: TemplateRef<{ $implicit: unknown }>;

  /**
   * Identificador del registro actualmente expandido.
   */
  expandedKey: string | null = null;
  private openActionMenuKey: string | null = null;
  private static nextInstanceId = 0;
  readonly instanceId = `data-table-${DataTableComponent.nextInstanceId++}`;
  mobileSheetOpen = false;
  mobileSheetRow: unknown = null;
  @ViewChild('mobileSheet') private mobileSheet?: ElementRef<HTMLElement>;
  private mobileSheetTrigger: HTMLElement | null = null;

  isActionMenuOpen(row: unknown, index: number, context: 'desktop' | 'mobile' | 'sheet'): boolean {
    return this.openActionMenuKey === this.actionMenuKey(row, index, context);
  }

  toggleActionMenu(row: unknown, index: number, context: 'desktop' | 'mobile' | 'sheet'): void {
    const key = this.actionMenuKey(row, index, context);
    this.openActionMenuKey = this.openActionMenuKey === key ? null : key;
  }

  closeActionMenu(): void {
    this.openActionMenuKey = null;
  }

  actionMenuId(row: unknown, index: number, context: 'desktop' | 'mobile' | 'sheet'): string {
    return `${this.instanceId}-${context}-actions-${this.track(index, row)}`;
  }

  private actionMenuKey(row: unknown, index: number, context: 'desktop' | 'mobile' | 'sheet'): string {
    return `${context}:${this.track(index, row)}`;
  }

  /**
   * Obtiene el valor de una propiedad, incluso si es anidada.
   */
  cell(row: unknown, key: string): unknown {
    return readPath(row, key);
  }

  /**
   * Convierte un valor a texto legible.
   */
  text(row: unknown, key: string): string {
    return displayText(this.cell(row, key));
  }

  /**
   * Evalúa valores booleanos.
   */
  truthy(row: unknown, key: string): boolean {
    return Boolean(this.cell(row, key));
  }

  /**
   * Determina la clase visual de una etiqueta.
   */
  badgeClass(row: unknown, column: ColumnDef): string {
    const raw = String(this.cell(row, column.key) ?? '');
    return `badge-${column.badge?.[raw] ?? 'neutral'}`;
  }

  /**
   * Ordenamiento de columnas.
   */
  sort(column: ColumnDef): void {
    if (!column.sortable) return;

    const key = column.sortKey ?? column.key;

    const direction =
      this.sortField === key && this.sortDirection === 'asc'
        ? 'desc'
        : 'asc';

    this.sortChange.emit({ key, direction });
  }

  sortWithKeyboard(event: KeyboardEvent, column: ColumnDef): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    this.sort(column);
  }

  /**
   * Estado accesible del ordenamiento.
   */
  aria(column: ColumnDef): string | null {
    const key = column.sortKey ?? column.key;

    if (!column.sortable || this.sortField !== key) {
      return column.sortable ? 'none' : null;
    }

    return this.sortDirection === 'asc'
      ? 'ascending'
      : 'descending';
  }

  /**
   * Indicador visual del ordenamiento.
   */
  mark(column: ColumnDef): string {
    const key = column.sortKey ?? column.key;

    if (this.sortField !== key) return '↕';

    return this.sortDirection === 'asc' ? '↑' : '↓';
  }

  /**
   * Expande o contrae una tarjeta móvil.
   * Solo permite una tarjeta abierta a la vez.
   */
  toggleExpanded(row: unknown, index: number): void {
    const key = this.track(index, row);

    this.expandedKey =
      this.expandedKey === key ? null : key;
  }

  /**
   * Comprueba si una tarjeta está expandida.
   */
  isExpanded(row: unknown, index: number): boolean {
    return this.expandedKey === this.track(index, row);
  }

  /**
   * Obtiene el título principal de la tarjeta móvil.
   */
  mobileTitle(row: unknown): string {
    const key =
      this.mobileTitleKey ||
      this.mobilePreviewColumns[0]?.key;

    return key ? this.text(row, key) : 'Registro';
  }

  /**
   * Obtiene el subtítulo de la tarjeta móvil.
   */
  mobileSubtitle(row: unknown): string {
    const key =
      this.mobileSubtitleKey ||
      this.mobilePreviewColumns[1]?.key;

    return key ? this.text(row, key) : '';
  }

  get mobileTitleColumn(): ColumnDef | undefined {
    return this.columns.find(column => column.key === this.mobileTitleKey) ??
      this.mobilePreviewColumns[0];
  }

  get mobileSubtitleColumn(): ColumnDef | undefined {
    return this.columns.find(column => column.key === this.mobileSubtitleKey) ??
      this.mobilePreviewColumns[1];
  }

  /**
   * Selección compacta de tres columnas para tarjetas y listados densos.
   * Primero respeta las claves configuradas y, después, prioriza un estado.
   */
  get mobilePreviewColumns(): ColumnDef[] {
    const explicit = this.mobileSummaryKeys
      .map(key => this.columns.find(column => column.key === key))
      .filter((column): column is ColumnDef => !!column);
    const defaults = this.defaultMobileColumns();
    const selected = explicit.length
      ? [...explicit, ...defaults.filter(column => !explicit.some(item => item.key === column.key))]
      : defaults;

    return selected.slice(0, 3);
  }

  /** Campos adicionales de resumen aparte del título y subtítulo. */
  get mobileQuickColumns(): ColumnDef[] {
    const primaryKey = this.mobileTitleKey || this.mobilePreviewColumns[0]?.key;
    const secondaryKey = this.mobileSubtitleKey || this.mobilePreviewColumns[1]?.key;

    return this.mobilePreviewColumns
      .filter(column => column.key !== primaryKey && column.key !== secondaryKey)
      .slice(0, 1);
  }

  /** Tercer dato del renglón compacto del Bottom Sheet. */
  get mobileThirdColumn(): ColumnDef | undefined {
    return this.mobileQuickColumns[0];
  }

  /** Columnas completas que permanecen detrás de «Ver más» en las tarjetas. */
  get mobileDetailColumns(): ColumnDef[] {
    const summaryKeys = new Set(this.mobilePreviewColumns.map(column => column.key));
    return this.columns.filter(column => !summaryKeys.has(column.key));
  }

  isStatusColumn(column: ColumnDef): boolean {
    return column.kind === 'badge' ||
      column.kind === 'bool' ||
      /(estado|status)/i.test(column.label);
  }

  private defaultMobileColumns(): ColumnDef[] {
    if (!this.columns.length) return [];

    const primary = this.columns.find(column => column.key === this.mobileTitleKey) ??
      this.columns.find(column => !this.isStatusColumn(column)) ??
      this.columns[0];
    const secondary = this.columns.find(column => column.key === this.mobileSubtitleKey) ??
      this.columns.find(column => column.key !== primary.key && !this.isStatusColumn(column));
    const status = this.columns.find(column => this.isStatusColumn(column));
    const third = status && status.key !== primary.key && status.key !== secondary?.key
      ? status
      : this.columns.find(column => column.key !== primary.key && column.key !== secondary?.key);

    return [primary, secondary, third]
      .filter((column, index, all): column is ColumnDef =>
        !!column && all.findIndex(candidate => candidate?.key === column.key) === index
      );
  }

  openMobileSheet(row: unknown): void {
    this.mobileSheetTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.mobileSheetRow = row;
    this.mobileSheetOpen = true;
    setTimeout(() => this.mobileSheet?.nativeElement.focus());
  }

  closeMobileSheet(): void {
    this.mobileSheetOpen = false;
    this.mobileSheetRow = null;
    this.mobileSheetTrigger?.focus();
    this.mobileSheetTrigger = null;
  }

  trapMobileSheetFocus(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;
    const sheet = this.mobileSheet?.nativeElement;
    if (!sheet) return;
    const focusable = Array.from(sheet.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )).filter((element) => !element.hasAttribute('hidden') && element.getAttribute('aria-hidden') !== 'true');
    if (!focusable.length) {
      event.preventDefault();
      sheet.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === sheet)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === sheet)) {
      event.preventDefault();
      first.focus();
    }
  }

  @HostListener('document:keydown.escape')
  onDocumentEscape(): void {
    if (this.mobileSheetOpen) this.closeMobileSheet();
    this.closeActionMenu();
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.closeActionMenu();
  }

  /**
   * Identificador estable para los registros.
   */
  track(index: number, row: unknown): string {
    if (
      row &&
      typeof row === 'object' &&
      'id' in row &&
      (row as { id?: string | number }).id != null
    ) {
      return String((row as { id: string | number }).id);
    }

    return String(index);
  }

  /**
   * Identificador para las columnas.
   */
  trackColumn(index: number, column: ColumnDef): string {
    return column.key || String(index);
  }
}
