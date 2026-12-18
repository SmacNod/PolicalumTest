import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FilterBarComponent } from './filter-bar.component';

@Component({
  standalone: true,
  imports: [FilterBarComponent],
  template: '<app-filter-bar><span class="filter-probe">Sede</span></app-filter-bar>',
})
class FilterBarHostComponent {}

describe('FilterBarComponent', () => {
  it('renders projected filters inside a single panel without a nested card', async () => {
    await TestBed.configureTestingModule({
      imports: [FilterBarHostComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(FilterBarHostComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.filter-bar')).not.toBeNull();
    expect(host.querySelector('.filter-bar .filter-probe')?.textContent).toBe('Sede');
    expect(host.querySelector('.card')).toBeNull();
  });
});
