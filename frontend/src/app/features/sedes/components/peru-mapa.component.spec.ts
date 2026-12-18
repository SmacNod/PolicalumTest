import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Map, Marker } from 'maplibre-gl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PeruMapaComponent } from './peru-mapa.component';

const mocks = vi.hoisted(() => {
  const map = {
    addControl: vi.fn(),
    fitBounds: vi.fn(),
    getZoom: vi.fn(() => 5),
    on: vi.fn(),
    remove: vi.fn(),
    resize: vi.fn(),
    setCenter: vi.fn(),
    setZoom: vi.fn(),
  };
  const marker = {
    addTo: vi.fn(),
    getLngLat: vi.fn(() => ({ lat: -9.19, lng: -75.01 })),
    on: vi.fn(),
    remove: vi.fn(),
    setLngLat: vi.fn(),
    setPopup: vi.fn(),
  };
  marker.addTo.mockReturnValue(marker);
  marker.on.mockReturnValue(marker);
  marker.setLngLat.mockReturnValue(marker);

  return { map, marker, markerElements: [] as HTMLElement[] };
});

vi.mock('maplibre-gl', () => ({
  Map: vi.fn(function () { return mocks.map; }),
  Marker: vi.fn(function (options: { element: HTMLElement }) {
    mocks.markerElements.push(options.element);
    return mocks.marker;
  }),
  NavigationControl: vi.fn(function () { return {}; }),
  Popup: vi.fn(function () { return { setHTML: vi.fn().mockReturnThis() }; }),
  setWorkerUrl: vi.fn(),
}));

describe('PeruMapaComponent', () => {
  let fixture: ComponentFixture<PeruMapaComponent>;

  beforeEach(async () => {
    vi.clearAllMocks();
    mocks.markerElements.length = 0;
    await TestBed.configureTestingModule({
      imports: [PeruMapaComponent],
    }).compileComponents();
  });

  afterEach(() => {
    fixture?.destroy();
    document.getElementById('maplibre-gl-styles')?.remove();
  });

  it('loads the stylesheet from the Angular public asset path', () => {
    fixture = TestBed.createComponent(PeruMapaComponent);
    fixture.detectChanges();

    const stylesheet = document.getElementById('maplibre-gl-styles') as HTMLLinkElement;
    expect(stylesheet.href).toContain('/assets/maplibre/maplibre-gl.css');
  });

  it('initializes a branch picker with OpenFreeMap and longitude-first coordinates', async () => {
    fixture = TestBed.createComponent(PeruMapaComponent);
    fixture.componentInstance.elegir = true;
    fixture.componentInstance.marca = { latitud: -9.19, longitud: -75.01 };
    fixture.detectChanges();
    document.getElementById('maplibre-gl-styles')?.dispatchEvent(new Event('load'));
    await fixture.whenStable();

    expect(Map).toHaveBeenCalledWith(expect.objectContaining({
      center: [-75.01, -9.19],
      scrollZoom: false,
      style: 'https://tiles.openfreemap.org/styles/liberty',
    }));
    expect(Marker).toHaveBeenCalledWith(expect.objectContaining({ draggable: true }));
    expect(mocks.marker.setLngLat).toHaveBeenCalledWith([-75.01, -9.19]);
  });

  it('lets keyboard users nudge the selected location and emits its coordinates', async () => {
    fixture = TestBed.createComponent(PeruMapaComponent);
    fixture.componentInstance.elegir = true;
    fixture.componentInstance.marca = { latitud: -9.19, longitud: -75.01 };
    const cambios: { latitud: number; longitud: number }[] = [];
    fixture.componentInstance.marcaChange.subscribe((punto) => cambios.push(punto));
    fixture.detectChanges();
    document.getElementById('maplibre-gl-styles')?.dispatchEvent(new Event('load'));
    await fixture.whenStable();

    const pin = mocks.markerElements[0] as HTMLButtonElement;
    pin.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

    expect(mocks.marker.setLngLat).toHaveBeenLastCalledWith([-75.0099, -9.19]);
    expect(cambios).toEqual([{ latitud: -9.19, longitud: -75.0099 }]);
  });
});
