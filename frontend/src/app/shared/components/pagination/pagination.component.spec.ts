import { Component, ViewEncapsulation } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PaginationComponent } from './pagination.component';

@Component({
  standalone: true,
  imports: [PaginationComponent],
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../../../../styles/components.css'],
  template: `
    <main class="app-content">
      <app-pagination [page]="4" [size]="20" [totalElements]="200" [totalPages]="10"></app-pagination>
    </main>
  `,
})
class PaginationHostComponent {}

describe('PaginationComponent layout', () => {
  it('keeps every page number button from shrinking or splitting', async () => {
    await TestBed.configureTestingModule({ imports: [PaginationHostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(PaginationHostComponent);
    fixture.detectChanges();

    const pageButtons = fixture.nativeElement.querySelectorAll('.pagination .page-btn') as NodeListOf<HTMLButtonElement>;
    expect(pageButtons.length).toBeGreaterThan(1);
    for (const button of pageButtons) {
      expect(getComputedStyle(button).flexShrink).toBe('0');
      expect(getComputedStyle(button).whiteSpace).toBe('nowrap');
    }

    fixture.destroy();
  });
});
