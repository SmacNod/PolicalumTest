import { Injectable, signal, inject } from '@angular/core';
import { TokenService } from '../../services/token.service';

const CLAVE = 'erp-sede';

/** Sede elegida al entrar. Vacío significa todas las sedes. Cada pestaña guarda la suya. */
@Injectable({ providedIn: 'root' })
export class SedeFiltroService {
  private readonly tokens = inject(TokenService);
  readonly sedeId = signal('');
  readonly nombre = signal('Sedes');
  /** Si se crea una sede desde el selector, al guardarla se entra en esa sede. */
  entrarAlCrear = false;

  constructor() {
    const usuario = this.tokens.getUser();
    if (usuario && usuario.rol !== 'ROLE_ADMIN') {
      this.elegir(usuario.sedeId ?? '', usuario.sedeNombre ?? 'Sede');
      return;
    }
    if (typeof sessionStorage === 'undefined') return;
    const raw = sessionStorage.getItem(CLAVE);
    if (!raw) return;
    try {
      const data = JSON.parse(raw) as { id?: string; nombre?: string };
      this.sedeId.set(data.id ?? '');
      this.nombre.set(data.id ? (data.nombre || 'Sede') : 'Sedes');
    } catch {
      sessionStorage.removeItem(CLAVE);
    }
  }

  elegir(id: string, nombre: string): void {
    const usuario = this.tokens.getUser();
    if (usuario && usuario.rol !== 'ROLE_ADMIN') {
      id = usuario.sedeId ?? '';
      nombre = usuario.sedeNombre ?? 'Sede';
    }
    this.sedeId.set(id);
    this.nombre.set(id ? nombre : 'Sedes');
    if (typeof sessionStorage === 'undefined') return;
    sessionStorage.setItem(CLAVE, JSON.stringify({ id, nombre: this.nombre() }));
  }
}
