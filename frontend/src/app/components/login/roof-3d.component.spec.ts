import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Roof3dComponent } from './roof-3d.component';

describe('Roof3dComponent performance', () => {
  afterEach(() => vi.useRealTimers());

  it('keeps a static fallback during the critical first paint', async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({ imports: [Roof3dComponent] }).compileComponents();
    const fixture = TestBed.createComponent(Roof3dComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.webglReady).toBe(false);
    expect(fixture.nativeElement.querySelector('.roof-fallback')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.roof-status')?.textContent).toContain('Ilustración de la cubierta');
    fixture.destroy();
  });
});
