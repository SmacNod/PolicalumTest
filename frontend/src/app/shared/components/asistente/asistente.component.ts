import { ConversacionService } from './conversacion.service';
import { SelectorIaComponent } from './selector-ia.component';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, EventEmitter, HostBinding, Input, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../environments/environment';
import { TokenService } from '../../../services/token.service';
import { RespuestaIaComponent } from './respuesta-ia.component';

interface Reconocimiento {
  lang: string; onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null; start(): void;
}

@Component({
  selector: 'app-asistente', standalone: true, imports: [CommonModule, FormsModule, RespuestaIaComponent, SelectorIaComponent],
  template: `
    <button *ngIf="!pagina && !abierto" class="launcher" type="button" (click)="cambiarAbierto(true)" [attr.aria-expanded]="abierto" aria-controls="asistente-panel"><span class="launcher-icon">✦</span>Asistente IA</button>
    <section *ngIf="sesionVigente && (pagina || abierto)" id="asistente-panel" class="panel" aria-label="Asistente del ERP">
      <header><div class="brand-icon">✦</div><div><span class="eyebrow">POLICALUM · ASISTENTE IA</span><strong>¿En qué puedo ayudarte?</strong><small>Tu apoyo para inventario y gestión comercial</small></div><button *ngIf="!pagina" class="close" type="button" (click)="cambiarAbierto(false)" aria-label="Cerrar asistente">×</button></header>
      <input *ngIf="!pagina" class="ancho" type="range" min="320" max="680" value="480" aria-label="Ancho del asistente" (input)="ancho.emit($any($event.target).valueAsNumber)">
      <div class="messages" aria-live="polite">
        <div *ngIf="!mensajes.length" class="welcome"><span class="welcome-icon">✦</span><h2>Hola, estoy aquí para ayudarte</h2><p>Consulta tu información comercial o prepara una cotización con datos del ERP.</p><div class="suggestions"><button type="button" (click)="texto = 'Muéstrame las cotizaciones pendientes'">Cotizaciones pendientes <span>↗</span></button><button type="button" (click)="texto = 'Consulta el stock del producto ' ">Consultar stock <span>↗</span></button><button type="button" (click)="texto = 'Ayúdame a preparar una cotización'">Preparar cotización <span>↗</span></button><button type="button" (click)="texto='Biblioteca '">Buscar en documentos internos <span>↗</span></button></div></div>
        <div *ngFor="let item of mensajes" class="message-row" [class.user-row]="item.usuario"><span class="avatar">{{ item.usuario ? 'TÚ' : '✦' }}</span><div class="bubble"><strong>{{ item.usuario ? 'Tú' : 'Asistente' }}</strong><app-respuesta-ia [texto]="item.texto"></app-respuesta-ia></div></div>
        <div *ngIf="cargando" class="thinking"><span class="pulse"></span> Consultando información…</div>
      </div>
      <details>
        <summary>Preparar cotización</summary>
        <div class="quote">
          <div *ngFor="let sugerencia of sugerencias">
            <p>Producto solicitado: {{ sugerencia.busqueda }} · Cantidad: {{ sugerencia.cantidad ?? 'por indicar' }}</p>
            <button type="button" *ngFor="let candidato of sugerencia.candidatos" [disabled]="!!propuesta" (click)="elegirProducto(sugerencia, candidato)">Agregar {{ candidato.nombre }} {{ candidato.sku }}</button>
            <p *ngIf="!sugerencia.candidatos.length">Sin coincidencias; revisa el catálogo.</p>
          </div>
          <app-selector-ia *ngIf="tokens.isAdmin(); else propia" etiqueta="Sede" recurso="sedes" [valor]="sedeId" [inicial]="tokens.getUser()?.sedeNombre || ''" (cambio)="sedeId=$event" [bloqueado]="!!propuesta"></app-selector-ia>
          <ng-template #propia>Sede · {{ tokens.getUser()?.sedeNombre || 'Asignada' }}</ng-template>
          <app-selector-ia etiqueta="Cliente opcional" recurso="clientes" (cambio)="clienteId=$event" [valor]="clienteId" [bloqueado]="!!propuesta"></app-selector-ia>
          <div *ngFor="let linea of lineas; let i = index">
            <label>Tipo<select [(ngModel)]="linea.tipo" (ngModelChange)="linea.id=''; linea.fraccionId=''; linea.nombre=''" [disabled]="!!propuesta"><option value="producto">Producto</option><option value="servicio">Servicio</option></select></label>
            <app-selector-ia [etiqueta]="linea.tipo" [recurso]="linea.tipo+'s'" [valor]="linea.id" [inicial]="linea.nombre || ''" (cambio)="linea.id=$event; linea.fraccionId=''" [bloqueado]="!!propuesta"></app-selector-ia>
            <app-selector-ia *ngIf="linea.tipo==='producto' && linea.id" etiqueta="Fracción si corresponde" [recurso]="'catalogo-fracciones/producto/'+linea.id+'/disponibles'" [valor]="linea.fraccionId" (cambio)="linea.fraccionId=$event" [bloqueado]="!!propuesta"></app-selector-ia>
            <label>Cantidad<input type="number" min="0.0001" step="0.0001" [(ngModel)]="linea.cantidad" [disabled]="!!propuesta"></label>
            <button type="button" *ngIf="lineas.length > 1" (click)="lineas.splice(i, 1)" [disabled]="!!propuesta">Quitar línea</button>
          </div>
          <button type="button" (click)="agregarLinea()" [disabled]="!!propuesta || lineas.length >= 40">Agregar línea</button>
          <button type="button" (click)="prepararCotizacion()" [disabled]="cargando">Calcular propuesta</button>
          <div *ngIf="propuesta"><p>Total calculado: S/ {{ propuesta.cotizacion.total }}</p><p *ngFor="let l of propuesta.cotizacion.lineas">{{ l.productoNombre || l.servicioNombre }} {{ l.fraccionNombre || '' }}: {{ l.cantidad }} × {{ l.precioUnitarioConIgv }} = {{ l.subtotal }}</p><button type="button" (click)="confirmarCotizacion()" [disabled]="cargando">Confirmar y emitir cotización</button> <button type="button" (click)="propuesta = null" [disabled]="cargando">Descartar</button></div>
        </div>
      </details>
      <form (ngSubmit)="enviar()" class="composer">
        <label class="sr-only" for="asistente-mensaje">Tu consulta</label>
        <textarea id="asistente-mensaje" name="mensaje" [(ngModel)]="texto" maxlength="1000" rows="2" placeholder="Escribe tu consulta aquí…" [disabled]="cargando"></textarea>
        <div class="composer-actions"><button class="action" type="button" (click)="dictar()" [disabled]="escuchando || cargando">{{ escuchando ? '● Escuchando…' : '◉ Dictar' }}</button><label class="voice"><input type="checkbox" name="voz" [(ngModel)]="leerEnVoz"> Leer respuestas</label><button class="send" type="submit" [disabled]="cargando || !texto.trim()">Enviar <span>↑</span></button></div>
        <div class="tools"><label class="file-picker" for="asistente-imagen">＋ {{ imagen ? imagen.name : 'Adjuntar PDF o imagen' }}</label><input id="asistente-imagen" class="sr-only" type="file" accept="image/png,image/jpeg,application/pdf" (change)="seleccionarImagen($event)" [disabled]="cargando"><button type="button" (click)="leerImagen()" [disabled]="!imagen || cargando">Analizar</button><button type="button" (click)="interpretarCotizacion()" [disabled]="!texto.trim() || cargando || !!propuesta">Interpretar cotización</button></div>
        <p class="disclaimer">Las preguntas abiertas y hasta tres preguntas anteriores, los adjuntos y el texto para interpretar se envían a OpenRouter. Las respuestas del ERP no se envían.</p>
      </form>
    </section>`,
  styleUrl: './asistente.component.css',
})
export class AsistenteComponent {
  @Input() @HostBinding('class.pagina') pagina = false;
  @Output() readonly abiertoChange = new EventEmitter<boolean>();
  private readonly http = inject(HttpClient);
  @Output() readonly ancho = new EventEmitter<number>();
  readonly tokens = inject(TokenService);
  private readonly conversaciones = inject(ConversacionService);
  private readonly chat = this.conversaciones.actual().chat;
  get sesionVigente() { return this.chat === this.conversaciones.actual().chat; }
  get texto() { return this.conversaciones.actual().chat.texto; }
  set texto(v:string) { this.chat.texto=v; }
  get cargando() { return this.chat.cargando(); }
  set cargando(v:boolean) { this.chat.cargando.set(v); }
  get mensajes() { return this.conversaciones.actual().chat.mensajes(); }
  abierto = false; escuchando = false; leerEnVoz = false; imagen: File | null = null;
  sedeId = inject(TokenService).getUser()?.sedeId ?? ''; clienteId = '';
  lineas: { tipo: 'producto' | 'servicio'; id: string; nombre?: string; fraccionId: string; cantidad: number }[] = [{ tipo: 'producto', id: '', fraccionId: '', cantidad: 1 }];
  sugerencias: { busqueda: string; cantidad: number | null; candidatos: { id: string; nombre: string; sku: string; fraccionable: boolean }[] }[] = [];
  propuesta: { propuestaId: string; cotizacion: { total: number; lineas: { productoNombre: string; servicioNombre: string; fraccionNombre: string; cantidad: number; precioUnitarioConIgv: number; subtotal: number }[] } } | null = null;

