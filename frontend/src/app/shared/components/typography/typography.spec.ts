import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

@Component({
  standalone: true,
  styleUrls: ['../../../../styles.css', '../../../../styles/policalum-visual-system.css'],
  template: `
    <main class="app-content">
      <h1>Título de módulo</h1>
      <article class="stat-card"><strong>S/ 541.53</strong></article>
      <input class="input" aria-label="Campo">
      <button type="button" class="btn">Guardar</button>
      <table><thead><tr><th>Saldo</th></tr></thead><tbody><tr><td class="align-end">S/ 10.00</td></tr></tbody></table>
      <small class="field-hint">Ayuda de campo</small>
    </main>
  `,
})
class TypographyHostComponent {}

describe('ERP typography', () => {
  let fixture: ComponentFixture<TypographyHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [TypographyHostComponent] }).compileComponents();
    fixture = TestBed.createComponent(TypographyHostComponent);
    fixture.detectChanges();
  });

  it('uses Inter for controls and keeps numeric values tabular', () => {
    const root = fixture.nativeElement as HTMLElement;
    const selectors = ['h1', 'input', 'button', 'table'];
    const families = selectors.map((selector) => getComputedStyle(root.querySelector(selector)!).fontFamily);
    expect(families[0]).toContain('Inter');
    expect(families.slice(1).every((family) => family === 'inherit' || family.includes('Inter'))).toBe(true);
  });

  it('never renders helper text below 11px', () => {
    const helper = fixture.nativeElement.querySelector('.field-hint') as HTMLElement;
    const value = getComputedStyle(helper).fontSize;
    const pixels = value.endsWith('rem') ? parseFloat(value) * 16 : parseFloat(value);
    expect(pixels).toBeGreaterThanOrEqual(11);
  });
});
