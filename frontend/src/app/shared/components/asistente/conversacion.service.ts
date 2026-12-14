import { Injectable, inject, linkedSignal, signal, computed } from '@angular/core';
import { TokenService } from '../../../services/token.service';

export class Conversacion {
  readonly mensajes = signal<{usuario:boolean; texto:string}[]>([]);
  readonly cargando = signal(false);
  readonly seleccion = signal<{id:string; nombre:string; fraccionId:string; cantidad:number}[]>([]);
  texto = '';
  documento: { nombre: string; contenido: string; filas?: { hoja: string; nombre: string; cantidad: number | null }[] } | null = null;
  agregar(m: {usuario:boolean; texto:string}) {
    this.mensajes.update(items => [...items.slice(-39), m]);
  }
}

@Injectable({providedIn: 'root'})
export class ConversacionService {
  private readonly tokens = inject(TokenService);
  private readonly identidad = computed(() => {
    const user = this.tokens.session();
    return JSON.stringify([this.tokens.sessionGeneration(),user?.id,user?.sedeId,user?.rol]);
  });
  readonly actual = linkedSignal(() => {
    return { usuario: this.identidad(), chat: new Conversacion() };
  });
}