  cambiarAbierto(valor: boolean): void { this.abierto = valor; this.abiertoChange.emit(valor); }

  enviar(): void {
    if (!this.sesionVigente) return;
    const mensaje = this.texto.trim();
    if (!mensaje || this.cargando) return;
    const historial = this.mensajes.filter(m => m.usuario).slice(-3).map(m => ({ rol: 'user', contenido: m.texto.slice(0, 1000) }));
    this.chat.agregar({ usuario: true, texto: mensaje });
    this.texto = ''; this.cargando = true;
    this.http.post<{ respuesta: string }>(`${environment.apiUrl}/api/v1/asistente`, { mensaje, historial, pantalla: this.pagina ? 'centro' : 'lateral' }).subscribe({
      next: r => { this.chat.agregar({ usuario: false, texto: r.respuesta }); this.cargando = false; if (this.chat === this.conversaciones.actual().chat && this.leerEnVoz && 'speechSynthesis' in window) { const voz = new SpeechSynthesisUtterance(r.respuesta); voz.lang = 'es-PE'; window.speechSynthesis.cancel(); window.speechSynthesis.speak(voz); } },
      error: e => { this.chat.agregar({ usuario: false, texto: e.status === 403 ? 'No tienes acceso a esa consulta.' : e.status === 429 ? 'Se alcanzó el límite de consultas. Intenta más tarde.' : e.status === 504 ? 'El proveedor tardó demasiado. Prueba una consulta local de stock.' : e.status === 503 ? 'El asistente aún no está configurado.' : 'No se pudo completar la consulta. Intenta de nuevo.' }); this.cargando = false; },
    });
  }

