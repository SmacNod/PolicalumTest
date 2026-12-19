import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PasswordRulesComponent } from './password-rules.component';

describe('PasswordRulesComponent', () => {
  let fixture: ComponentFixture<PasswordRulesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [PasswordRulesComponent] }).compileComponents();
    fixture = TestBed.createComponent(PasswordRulesComponent);
  });

  it('marks every fulfilled password rule while keeping unmet rules visible', () => {
    fixture.componentRef.setInput('value', 'Policalum1!');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.password-rule.is-met')).toHaveLength(5);

    fixture.componentRef.setInput('value', 'corta');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.password-rule.is-met')).toHaveLength(1);
    expect(fixture.nativeElement.querySelectorAll('.password-rule')).toHaveLength(5);
  });
});
