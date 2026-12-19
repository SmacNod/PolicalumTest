import { Injectable, inject, signal } from '@angular/core';
import { ToastService } from './toast.service';

export interface ExportProgressState {
  open: boolean;
  fileName: string;
  progress: number | null;
  complete: boolean;
  startedAt: number;
  etaSeconds: number | null;
  error: string | null;
}

@Injectable({ providedIn: 'root' })
export class ExportProgressService {
  private readonly toast = inject(ToastService);
  readonly state = signal<ExportProgressState>({
    open: false,
    fileName: '',
    progress: null,
    complete: false,
    startedAt: 0,
    etaSeconds: null,
    error: null,
  });

  begin(fileName: string): void {
    this.state.set({
      open: true,
      fileName,
      progress: null,
      complete: false,
      startedAt: Date.now(),
      etaSeconds: null,
      error: null,
    });
  }

  update(progress: number | null): void {
    this.state.update((current) => {
      const nextProgress = progress === null ? null : Math.max(0, Math.min(100, Math.round(progress)));
      const elapsed = Math.max(1, (Date.now() - current.startedAt) / 1000);
      const etaSeconds = nextProgress && nextProgress < 100
        ? Math.max(1, Math.round(((100 - nextProgress) / nextProgress) * elapsed))
        : null;
      return { ...current, progress: nextProgress, etaSeconds };
    });
  }

  complete(): void {
    this.state.update((current) => ({
      ...current,
      open: true,
      progress: 100,
      complete: true,
      etaSeconds: 0,
      error: null,
    }));
    const fileName = this.state().fileName;
    this.toast.success(`Archivo ${fileName} generado`);
  }

  fail(message = 'No se pudo generar el archivo.'): void {
    this.state.update((current) => ({ ...current, error: message, etaSeconds: null }));
    this.toast.error(message);
  }

  close(): void {
    if (!this.state().complete && !this.state().error) return;
    this.state.update((current) => ({ ...current, open: false }));
  }
}