  dictar(): void {
    const navegador = window as unknown as { SpeechRecognition?: new () => Reconocimiento; webkitSpeechRecognition?: new () => Reconocimiento };
    const Constructor = navegador.SpeechRecognition ?? navegador.webkitSpeechRecognition;
    if (!Constructor) { this.chat.agregar({ usuario: false, texto: 'El dictado no está disponible en este navegador.' }); return; }
    const reconocimiento = new Constructor(); reconocimiento.lang = 'es-PE';
    reconocimiento.onresult = e => { this.texto = (this.texto + ' ' + e.results[0][0].transcript).trim().slice(0, 1000); };
    reconocimiento.onerror = () => { this.escuchando = false; this.chat.agregar({ usuario: false, texto: 'No se pudo usar el micrófono. Revisa el permiso del navegador.' }); };
    reconocimiento.onend = () => { this.escuchando = false; };
    try { this.escuchando = true; reconocimiento.start(); } catch { this.escuchando = false; }
  }

  seleccionarImagen(evento: Event): void {
    const archivo = (evento.target as HTMLInputElement).files?.[0];
    this.imagen = archivo && archivo.size <= 2_000_000 && ['image/png', 'image/jpeg', 'application/pdf'].includes(archivo.type) ? archivo : null;
    if (archivo && !this.imagen) this.chat.agregar({ usuario: false, texto: 'Selecciona un archivo PDF, PNG o JPEG de hasta 2 MB.' });
  }

