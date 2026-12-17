import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

function createScrollArea(axis: 'horizontal' | 'vertical'): HTMLElement {
  const area = document.createElement('div');
  area.style.overflowX = axis === 'horizontal' ? 'auto' : 'hidden';
  area.style.overflowY = axis === 'vertical' ? 'auto' : 'hidden';
  Object.defineProperties(area, {
    clientWidth: { configurable: true, value: 200 },
    clientHeight: { configurable: true, value: 200 },
    scrollWidth: { configurable: true, value: axis === 'horizontal' ? 600 : 200 },
    scrollHeight: { configurable: true, value: axis === 'vertical' ? 600 : 200 },
    getBoundingClientRect: {
      configurable: true,
      value: () => ({ left: 0, top: 0, right: 200, bottom: 200, width: 200, height: 200 }),
    },
  });
  document.body.append(area);
  return area;
}

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('applies the global theme before public routes render', () => {
    localStorage.removeItem('erp-theme');
    document.documentElement.removeAttribute('data-theme');

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    expect(['light', 'dark']).toContain(document.documentElement.getAttribute('data-theme'));
  });

  it('should keep the product title', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance.title).toBe('POLICALUM');
  });

  it('auto-scrolls horizontal areas while the pointer remains at their right edge', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const area = createScrollArea('horizontal');
    const event = new MouseEvent('pointermove', { bubbles: true, clientX: 198, clientY: 100 });
    Object.defineProperty(event, 'pointerType', { value: 'mouse' });
    area.dispatchEvent(event);

    expect(area.scrollLeft).toBeGreaterThan(0);
    const firstPosition = area.scrollLeft;
    await new Promise<void>((resolve) => window.setTimeout(resolve, 50));
    expect(area.scrollLeft).toBeGreaterThan(firstPosition);
    fixture.destroy();
    area.remove();
  });

  it('auto-scrolls vertical areas when the pointer reaches their bottom edge', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const area = createScrollArea('vertical');
    const event = new MouseEvent('pointermove', { bubbles: true, clientX: 100, clientY: 198 });
    Object.defineProperty(event, 'pointerType', { value: 'mouse' });
    area.dispatchEvent(event);

    expect(area.scrollTop).toBeGreaterThan(0);
    fixture.destroy();
    area.remove();
  });
});
