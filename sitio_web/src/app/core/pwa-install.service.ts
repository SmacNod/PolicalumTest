import { DestroyRef, Injectable, inject, signal } from '@angular/core';

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

@Injectable({ providedIn: 'root' })
export class PwaInstallService {
  private readonly destroyRef = inject(DestroyRef);
  private evento?: InstallPrompt;
  readonly disponible = signal(false);
  readonly instalando = signal(false);
  readonly instalado = signal(typeof window.matchMedia === 'function'
    && window.matchMedia('(display-mode: standalone)').matches);
  readonly manual = signal(!this.instalado() && /iPhone|iPad|iPod/i.test(navigator.userAgent)
    && !navigator.userAgent.toLowerCase().includes('crios'));

  private readonly capturar = (evento: Event): void => {
    const instalacion = evento as InstallPrompt;
    if (typeof instalacion.prompt !== 'function' || !('userChoice' in instalacion)) return;
    evento.preventDefault();
    this.evento = instalacion;
    if (!this.instalado()) this.disponible.set(true);
  };
  private readonly alInstalar = (): void => {
    this.instalado.set(true);
    this.disponible.set(false);
    this.evento = undefined;
  };

  constructor() {
    window.addEventListener('beforeinstallprompt', this.capturar);
    window.addEventListener('appinstalled', this.alInstalar);
    this.destroyRef.onDestroy(() => {
      window.removeEventListener('beforeinstallprompt', this.capturar);
      window.removeEventListener('appinstalled', this.alInstalar);
    });
  }

  async instalar(): Promise<void> {
    if (!this.evento || this.instalando()) return;
    this.instalando.set(true);
    try {
      await this.evento.prompt();
      const eleccion = await this.evento.userChoice;
      this.disponible.set(false);
      this.instalado.set(eleccion.outcome === 'accepted');
      this.evento = undefined;
    } finally {
      this.instalando.set(false);
    }
  }

  ocultarManual(): void {
    this.manual.set(false);
  }
}
