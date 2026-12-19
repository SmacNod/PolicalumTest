import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { TokenService } from '../../services/token.service';
import { SelectorIaComponent } from '../../shared/components/asistente/selector-ia.component';

interface Fuente {id:string; titulo:string; version:number; pagina:number; seccion:string; contenido:string}
interface Documento {id:string; titulo:string; version:number; aprobado_en?:string; retirado:boolean; trabajadores:boolean; desde:string; hasta?:string; sede_id?:string}
interface Medida {largo:number; ancho:number}
interface Pieza extends Medida {id:string; unidad:string; factor:number}
interface Vista {id:string; resultado:Medida[]; saldo:number}

@Component({
  standalone:true,selector:'app-recursos',imports:[FormsModule,SelectorIaComponent],
  template:`
  <nav aria-label="Herramientas internas">
    <button (click)="abrir('biblioteca')" [attr.aria-expanded]="panel==='biblioteca'">Biblioteca interna</button>
    <button (click)="abrir('piezas')" [attr.aria-expanded]="panel==='piezas'">Piezas y cortes</button>
  </nav>
  @if (panel) {
    <section (input)="vista.set(null)">
    @if (panel==='biblioteca') {
      <h2>Biblioteca interna</h2>
      <p>Busca fragmentos aprobados. La consulta se procesa dentro del ERP.</p>
      <div class="fila"><input type="search" maxlength="200" [(ngModel)]="q" placeholder="Política, manual o ficha técnica" (keyup.enter)="buscar()">
      <label><input type="checkbox" [(ngModel)]="semantica"> Vector local</label>
      <button (click)="buscar()" [disabled]="!q.trim()">Buscar</button></div>
      @for (f of fuentes();track f.id) {
        <article><strong>{{f.titulo}} · v{{f.version}} · p. {{f.pagina}} · {{f.seccion}}</strong>
        <p>{{f.contenido.slice(0,220)}}</p><button (click)="fuente(f.id)">Abrir fuente</button></article>
      }
      @if (admin) {
        <details><summary>Administrar documentos</summary>
        <div class="fila"><label>Título<input [(ngModel)]="titulo" maxlength="160"></label>
        <label>Versión<input type="number" min="1" [(ngModel)]="version"></label>
        <label>Desde<input type="date" [(ngModel)]="desde"></label><label>Hasta<input type="date" [(ngModel)]="hasta"></label>
        <app-selector-ia recurso="sedes" etiqueta="Sede (vacío para todas)" [valor]="sede" (cambio)="sede=$event"></app-selector-ia></div>
        <label><input type="checkbox" [(ngModel)]="trabajadores"> Habilitar para trabajadores con permiso de biblioteca</label>
        @for(f of fragmentos;track $index){
          <div class="fila"><label>Página<input type="number" min="1" [(ngModel)]="f.pagina"></label>
          <label>Sección<input [(ngModel)]="f.seccion" maxlength="120"></label></div>
          <textarea [(ngModel)]="f.contenido" maxlength="2000" rows="4" placeholder="Texto del fragmento"></textarea>
        }
        <div class="fila"><button (click)="agregar()" [disabled]="fragmentos.length>=50">Otro fragmento</button>
        <button (click)="guardar()" [disabled]="!titulo.trim() || !desde">Guardar para revisión</button>
        <button (click)="listar()">Ver versiones</button></div>
        @for(d of documentos();track d.id){
          <article>{{d.titulo}} · v{{d.version}} · {{d.retirado?'Retirado':d.aprobado_en?'Aprobado':'Por revisar'}} · {{d.desde}} — {{d.hasta || 'sin límite'}} · {{d.trabajadores?'Equipo autorizado':'Administración'}} · {{d.sede_id?'Sede específica':'Todas las sedes'}}
          <button (click)="revisar(d)">Revisar</button></article>
        }</details>
      }
      @for(f of detalle();track $index){<article><strong>Página {{f.pagina}} · {{f.seccion}}</strong><p>{{f.contenido}}</p></article>}
      @if (seleccion(); as d) {
        @if(admin && !d.retirado) {
          <div class="fila"><strong>{{d.titulo}} · v{{d.version}}</strong>
          @if(!d.aprobado_en){<button (click)="accion(d,'aprobar')">Confirmar aprobación</button>}
          <button (click)="accion(d,'indexar')">Indexar localmente</button>
          <button (click)="accion(d,'retirar')">Retirar versión</button></div>
        }
      }
    } @else {
      <h2>Existencias por pieza</h2>
      <div class="fila"><app-selector-ia recurso="productos" etiqueta="Producto" [valor]="producto" (cambio)="producto=$event; limpiar()"></app-selector-ia>
      <app-selector-ia recurso="almacenes" etiqueta="Almacén" [valor]="almacen" (cambio)="almacen=$event; limpiar()"></app-selector-ia>
      <button (click)="consultar()" [disabled]="!producto || !almacen">Ver piezas</button></div>
      @for(p of piezas();track p.id){
        <button (click)="pieza=p; vista.set(null)" [disabled]="!admin">{{p.largo}} × {{p.ancho}} {{p.unidad}} · {{p.factor}} · {{p.id.slice(0,8)}}</button>
      }
      @if(admin && producto && almacen){
        @if(pieza;as p){
          <p>Cortar {{p.largo}} × {{p.ancho}} {{p.unidad}} · {{p.id.slice(0,8)}}</p>
          <label>Medir sobre <select [(ngModel)]="transversal"><option [ngValue]="false">Largo</option><option [ngValue]="true">Ancho</option></select></label>
          <input type="number" [(ngModel)]="posicion" aria-label="Medida del corte">
          <button (click)="preparar()">Previsualizar corte</button>
        } @else {
          <details><summary>Activar control con conteo inicial</summary>
          <p>Registra cada pieza física. El total debe coincidir con el saldo. La activación exige piezas de la presentación exacta al vender.</p>
          <div class="fila"><label>Largo base<input type="number" [(ngModel)]="base.largo"></label>
          <label>Ancho base<input type="number" [(ngModel)]="base.ancho"></label>
          <select [(ngModel)]="unidad"><option>mm</option><option>cm</option><option>m</option></select></div>
          @for(m of conteo; track $index){<div class="fila"><label>Largo<input type="number" [(ngModel)]="m.largo"></label><label>Ancho<input type="number" [(ngModel)]="m.ancho"></label>
          <button (click)="conteo.splice($index,1)">Quitar</button></div>}
          <button (click)="agregarPieza()">Añadir pieza</button><button (click)="preparar()">Revisar conteo</button></details>
        }
        @if(vista();as v){
          <article>Saldo equivalente {{v.saldo}} · Resultado de la propuesta
          @for(m of v.resultado;track $index){<p>{{m.largo}} × {{m.ancho}} {{pieza?.unidad || unidad}}</p>}
          <button (click)="confirmar(v)">Confirmar {{pieza?'corte':'activación'}}</button>
          <button (click)="vista.set(null)">Descartar</button></article>
        }
      }
    }
    <p role="status">{{estado()}}</p></section>
  }`,
  styles:[`
    nav,.fila{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
    section,article{margin-top:12px;padding:18px;border:1px solid var(--color-border);border-radius:14px;background:var(--color-surface);color:var(--color-text)}
    h2{font-size:1.1250rem;margin:0}p{white-space:pre-wrap;overflow-wrap:anywhere;color:var(--color-text-muted)}
    button,input,select,textarea{max-width:100%;padding:9px 12px;border-radius:9px;border:1px solid var(--color-border);color:var(--color-text);background:var(--color-input)}
    button,summary{cursor:pointer;font-weight:600}button:hover,button[aria-expanded=true]{color:var(--color-primary);border-color:currentColor}
    button:disabled{opacity:.55}textarea{width:100%}details,.fila{margin-block:12px}label{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
    app-selector-ia{min-width:0;flex:1 1 230px}input[type=number]{width:110px}article{max-height:340px;overflow:auto}
  `]
})
export class RecursosComponent {
  readonly admin=inject(TokenService).isAdmin();
  private readonly http=inject(HttpClient);
  private readonly url=environment.apiUrl+'/api/v1/';
  private readonly bib=this.url+'biblioteca';
  panel=''; q=''; semantica=false; titulo=''; version=1; desde=''; hasta=''; sede=''; trabajadores=false;
  fragmentos=[{pagina:1,seccion:'',contenido:''}];
  readonly fuentes=signal<Fuente[]>([]); readonly detalle=signal<Fuente[]>([]);
  readonly documentos=signal<Documento[]>([]); readonly seleccion=signal<Documento|null>(null);
  readonly estado=signal('');
  producto=''; almacen=''; pieza:Pieza|null=null; unidad='mm'; base={largo:0,ancho:0}; conteo:Medida[]=[];
  transversal=false; posicion=0; readonly piezas=signal<Pieza[]>([]); readonly vista=signal<Vista|null>(null);
  private readonly error=(e:{status:number;error?:{message?:string}})=>this.estado.set(e.status===403?'Sin permiso para esta operación.':e.error?.message || 'No se pudo completar la operación. Verifica la configuración y los datos.');
  abrir(k:string){this.panel=this.panel===k?'':k; this.estado.set(''); this.limpiar(); this.detalle.set([]); this.seleccion.set(null); this.fuentes.set([]);}
  agregar(){this.fragmentos.push({pagina:1,seccion:'',contenido:''});}
  buscar(){if(!this.q.trim())return;this.fuentes.set([]);this.detalle.set([]);this.seleccion.set(null);
    this.http.get<Fuente[]>(this.bib,{params:{q:this.q,semantica:this.semantica}}).subscribe({next:r=>{this.fuentes.set(r);this.estado.set(r.length?'':'Sin fuentes vigentes para esa consulta.');},error:this.error});}
  fuente(id:string){this.seleccion.set(null);this.detalle.set([]);this.http.get<Fuente>(this.bib+'/fuentes/'+id).subscribe({next:r=>this.detalle.set([r]),error:this.error});}
  listar(){this.http.get<Documento[]>(this.bib+'/gestion').subscribe({next:r=>this.documentos.set(r),error:this.error});}
  guardar(){this.http.post(this.bib,{titulo:this.titulo,version:this.version,desde:this.desde,hasta:this.hasta||null,sede:this.sede||null,trabajadores:this.trabajadores,fragmentos:this.fragmentos}).subscribe({next:()=>{this.estado.set('Versión guardada para revisión.');this.listar();},error:this.error});}
  revisar(d:Documento){this.seleccion.set(null);this.detalle.set([]);this.http.get<Fuente[]>(this.bib+'/gestion/'+d.id).subscribe({next:r=>{this.detalle.set(r);this.seleccion.set(d);},error:this.error});}
  accion(d:Documento,op:string){if(!window.confirm(op+' · '+d.titulo+' v'+d.version+'?'))return;
    this.http.post(this.bib+'/'+d.id+'/'+op,{}).subscribe({next:()=>{this.seleccion.set(null);this.fuentes.set([]);this.detalle.set([]);this.listar();this.estado.set('Operación completada.');},error:this.error});}
  limpiar(){this.piezas.set([]);this.pieza=null;this.vista.set(null);this.conteo=[];}
  consultar(){this.limpiar();const producto=this.producto,almacen=this.almacen;
    this.http.get<Pieza[]>(this.url+'piezas',{params:{producto,almacen}}).subscribe({next:r=>{if(producto===this.producto && almacen===this.almacen){this.piezas.set(r);this.estado.set(r.length?'':'Sin piezas registradas disponibles.');}},error:this.error});}
  agregarPieza(){this.conteo.push({...this.base});}
  preparar(){this.vista.set(null);const producto=this.producto,almacen=this.almacen,pieza=this.pieza?.id;
    this.http.post<Vista>(this.url+'piezas/previa',{producto,almacen,pieza,formato:pieza?null:this.base,unidad:this.unidad,conteo:this.conteo,transversal:this.transversal,posicion:this.posicion}).subscribe({next:r=>{if(producto===this.producto && almacen===this.almacen && pieza===this.pieza?.id)this.vista.set(r);},error:this.error});}
  confirmar(v:Vista){this.vista.set(null);this.http.post(this.url+'piezas/'+v.id+'/confirmar',{}).subscribe({next:()=>{this.consultar();this.estado.set('Operación física registrada.');},error:this.error});}
}
