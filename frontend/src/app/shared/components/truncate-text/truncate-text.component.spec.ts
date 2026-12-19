import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TruncateTextComponent } from './truncate-text.component';

describe('TruncateTextComponent', () => {
  let fixture: ComponentFixture<TruncateTextComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [TruncateTextComponent] }).compileComponents();
    fixture = TestBed.createComponent(TruncateTextComponent);
  });

  it('progressively reveals long text without hiding the full content forever', () => {
    fixture.componentRef.setInput('text', 'Una observación extensa '.repeat(30));
    fixture.componentRef.setInput('limit', 40);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button')?.textContent).toContain('Leer más');

    fixture.nativeElement.querySelector('button')?.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button')?.textContent).toContain('Leer menos');
    expect(fixture.nativeElement.querySelector('p')?.textContent?.length).toBeGreaterThan(500);
  });
});
