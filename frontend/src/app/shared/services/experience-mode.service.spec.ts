import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ExperienceModeService } from './experience-mode.service';

describe('ExperienceModeService', () => {
  const router = { url: '/inicio', events: of(), navigateByUrl: vi.fn() };

  beforeEach(() => {
    router.url = '/inicio';
    router.navigateByUrl.mockReset();
    TestBed.configureTestingModule({ providers: [{ provide: Router, useValue: router }] });
  });

  afterEach(() => {
    localStorage.removeItem('policalum_experience_mode');
    document.documentElement.removeAttribute('data-experience');
  });

  it('applies and persists a manual TV mode', () => {
    const service = TestBed.inject(ExperienceModeService);

    service.setMode('tv');

    expect(service.mode()).toBe('tv');
    expect(document.documentElement.dataset['experience']).toBe('tv');
    expect(localStorage.getItem('policalum_experience_mode')).toBe('tv');
  });

  it('falls back to standard mode when a saved value is invalid', () => {
    localStorage.setItem('policalum_experience_mode', 'unknown');

    const service = TestBed.inject(ExperienceModeService);

    expect(service.mode()).toBe('standard');
    expect(document.documentElement.dataset['experience']).toBe('standard');
  });

  it('moves focus spatially in TV mode', () => {
    const service = TestBed.inject(ExperienceModeService);
    const left = document.createElement('button');
    const right = document.createElement('button');
    document.body.append(left, right);
    left.getBoundingClientRect = () => ({ left: 0, top: 0, right: 100, bottom: 50, width: 100, height: 50, x: 0, y: 0, toJSON: () => ({}) });
    right.getBoundingClientRect = () => ({ left: 140, top: 0, right: 240, bottom: 50, width: 100, height: 50, x: 140, y: 0, toJSON: () => ({}) });
    left.focus();
    service.setMode('tv');

    service.moveSpatialFocus('ArrowRight');

    expect(document.activeElement).toBe(right);
    left.remove();
    right.remove();
  });

  it('leaves sensitive routes when a special display mode is active', () => {
    router.url = '/modules/finanzas';
    const service = TestBed.inject(ExperienceModeService);

    service.setMode('tv');

    expect(router.navigateByUrl).toHaveBeenCalledWith('/inicio');
  });
});
