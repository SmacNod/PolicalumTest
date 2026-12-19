import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { ModalComponent } from './modal.component';

describe('ModalComponent', () => {
  let fixture: ComponentFixture<ModalComponent>;

  it('does not close when the backdrop is clicked', async () => {
    await TestBed.configureTestingModule({
      imports: [ModalComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(ModalComponent);
    fixture.componentInstance.open = true;
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.modal-backdrop').click();

    expect(closed).not.toHaveBeenCalled();
    fixture.destroy();
  });

  it('closes from the explicit close button', async () => {
    await TestBed.configureTestingModule({
      imports: [ModalComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(ModalComponent);
    fixture.componentInstance.open = true;
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.modal-header button').click();

    expect(closed).toHaveBeenCalledOnce();
    fixture.destroy();
  });

  it('keeps keyboard focus inside the modal', async () => {
    await TestBed.configureTestingModule({
      imports: [ModalComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(ModalComponent);
    fixture.componentInstance.open = true;
    fixture.componentInstance.title = 'Editar';
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));

    const outside = document.createElement('button');
    document.body.appendChild(outside);
    const closeButton = fixture.nativeElement.querySelector('.modal-header button') as HTMLButtonElement;
    closeButton.focus();

    const tabEvent = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true });
    closeButton.dispatchEvent(tabEvent);
    fixture.componentInstance.trapFocus(tabEvent);

    expect(document.activeElement).toBe(closeButton);
    outside.remove();
    fixture.destroy();
  });

  it('restores focus to the trigger when the modal closes', async () => {
    await TestBed.configureTestingModule({
      imports: [ModalComponent],
    }).compileComponents();
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();

    fixture = TestBed.createComponent(ModalComponent);
    fixture.componentInstance.open = true;
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));

    fixture.componentInstance.open = false;
    fixture.componentInstance.ngOnChanges();

    expect(document.activeElement).toBe(trigger);
    trigger.remove();
    fixture.destroy();
  });
});
