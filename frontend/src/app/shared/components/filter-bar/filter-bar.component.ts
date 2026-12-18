import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-filter-bar',
  standalone: true,
  template: `<div class="filter-bar"><ng-content></ng-content></div>`,
})
export class FilterBarComponent {}
