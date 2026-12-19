import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, OnDestroy, Output, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { ModalStackService } from '../../services/modal-stack.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="modal-backdrop" *ngIf="open">
      <div
        #dialog
        class="modal"
        [class.modal-sm]="size === 'sm'"
        [class.modal-lg]="size === 'lg'"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        [attr.aria-labelledby]="titleId"
        (keydown)="trapFocus($event)"
        (click)="$event.stopPropagation()">
        <header class="modal-header">
          <h2 [id]="titleId">{{ title }}</h2>
          <button *ngIf="closable" type="button" class="btn btn-ghost btn-sm icon-btn" (click)="requestClose()" aria-label="Cerrar">
            <app-icon name="x"></app-icon>
          </button>
        </header>
        <div class="modal-body"><ng-content></ng-content></div>
        <footer class="modal-footer"><ng-content select="[modalFooter]"></ng-content></footer>
      </div>
    </div>
  `,
})
export class ModalComponent implements OnChanges, OnDestroy {
  @Input() open = false;
  @Input() title = '';
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() closable = true;
  @Output() closed = new EventEmitter<void>();
  @ViewChild('dialog') dialog?: ElementRef<HTMLElement>;
  readonly titleId = `modal-${Math.random().toString(36).slice(2, 8)}`;
  private readonly close = () => this.closed.emit();
  private registered = false;
  private previouslyFocused: HTMLElement | null = null;

  constructor(private readonly stack: ModalStackService) {}

  ngOnChanges(): void {
    if (this.open && !this.registered) {
      this.previouslyFocused = document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
      this.stack.register(this.close);
      this.registered = true;
      setTimeout(() => this.dialog?.nativeElement.focus());
    }
    if (!this.open && this.registered) {
      this.stack.unregister(this.close);
      this.registered = false;
      this.restoreFocus();
    }
  }

  ngOnDestroy(): void {
    if (this.registered) this.stack.unregister(this.close);
    if (this.open) this.restoreFocus();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open && this.closable && this.stack.isTop(this.close)) this.requestClose();
  }

  trapFocus(event: KeyboardEvent): void {
    if (event.key !== 'Tab' || !this.open) return;
    const dialog = this.dialog?.nativeElement;
    if (!dialog) return;

    const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )).filter((element) => !element.hasAttribute('hidden') && element.getAttribute('aria-hidden') !== 'true');
    if (focusable.length === 0) {
      event.preventDefault();
      dialog.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialog)) {
      event.preventDefault();
      first.focus();
    }
  }

  requestClose(): void {
    if (!this.closable) return;
    this.closed.emit();
  }

  private restoreFocus(): void {
    const target = this.previouslyFocused;
    this.previouslyFocused = null;
    if (target?.isConnected) target.focus();
  }
}