  leerImagen(): void {
    if (!this.imagen || this.cargando) return;
    const lector = new FileReader(); this.cargando = true;
    lector.onerror = () => { this.cargando = false; this.chat.agregar({ usuario: false, texto: 'No se pudo leer el archivo.' }); };
    lector.onload = () => {
      if (this.chat !== this.conversaciones.actual().chat) return;
      const instruccion = this.texto.trim() || 'Describe y extrae los datos relevantes del documento.';
      this.chat.agregar({ usuario: true, texto: `Analizar documento: ${instruccion}` }); this.texto = '';
      this.http.post<{ respuesta: string }>(`${environment.apiUrl}/api/v1/asistente/imagen`, { datos: lector.result, instruccion }).subscribe({
        next: r => { this.chat.agregar({ usuario: false, texto: r.respuesta }); this.cargando = false; this.imagen = null; },
        error: () => { this.chat.agregar({ usuario: false, texto: 'No se pudo analizar la imagen; comprueba la configuración del modelo y vuelve a intentar.' }); this.cargando = false; },
      });
    };
    lector.readAsDataURL(this.imagen);
  }

  prepararCotizacion(): void {
    this.propuesta = null;
    if (!this.sedeId.trim() || this.lineas.some(l => !l.id.trim() || !(l.cantidad >= 0.0001))) { this.chat.agregar({ usuario: false, texto: 'Indica sede, productos o servicios y cantidades válidos.' }); return; }
    this.cargando = true;
    const solicitud = { sedeId: this.sedeId.trim(), clienteId: this.clienteId.trim() || null, lineas: this.lineas.map(l => ({ productoId: l.tipo === 'producto' ? l.id.trim() : null, servicioId: l.tipo === 'servicio' ? l.id.trim() : null, fraccionId: l.tipo === 'producto' && l.fraccionId.trim() ? l.fraccionId.trim() : null, cantidad: l.cantidad })) };
    this.http.post<NonNullable<AsistenteComponent['propuesta']>>(`${environment.apiUrl}/api/v1/asistente/propuestas`, solicitud).subscribe({
      next: r => { this.propuesta = r; this.cargando = false; },
      error: () => { this.cargando = false; this.chat.agregar({ usuario: false, texto: 'No se pudo calcular la propuesta. Comprueba permisos, identificadores y fracciones del producto.' }); },
    });
  }

  agregarLinea(): void { this.lineas.push({ tipo: 'producto', id: '', fraccionId: '', cantidad: 1 }); }

  interpretarCotizacion(): void {
    const texto = this.texto.trim(); if (!texto || this.cargando) return;
    this.cargando = true;
    this.http.post<{ lineas: AsistenteComponent['sugerencias'] }>(`${environment.apiUrl}/api/v1/asistente/interpretar-cotizacion`, { texto }).subscribe({
      next: r => { this.sugerencias = r.lineas; this.cargando = false; this.chat.agregar({ usuario: false, texto: 'Abre «Preparar cotización» y elige los productos encontrados. Revisa las cantidades y fracciones antes de calcular.' }); },
      error: () => { this.cargando = false; this.chat.agregar({ usuario: false, texto: 'No se pudo interpretar la cotización. Comprueba la configuración, permisos e inténtalo de nuevo.' }); },
    });
  }

  elegirProducto(sugerencia: AsistenteComponent['sugerencias'][number], producto: AsistenteComponent['sugerencias'][number]['candidatos'][number]): void {
    if (this.lineas.length === 1 && !this.lineas[0].id) this.lineas = [];
    if (this.lineas.length >= 40) return;
    this.lineas.push({ tipo: 'producto', id: producto.id, nombre: producto.nombre, fraccionId: '', cantidad: sugerencia.cantidad ?? 0 });
    this.sugerencias = this.sugerencias.filter(s => s !== sugerencia);
    if (producto.fraccionable) this.chat.agregar({ usuario: false, texto: `Selecciona la fracción de ${producto.nombre} antes de calcular.` });
  }

  confirmarCotizacion(): void {
    if (!this.propuesta || this.cargando) return;
    const id = this.propuesta.propuestaId; this.cargando = true;
    this.http.post(`${environment.apiUrl}/api/v1/asistente/propuestas/${id}/confirmar`, {}).subscribe({
      next: () => { this.cargando = false; this.propuesta = null; this.chat.agregar({ usuario: false, texto: 'Cotización emitida correctamente.' }); },
      error: () => { this.cargando = false; this.propuesta = null; this.chat.agregar({ usuario: false, texto: 'No se confirmó la cotización. Revisa el listado antes de volver a intentarlo.' }); },
    });
  }
}
