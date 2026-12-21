import { DestroyRef, Injectable, effect, inject, signal } from '@angular/core';
import { CmsStore } from './cms.store';

export type Tema = 'dia' | 'noche';

const CLAVE = 'policalum-tema';

@Injectable({ providedIn: 'root' })
export class TemaService {
  private readonly cms = inject(CmsStore);
  private readonly destroyRef = inject(DestroyRef);
  private manual = this.leerManual() !== null;
  private readonly sistema = window.matchMedia('(prefers-color-scheme: dark)');
  readonly modo = signal<Tema>(this.inicial());
  private readonly alCambiarSistema = (): void => {
    if (!this.manual && this.cms.paquete()?.themeMode !== 'claro') this.aplicar(this.temaSistema());
  };

  constructor() {
    this.aplicar(this.modo());
    this.sistema.addEventListener('change', this.alCambiarSistema);
    this.destroyRef.onDestroy(() => this.sistema.removeEventListener('change', this.alCambiarSistema));
    effect(() => {
      const paquete = this.cms.paquete();
      if (this.manual || !paquete) return;
      this.aplicar(paquete.themeMode === 'claro' ? 'dia' : this.temaSistema());
    });
  }

  alternar(): void {
    const siguiente: Tema = this.modo() === 'noche' ? 'dia' : 'noche';
    this.manual = true;
    this.modo.set(siguiente);
    localStorage.setItem(CLAVE, siguiente);
    this.aplicar(siguiente);
  }

  private aplicar(tema: Tema): void {
    this.modo.set(tema);
    document.documentElement.dataset['tema'] = tema;
  }

  private inicial(): Tema {
    const manual = this.leerManual();
    if (manual) return manual;
    const cms = this.cms.paquete()?.themeMode;
    return cms === 'claro' ? 'dia' : this.temaSistema();
  }

  private leerManual(): Tema | null {
    try {
      const guardado = localStorage.getItem(CLAVE);
      if (guardado === 'dia' || guardado === 'noche') return guardado;
    } catch {
      return null;
    }
    return null;
  }

  private temaSistema(): Tema {
    return this.sistema.matches ? 'noche' : 'dia';
  }
}
