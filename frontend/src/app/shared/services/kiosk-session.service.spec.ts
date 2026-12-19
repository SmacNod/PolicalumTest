import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../services/auth.service';
import { ExperienceModeService } from './experience-mode.service';
import { KioskSessionService } from './kiosk-session.service';

describe('KioskSessionService', () => {
  const logout = vi.fn();
  const mode = signal<'standard' | 'tv' | 'wearable' | 'kiosk'>('standard');

  beforeEach(() => {
    vi.useFakeTimers();
    mode.set('standard');
    logout.mockReset();
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { logout } },
        { provide: ExperienceModeService, useValue: { mode } },
      ],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  it('logs out after five minutes without activity in kiosk mode', () => {
    mode.set('kiosk');
    TestBed.inject(KioskSessionService);

    vi.advanceTimersByTime(5 * 60 * 1000 + 1);

    expect(logout).toHaveBeenCalledOnce();
  });

  it('does not log out an ordinary desktop session', () => {
    TestBed.inject(KioskSessionService);

    vi.advanceTimersByTime(10 * 60 * 1000);

    expect(logout).not.toHaveBeenCalled();
  });
});
