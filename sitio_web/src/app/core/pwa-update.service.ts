import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';

@Injectable({ providedIn: 'root' })
export class PwaUpdateService {
  private readonly destroyRef = inject(DestroyRef);
  private readonly sw = inject(SwUpdate, { optional: true });
  readonly disponible = signal(false);
  readonly aplicando = signal(false);

  constructor() {
    if (!this.sw?.isEnabled) return;
    this.sw.versionUpdates
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((evento) => {
        if (evento.type === 'VERSION_READY') this.disponible.set(true);
      });
  }

  posponer(): void {
    this.disponible.set(false);
  }

  async aplicar(): Promise<void> {
    if (!this.sw?.isEnabled || this.aplicando()) return;
    this.aplicando.set(true);
    try {
      await this.sw.activateUpdate();
      document.location.reload();
    } finally {
      this.aplicando.set(false);
    }
  }
}
