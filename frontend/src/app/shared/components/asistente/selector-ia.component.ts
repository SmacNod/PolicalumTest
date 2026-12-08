import { Component, inject, input, output, signal, OnChanges } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { Subscription } from 'rxjs';

interface Opcion { id:string; nombre?:string; nombreFraccion?:string; codigoSku?:string; numeroDocumento?:string; activo?:boolean; esFraccionable?:boolean; }

@Component({
  selector:'app-selector-ia', standalone:true,
  template:`
    <label>{{ etiqueta() }}
      <input type="search" [disabled]="bloqueado()" [value]="texto" (input)="buscar($any($event.target).value)"
        (focus)="!valor() && consultar(texto)" placeholder="Buscar y seleccionar…" autocomplete="off">
    </label>
    @if (!bloqueado()) {
      @for (op of opciones(); track op.id) {
        <button type="button" (click)="elegir(op)">{{ nombre(op) }}</button>
      }
      <small role="status">{{ estado() }}</small>
    }
  `,
  styles:[`:host,label{display:grid;gap:5px;min-width:0}input,button{min-width:0;width:100%;border-radius:8px;padding:9px;color:var(--color-text);background:var(--color-input);border:1px solid var(--color-border);text-align:left}button:hover{border-color:var(--color-primary)}small{color:var(--color-text-muted)}`]
})
export class SelectorIaComponent implements OnChanges {
  readonly recurso = input.required<string>();
  readonly etiqueta = input.required<string>();
  readonly bloqueado = input(false);
  readonly valor = input('');
  readonly inicial = input('');
  readonly cambio = output<string>();
  readonly seleccion = output<Opcion | null>();
  readonly opciones = signal<Opcion[]>([]);
  readonly estado = signal('');
  private readonly http = inject(HttpClient);
  private peticion?: Subscription;
  private espera?: ReturnType<typeof setTimeout>;
  texto = '';
  ngOnChanges(changes: Record<string,unknown>) {
    if (changes['recurso'] || changes['inicial']) {
      this.cancelar(); this.texto = this.inicial(); this.opciones.set([]); this.estado.set('');
    }
  }
  nombre(op: Opcion) {
    return [op.nombre || op.nombreFraccion, op.codigoSku, op.numeroDocumento ? '••••' + op.numeroDocumento.slice(-4) : ''].filter(Boolean).join(' · ');
  }
  buscar(q:string) {
    this.cancelar(); this.texto=q; this.cambio.emit(''); this.seleccion.emit(null); this.opciones.set([]);
    this.espera=setTimeout(()=>this.consultar(q),250);
  }
  consultar(q:string) {
    this.cancelar();
    const local = this.recurso().startsWith('catalogo-fracciones/') || this.recurso()==='sedes';
    this.estado.set('Buscando…');
    if (this.valor() && !q) this.cambio.emit('');
    this.peticion=this.http.get<Opcion[]|{content:Opcion[]}>(environment.apiUrl+'/api/v1/'+this.recurso(),
      {params:{size:local?200:12,searchTerm:local?'':q.trim(),activo:true}}).subscribe({
      next:r=>{
        const filas=(Array.isArray(r)?r:r.content).filter(o=>o.activo!==false && (!local || this.nombre(o).toLowerCase().includes(q.toLowerCase())));
        this.opciones.set(filas); this.estado.set(filas.length?'':'Sin coincidencias');
      },error:()=>this.estado.set('No se pudo consultar el catálogo.')
    });
  }
  elegir(op: Opcion) { this.texto=this.nombre(op); this.cambio.emit(op.id); this.seleccion.emit(op); this.opciones.set([]); this.estado.set(''); }
  cancelar() { clearTimeout(this.espera); this.peticion?.unsubscribe(); }
  ngOnDestroy() { this.cancelar(); }
}
