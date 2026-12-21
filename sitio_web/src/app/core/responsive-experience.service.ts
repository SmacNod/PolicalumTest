import { DestroyRef, Injectable, inject } from '@angular/core';

export type ResponsiveExperience = 'wearable' | 'mobile' | 'tablet' | 'desktop' | 'wide' | 'tv';

interface NetworkInformation {
  saveData?: boolean;
  effectiveType?: string;
}

@Injectable({ providedIn: 'root' })
export class ResponsiveExperienceService {
  private readonly destroyRef = inject(DestroyRef);
  private resizeFrame = 0;

  start(): void {
    this.aplicar();
    window.addEventListener('resize', this.programar, { passive: true });
    window.addEventListener('orientationchange', this.programar, { passive: true });
    this.destroyRef.onDestroy(() => {
      cancelAnimationFrame(this.resizeFrame);
      window.removeEventListener('resize', this.programar);
      window.removeEventListener('orientationchange', this.programar);
    });
  }

  private readonly programar = (): void => {
    if (this.resizeFrame) return;
    this.resizeFrame = requestAnimationFrame(() => {
      this.resizeFrame = 0;
      this.aplicar();
    });
  };

  private aplicar(): void {
    const root = document.documentElement;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const ratio = width / Math.max(height, 1);
    const touch = window.matchMedia('(any-pointer: coarse)').matches;
    const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection;
    const experience: ResponsiveExperience =
      width <= 280 ? 'wearable'
        : width <= 767 ? 'mobile'
          : width <= 1279 ? 'tablet'
            : width >= 1920 && ratio >= 1.7 ? 'tv'
              : width >= 1920 ? 'wide'
                : 'desktop';
    root.dataset['experience'] = experience;
    root.dataset['input'] = touch ? 'touch' : experience === 'tv' ? 'remote' : 'pointer';
    root.dataset['connection'] = connection?.saveData || ['slow-2g', '2g'].includes(connection?.effectiveType ?? '')
      ? 'constrained'
      : 'standard';
    root.style.setProperty('--viewport-height', `${height}px`);
  }
}
