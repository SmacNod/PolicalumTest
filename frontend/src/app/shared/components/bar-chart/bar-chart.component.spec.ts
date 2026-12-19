import { TestBed } from '@angular/core/testing';
import { BarChartComponent } from './bar-chart.component';

describe('BarChartComponent', () => {
  it('provides a textual alternative for every plotted point', async () => {
    await TestBed.configureTestingModule({ imports: [BarChartComponent] }).compileComponents();
    const fixture = TestBed.createComponent(BarChartComponent);
    fixture.componentInstance.label = 'Ventas por día';
    fixture.componentInstance.points = [
      { label: 'Lunes', value: 10 },
      { label: 'Martes', value: 15 },
    ];
    fixture.detectChanges();

    const alternative = fixture.nativeElement.querySelector('.bar-chart-table') as HTMLTableElement;
    expect(alternative).not.toBeNull();
    expect(alternative.getAttribute('aria-label')).toBe('Datos de Ventas por día');
    expect(alternative.textContent).toContain('Lunes');
    expect(alternative.textContent).toContain('15');
    fixture.destroy();
  });
});
