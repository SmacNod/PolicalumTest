import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Breadcrumb } from '../../models/ui.models';
import { IconComponent } from '../icon/icon.component';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-page-header',
  standalone: true,
  imports: [CommonModule, RouterLink, IconComponent],
  template: `
    <header class="page-header">
      <div class="page-header-main min-w-0">
        <nav *ngIf="breadcrumbs.length" class="breadcrumbs mb-2" aria-label="Miga de pan">
          <ng-container *ngFor="let crumb of breadcrumbs; let last = last">
            <a *ngIf="crumb.link && !last" [routerLink]="crumb.link">{{ crumb.label }}</a>
            <span *ngIf="!crumb.link || last">{{ crumb.label }}</span>
            <span *ngIf="!last" aria-hidden="true">/</span>
          </ng-container>
        </nav>
        <h1>{{ title }}</h1>
        <p *ngIf="subtitle">{{ subtitle }}</p>
      </div>
      <div class="page-header-actions">
        <div *ngIf="contextItems.length" class="page-header-context" role="group" aria-label="Contexto de la vista">
          <span *ngFor="let item of contextItems" class="page-header-context-item" [attr.data-tone]="item.tone || 'neutral'">
            <span class="page-header-context-label">{{ item.label }}</span>
            <strong>{{ item.value }}</strong>
          </span>
        </div>
        <ng-content></ng-content>
        <button *ngIf="actionLabel" type="button" class="btn btn-primary" (click)="action.emit()">
          <app-icon name="plus"></app-icon>
          {{ actionLabel }}
        </button>
      </div>
    </header>
  `,
})
export class PageHeaderComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() breadcrumbs: Breadcrumb[] = [];
  @Input() actionLabel = '';
  @Input() contextItems: PageHeaderContextItem[] = [];
  @Output() action = new EventEmitter<void>();
}

export interface PageHeaderContextItem {
  label: string;
  value: string | number;
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
}
