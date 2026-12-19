import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NetworkStatusComponent } from './network-status.component';

describe('NetworkStatusComponent', () => {
  let fixture: ComponentFixture<NetworkStatusComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [NetworkStatusComponent] }).compileComponents();
    fixture = TestBed.createComponent(NetworkStatusComponent);
  });

  it('announces an explicit offline state and becomes hidden when connectivity returns', () => {
    fixture.componentInstance.online = false;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain('Sin conexión');

    window.dispatchEvent(new Event('online'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="status"]')).toBeNull();
  });
});
