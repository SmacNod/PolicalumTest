import { Injectable } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { ExperienceModeService } from './experience-mode.service';

const INACTIVITY_LIMIT = 5 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class KioskSessionService {
  private timer = 0;

  constructor(
    private readonly experience: ExperienceModeService,
    private readonly auth: AuthService,
  ) {
    this.schedule();
    for (const event of ['pointerdown', 'keydown', 'touchstart', 'mousemove']) {
      window.addEventListener(event, this.reset, { passive: true });
    }
  }

  private readonly reset = (): void => {
    window.clearTimeout(this.timer);
    this.schedule();
  };

  private schedule(): void {
    this.timer = window.setTimeout(() => {
      if (this.experience.mode() === 'kiosk') {
        this.auth.logout();
        return;
      }
      this.schedule();
    }, INACTIVITY_LIMIT);
  }
}
