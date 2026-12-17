import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PageHeaderComponent } from './page-header.component';

describe('PageHeaderComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PageHeaderComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('shows view-specific status and result context beside the page title', () => {
    const fixture = TestBed.createComponent(PageHeaderComponent);
    fixture.componentRef.setInput('title', 'Proveedores');
    Object.assign(fixture.componentInstance, { contextItems: [
      { label: 'Estado', value: 'Activos', tone: 'success' },
      { label: 'Resultados', value: 12 },
    ] });
    fixture.detectChanges();

    const header = fixture.nativeElement as HTMLElement;
    expect(header.querySelector('.page-header-main h1')?.textContent?.trim()).toBe('Proveedores');
    expect(header.querySelector('.page-header-context')?.textContent).toContain('Activos');
    expect(header.querySelector('.page-header-context')?.textContent).toContain('12');
  });
});
