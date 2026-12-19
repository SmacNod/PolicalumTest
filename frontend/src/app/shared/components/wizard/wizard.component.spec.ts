import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { vi } from 'vitest';
import { WizardComponent } from './wizard.component';

describe('WizardComponent', () => {
  let fixture: ComponentFixture<WizardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [WizardComponent] }).compileComponents();
    fixture = TestBed.createComponent(WizardComponent);
    fixture.componentRef.setInput('steps', ['Cliente', 'Ítems', 'Revisión', 'Emisión']);
    fixture.componentRef.setInput('currentStep', 1);
  });

  it('announces the active step and moves forward through explicit actions', () => {
    const next = vi.fn();
    fixture.componentInstance.next.subscribe(next);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.wizard-status')?.textContent).toContain('Paso 2/4');
    expect(fixture.nativeElement.querySelectorAll('.wizard-step.is-complete')).toHaveLength(1);

    fixture.debugElement.query(By.css('.wizard-next')).triggerEventHandler('click');
    expect(next).toHaveBeenCalledOnce();
  });

  it('uses the final operation verb on the last step', () => {
    fixture.componentRef.setInput('currentStep', 3);
    fixture.componentRef.setInput('finishLabel', 'Emitir cotización');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.wizard-next')?.textContent).toContain('Emitir cotización');
  });
});
