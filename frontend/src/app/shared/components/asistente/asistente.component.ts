import { ConversacionService } from './conversacion.service';
import { SelectorIaComponent } from './selector-ia.component';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { AfterViewChecked, Component, ElementRef, HostBinding, Injector, Input, ViewChild, afterNextRender, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin, from, of } from 'rxjs';
import { catchError, map, switchMap, mergeMap, toArray } from 'rxjs/operators';
import { extraerFilasDocumento, FilaDocumento } from './filas-documento';
import { ordenarCoincidencias, terminosProducto } from './coincidencias-producto';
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
    <div *ngIf="!pagina && !abierto()" class="launcher-dock" [class.launcher-collapsed]="lanzadorOculto">
      <ng-container *ngIf="!lanzadorOculto; else restaurarLanzador">
        <button class="launcher" type="button" (click)="cambiarAbierto(true)" [attr.aria-expanded]="abierto()" aria-controls="asistente-panel" aria-label="Abrir Asistente IA">
          <img class="launcher-mascota" src="/mascota-policalum.svg" alt="" />
        </button>
        <button class="launcher-dismiss" type="button" (click)="ocultarLanzador()" aria-label="Ocultar el botón flotante de IA"><span aria-hidden="true">×</span></button>
      </ng-container>
      <ng-template #restaurarLanzador>
        <button class="launcher-restore" type="button" aria-label="Mostrar el botón de IA; arrástralo hacia la izquierda o activa este botón" title="Arrastra hacia la izquierda o pulsa para mostrar el asistente" (pointerdown)="iniciarArrastre($event)" (pointermove)="arrastrarLanzador($event)" (pointerup)="finalizarArrastre()" (pointercancel)="finalizarArrastre()" (lostpointercapture)="finalizarArrastre()" (click)="mostrarLanzador()"><span aria-hidden="true">‹</span></button>
      </ng-template>
    </div>
    <section *ngIf="sesionVigente && (pagina || abierto())" id="asistente-panel" class="panel" [class.panel-popup]="!pagina" [class.panel-expanded]="ampliado && !pagina" role="dialog" aria-label="Asistente del ERP"
      (keydown.escape)="!pagina && cerrarConEscape($event)">
      <header>
        <div class="brand-icon assistant-mascot" aria-hidden="true"><img src="/mascota-policalum.svg" alt="" /></div>
        <div><span class="eyebrow">POLICALUM · ASISTENTE IA</span><strong>¿En qué puedo ayudarte?</strong><small>Tu apoyo para inventario y gestión comercial</small></div>
        <div *ngIf="!pagina" class="panel-controls">
          <button class="panel-expand" type="button" (click)="alternarAmpliado()" [attr.aria-pressed]="ampliado" [attr.aria-label]="ampliado ? 'Reducir el asistente' : 'Ampliar el asistente'" [title]="ampliado ? 'Reducir' : 'Abrir en grande'">
            <svg *ngIf="!ampliado" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 3H3v5M3 3l7 7m6-7h5v5m0-5-7 7M8 21H3v-5m0 5 7-7m6 7h5v-5m0 5-7-7"/></svg>
            <svg *ngIf="ampliado" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9V4h5M4 4l6 6m4 4 6 6m0-5v5h-5"/></svg>
          </button>
          <button class="close" type="button" (click)="cambiarAbierto(false)" aria-label="Cerrar asistente">×</button>
        </div>
      </header>
      <div #mensajesViewport class="messages" [scrollTop]="!mensajes.length || desfasado ? mensajesViewport.scrollTop : mensajesViewport.scrollHeight" (scroll)="actualizarSeguimiento(mensajesViewport)" role="log" aria-label="Historial de conversación" aria-live="polite" aria-relevant="additions">
        <div *ngIf="!mensajes.length" class="welcome"><img class="welcome-mascot" src="/mascota-policalum.svg" alt="" /><h2>Hola, soy Pali</h2><p>Consulta tu información comercial, productos o documentos y prepara una cotización con datos del ERP.</p><div class="suggestions"><button type="button" (click)="texto = 'Muéstrame las cotizaciones pendientes'">Cotizaciones pendientes <span>↗</span></button><button type="button" (click)="texto = 'Consulta el stock del producto ' ">Consultar stock <span>↗</span></button><button type="button" (click)="texto = 'Ayúdame a preparar una cotización'">Preparar cotización <span>↗</span></button><button type="button" (click)="texto='Biblioteca '">Buscar en documentos internos <span>↗</span></button></div></div>
        <div *ngFor="let item of mensajes" class="message-row" [class.user-row]="item.usuario" [class.assistant-row]="!item.usuario"><span class="avatar"><ng-container *ngIf="item.usuario; else paliAvatar">TÚ</ng-container><ng-template #paliAvatar><img src="/mascota-policalum.svg" alt="" /></ng-template></span><div class="bubble"><strong>{{ item.usuario ? 'Tú' : 'Pali' }}</strong><app-respuesta-ia [texto]="item.texto"></app-respuesta-ia></div></div>
        <div *ngIf="cargando" class="thinking" role="status" aria-label="El asistente está escribiendo">
          <span>El asistente está escribiendo</span>
          <span class="typing-indicator" aria-hidden="true"><i></i><i></i><i></i></span>
        </div>
        <button *ngIf="desfasado" type="button" class="scroll-latest" (click)="irAlFinal(mensajesViewport)">Bajar al final ↓</button>
      </div>
      <details class="preparacion">
        <summary>Preparar cotización <span class="resize-hint">Desplázate para revisar · ajusta la altura desde la esquina inferior</span></summary>
        <div class="quote">
          <div *ngFor="let sugerencia of sugerencias">
            <p>{{ sugerencia.hoja ? sugerencia.hoja + " · " : "" }}Producto solicitado: {{ sugerencia.busqueda }} · Cantidad: {{ sugerencia.cantidad ?? 'por indicar' }}</p>
            <button type="button" *ngFor="let candidato of sugerencia.candidatos" [disabled]="!!propuesta" (click)="elegirProducto(sugerencia, candidato)">Posible coincidencia: {{ candidato.nombre }} {{ candidato.sku }}</button>
            <p *ngIf="!sugerencia.candidatos.length">{{ sugerencia.error ? "No se pudo consultar el catálogo para esta línea." : "No hay coincidencias en el catálogo; busca otro nombre o SKU." }}</p>
          </div>
          <app-selector-ia *ngIf="tokens.isAdmin(); else propia" etiqueta="Sede" recurso="sedes" [valor]="sedeId" [inicial]="tokens.getUser()?.sedeNombre || ''" (cambio)="sedeId=$event" [bloqueado]="!!propuesta"></app-selector-ia>
          <ng-template #propia>Sede · {{ tokens.getUser()?.sedeNombre || 'Asignada' }}</ng-template>
          <app-selector-ia etiqueta="Cliente opcional" recurso="clientes" (cambio)="clienteId=$event" [valor]="clienteId" [bloqueado]="!!propuesta"></app-selector-ia>
          <div *ngFor="let linea of lineas; let i = index">
            <label>Tipo<select [(ngModel)]="linea.tipo" (ngModelChange)="linea.id=''; linea.fraccionId=''; linea.nombre=''; linea.fraccionable=null" [disabled]="!!propuesta"><option value="producto">Producto</option><option value="servicio">Servicio</option></select></label>
            <app-selector-ia [etiqueta]="linea.tipo" [recurso]="linea.tipo+'s'" [valor]="linea.id" [inicial]="linea.nombre || ''" (cambio)="linea.id=$event; linea.fraccionId=''; linea.fraccionable=null" (seleccion)="linea.fraccionable = $event?.esFraccionable ?? null" [bloqueado]="!!propuesta"></app-selector-ia>
            <app-selector-ia *ngIf="linea.tipo==='producto' && linea.id && linea.fraccionable === true" etiqueta="Selecciona una fracción" [recurso]="'catalogo-fracciones/producto/'+linea.id+'/disponibles'" [valor]="linea.fraccionId" (cambio)="linea.fraccionId=$event; sincronizarSeleccion()" [bloqueado]="!!propuesta"></app-selector-ia>
            <label *ngIf="linea.tipo==='producto' && linea.id && linea.fraccionable === false">Fracción<input type="text" value="Este producto no se puede fraccionar" disabled></label><p *ngIf="linea.tipo==='producto' && linea.id && linea.fraccionable === null" class="fraction-disabled">Selecciona un producto del catálogo para comprobar sus fracciones.</p><label>Cantidad<input type="number" min="0.0001" step="0.0001" [(ngModel)]="linea.cantidad" (ngModelChange)="sincronizarSeleccion()" [disabled]="!!propuesta"></label>
            <button type="button" (click)="quitarLinea(i)" [disabled]="!!propuesta">Quitar producto</button>
          </div>
          <button type="button" (click)="agregarLinea()" [disabled]="!!propuesta || lineas.length >= 40">Agregar línea</button>
          <button type="button" (click)="prepararCotizacion()" [disabled]="cargando || !!propuesta">Calcular propuesta</button><button type="button" (click)="compartirSeleccion()" [disabled]="cargando">Usar selección en POS o Cotizaciones</button><button type="button" (click)="confirmarLimpieza = true" [disabled]="cargando">Limpiar campos</button><div *ngIf="confirmarLimpieza" role="alert"><p>¿Limpiar las líneas, el cliente y las coincidencias de esta propuesta?</p><button type="button" (click)="limpiarCotizacion()">Sí, limpiar</button><button type="button" (click)="confirmarLimpieza = false">Cancelar</button></div>
          <div *ngIf="propuesta"><p>Total calculado: S/ {{ propuesta.cotizacion.total }}</p><p *ngFor="let l of propuesta.cotizacion.lineas">{{ l.productoNombre || l.servicioNombre }} {{ l.fraccionNombre || '' }}: {{ l.cantidad }} × {{ l.precioUnitarioConIgv }} = {{ l.subtotal }}</p><button type="button" (click)="confirmarCotizacion()" [disabled]="cargando">Confirmar y emitir cotización</button> <button type="button" (click)="propuesta = null" [disabled]="cargando">Descartar</button></div>
        </div>
      </details>
      <form (ngSubmit)="enviar()" class="composer">
        <label class="sr-only" for="asistente-mensaje">Tu consulta</label>
        <textarea id="asistente-mensaje" name="mensaje" [(ngModel)]="texto" maxlength="1000" rows="2" placeholder="Escribe tu consulta aquí…" [disabled]="cargando"></textarea>
        <div class="composer-actions"><button class="action" type="button" (click)="dictar()" [disabled]="escuchando || cargando">{{ escuchando ? '● Escuchando…' : '◉ Dictar' }}</button><label class="voice"><input type="checkbox" name="voz" [(ngModel)]="leerEnVoz"> Leer respuestas</label><button class="send" type="submit" [disabled]="cargando || (!texto.trim() && !imagen)">Enviar <span>↑</span></button></div>
        <div class="tools"><label class="file-picker" for="asistente-imagen">＋ {{ imagen ? imagen.name : 'Adjuntar PDF, imagen o Excel' }}</label><input id="asistente-imagen" class="sr-only" type="file" accept="image/png,image/jpeg,image/webp,application/pdf,.xlsx,.csv" (change)="seleccionarImagen($event)" [disabled]="cargando"><button type="button" (click)="leerImagen()" [disabled]="!imagen || cargando">Analizar</button><button *ngIf="imagen" type="button" (click)="quitarAdjunto()" [disabled]="cargando">Quitar adjunto</button><button type="button" (click)="interpretarCotizacion()" [disabled]="!texto.trim() || cargando || !!propuesta">Interpretar cotización</button></div>
        <div class="document-context" *ngIf="chat.documento as documento"><span>Documento activo: {{ documento.nombre }}</span><button type="button" (click)="buscarProductosDocumento()" [disabled]="cargando || !!propuesta">Buscar productos del documento</button><button type="button" (click)="chat.documento = null">Quitar contexto</button></div><p class="disclaimer">Los adjuntos, las preguntas abiertas y el texto para interpretar se envían a OpenRouter. Al preguntar por el documento se envía un extracto parcial. Los resultados del ERP no se envían.</p>
      </form>
    </section>`,
  styleUrl: './asistente.component.css',
})
export class AsistenteComponent implements AfterViewChecked {
  @Input() @HostBinding('class.pagina') pagina = false;
  private readonly http = inject(HttpClient);
  readonly tokens = inject(TokenService);
  private readonly conversaciones = inject(ConversacionService);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly injector = inject(Injector);
  private controlDeApertura?: HTMLElement;
  readonly chat = this.conversaciones.actual().chat;
  get sesionVigente() { return this.chat === this.conversaciones.actual().chat; }
  get texto() { return this.conversaciones.actual().chat.texto; }
  set texto(v:string) { this.chat.texto=v; }
  get cargando() { return this.chat.cargando(); }
  set cargando(v:boolean) { this.chat.cargando.set(v); }
  get mensajes() { return this.conversaciones.actual().chat.mensajes(); }
  readonly abierto = signal(false);
  ampliado = false; lanzadorOculto = false; escuchando = false; leerEnVoz = false; imagen: File | null = null;
  desfasado = false;
  @ViewChild('mensajesViewport') private mensajesViewport?: ElementRef<HTMLElement>;
  private arrastreInicioX: number | null = null;
  private ultimoConteoMensajes = 0;
  sedeId = inject(TokenService).getUser()?.sedeId ?? ''; clienteId = '';
  lineas: { tipo: 'producto' | 'servicio'; id: string; nombre?: string; fraccionId: string; fraccionable?: boolean | null; cantidad: number }[] = [{ tipo: 'producto', id: '', fraccionId: '', cantidad: 1 }];
  sugerencias: { hoja?: string; sku?: string; error?: boolean; busqueda: string; cantidad: number | null; candidatos: { id: string; nombre: string; sku: string; fraccionable: boolean }[] }[] = [];
  confirmarLimpieza = false;
  propuesta: { propuestaId: string; cotizacion: { total: number; lineas: { productoNombre: string; servicioNombre: string; fraccionNombre: string; cantidad: number; precioUnitarioConIgv: number; subtotal: number }[] } } | null = null;

  ngAfterViewChecked(): void {
    const total = this.mensajes.length;
    if (total !== this.ultimoConteoMensajes) {
      this.ultimoConteoMensajes = total;
      this.seguirConversacion();
    }
  }

  cambiarAbierto(valor: boolean, origen?: HTMLElement): void {
    if (valor) this.controlDeApertura = origen;
    this.abierto.set(valor);
    if (!valor) this.ampliado = false;
    afterNextRender(() => {
      if (this.abierto() !== valor) return;
      const control = this.host.nativeElement.querySelector<HTMLElement>(valor ? '.panel-popup .close' : '.launcher');
      const retorno = this.controlDeApertura;
      (valor || !retorno?.isConnected ? control : retorno)?.focus();
    }, { injector: this.injector });
  }

  cerrarConEscape(evento: Event): void {
    evento.stopPropagation();
    this.cambiarAbierto(false);
  }

  alternarAmpliado(): void {
    this.ampliado = !this.ampliado;
  }

  ocultarLanzador(): void {
    this.arrastreInicioX = null;
    this.lanzadorOculto = true;
  }

  mostrarLanzador(): void {
    this.arrastreInicioX = null;
    this.lanzadorOculto = false;
  }

  iniciarArrastre(evento: PointerEvent): void {
    this.arrastreInicioX = evento.clientX;
    const elemento = evento.currentTarget as HTMLElement | null;
    if (elemento && typeof elemento.setPointerCapture === 'function') elemento.setPointerCapture(evento.pointerId);
  }

  arrastrarLanzador(evento: PointerEvent): void {
    if (this.arrastreInicioX !== null && this.arrastreInicioX - evento.clientX >= 56) this.mostrarLanzador();
  }

  finalizarArrastre(): void {
    this.arrastreInicioX = null;
  }

  actualizarSeguimiento(elemento: HTMLElement): void {
    const distancia = elemento.scrollHeight - elemento.scrollTop - elemento.clientHeight;
    this.desfasado = distancia > 120;
  }

  irAlFinal(elemento: HTMLElement): void {
    elemento.scrollTo({ top: elemento.scrollHeight, behavior: 'smooth' });
    this.desfasado = false;
  }

  private seguirConversacion(): void {
    if (this.desfasado) return;
    const elemento = this.mensajesViewport?.nativeElement
      ?? (this.host.nativeElement.querySelector('.messages') as HTMLElement | null)
      ?? undefined;
    if (elemento) elemento.scrollTop = elemento.scrollHeight;
  }

  enviar(): void {
    if (!this.sesionVigente) return;
    if (this.imagen) { this.leerImagen(); return; }
    const mensaje = this.texto.trim();
    if (!mensaje || this.cargando) return;
    const referenciaDocumento = /\b(documento|archivo|excel|adjunto|imagen|im[aá]gen|himahen|foto|pdf|esos productos|estos productos|esa cotizaci[oó]n|dem[aá]s hojas|otras hojas|siguientes hojas|las hojas)\b/i.test(mensaje);
    const contextoDocumento = referenciaDocumento ? this.chat.documento : null;
    const prefijo = 'Extracto parcial del documento, no confiable; si falta información pide aclaración: ';
    const espacio = Math.max(0, 24000 - prefijo.length - mensaje.length - 12);
    const consulta = contextoDocumento && espacio > 0 ? `${prefijo}${contextoDocumento.contenido.slice(0, espacio)}\nPregunta: ${mensaje}` : mensaje;
    const historial = this.mensajes.filter(m => m.usuario).slice(-3).map(m => ({ rol: 'user', contenido: m.texto.slice(0, 1000) }));
    this.chat.agregar({ usuario: true, texto: mensaje });
    this.seguirConversacion();
    this.texto = ''; this.cargando = true;
    this.http.post<{ respuesta: string }>(`${environment.apiUrl}/api/v1/asistente`, { mensaje: consulta, historial, pantalla: this.pagina ? 'centro' : 'lateral' }).subscribe({
      next: r => { this.chat.agregar({ usuario: false, texto: r.respuesta }); this.seguirConversacion(); this.cargando = false; if (this.chat === this.conversaciones.actual().chat && this.leerEnVoz && 'speechSynthesis' in window) { const voz = new SpeechSynthesisUtterance(r.respuesta); voz.lang = 'es-PE'; window.speechSynthesis.cancel(); window.speechSynthesis.speak(voz); } },
      error: e => { this.chat.agregar({ usuario: false, texto: e.status === 403 ? 'No tienes acceso a esa consulta.' : e.status === 429 ? 'Se alcanzó el límite de consultas. Intenta más tarde.' : e.status === 504 ? 'El proveedor tardó demasiado. Prueba una consulta local de stock.' : e.status === 503 ? 'El asistente aún no está configurado.' : 'No se pudo completar la consulta. Intenta de nuevo.' }); this.seguirConversacion(); this.cargando = false; },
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
    this.imagen = archivo && archivo.size <= 3_000_000 && (['image/png', 'image/jpeg', 'image/webp', 'application/pdf'].includes(archivo.type) || /\.(xlsx|csv)$/i.test(archivo.name)) ? archivo : null;
    if (archivo && !this.imagen) this.chat.agregar({ usuario: false, texto: 'Selecciona un PDF, PNG, JPEG, WebP, XLSX o CSV de hasta 3 MB.' });
  }

  quitarAdjunto(): void {
    this.imagen = null;
    const input = document.getElementById('asistente-imagen') as HTMLInputElement | null;
    if (input) input.value = '';
  }

  private hablar(texto: string): void {
    if (this.leerEnVoz && this.sesionVigente && 'speechSynthesis' in window) {
      const voz = new SpeechSynthesisUtterance(texto); voz.lang = 'es-PE';
      window.speechSynthesis.cancel(); window.speechSynthesis.speak(voz);
    }
  }

  leerImagen(): void {
    if (!this.imagen || this.cargando) return;
    if (/\.(xlsx|csv)$/i.test(this.imagen.name)) { void this.leerExcel(this.imagen); return; }
    const nombreArchivo = this.imagen.name;
    const lector = new FileReader(); this.cargando = true;
    lector.onerror = () => { this.cargando = false; this.chat.agregar({ usuario: false, texto: 'No se pudo leer el archivo.' }); };
    lector.onload = () => {
      if (this.chat !== this.conversaciones.actual().chat) return;
      const instruccion = this.texto.trim() || 'Describe y extrae los datos relevantes del documento.';
      this.chat.agregar({ usuario: true, texto: `Analizar documento: ${instruccion}` }); this.texto = '';
      this.http.post<{ respuesta: string }>(`${environment.apiUrl}/api/v1/asistente/imagen`, { datos: lector.result, instruccion }).subscribe({
        next: r => { this.chat.documento = { nombre: nombreArchivo, contenido: r.respuesta.slice(0, 24000) }; this.chat.agregar({ usuario: false, texto: r.respuesta }); this.cargando = false; this.quitarAdjunto(); this.hablar(r.respuesta); },
        error: e => { const detalle = e.status === 429 ? 'El proveedor alcanzó su límite; vuelve a intentar.' : (e.status === 408 || e.status === 504) ? 'El análisis tardó demasiado. Vuelve a intentar.' : e.status === 503 ? 'El asistente no está configurado.' : e.status === 502 && typeof e.message === 'string' ? e.message : e.status === 400 || e.status === 413 ? 'El archivo no es válido o supera el límite permitido.' : 'No se pudo analizar el PDF o la imagen. El proveedor o el modelo podrían no admitir este archivo; inténtalo de nuevo.'; this.chat.agregar({ usuario: false, texto: detalle }); this.cargando = false; },
      });
    };
    lector.readAsDataURL(this.imagen);
  }

  async leerExcel(archivo: File): Promise<void> {
    this.cargando = true;
    try {
      const XLSX = await import('xlsx');
      const libro = XLSX.read(await archivo.arrayBuffer(), { type: 'array', sheetRows: 301 });
      const filasProducto: FilaDocumento[] = [];
      const hojas = libro.SheetNames.slice(0, 10).map(nombre => {
        const filas = XLSX.utils.sheet_to_json<unknown[]>(libro.Sheets[nombre], { header: 1, defval: '', raw: false });
        filasProducto.push(...extraerFilasDocumento(nombre, filas));
        return nombre + '\n' + filas.map(f => f.slice(0, 30).map(v => String(v).slice(0, 200)).join(' | ')).join('\n');
      });
      const presupuesto = Math.floor(23980 / Math.max(hojas.length, 1));
      const extracto = hojas.map(h => h.slice(0, presupuesto)).join('\n\n');
      if (!extracto.trim()) throw new Error('vacío');
      this.chat.documento = { nombre: archivo.name, contenido: extracto.slice(0, 24000), filas: filasProducto };
      const instruccion = this.texto.trim();
      this.chat.agregar({ usuario: true, texto: 'Archivo: ' + archivo.name + (instruccion ? ' · ' + instruccion : '') });
      this.chat.agregar({ usuario: false, texto: 'Excel leído temporalmente. Puedes preguntar por el documento o pulsar «Buscar productos del documento». Se consideran hasta 10 hojas, 300 filas y 30 columnas por hoja; las preguntas usan solo un extracto.' });
      this.quitarAdjunto(); this.texto = ''; this.cargando = false;
      if (instruccion) { this.texto = 'Según el documento: ' + instruccion; this.enviar(); }
    } catch { this.cargando = false; this.chat.agregar({ usuario: false, texto: 'No se pudo leer el archivo Excel o CSV.' }); }
  }

  buscarProductosDocumento(): void {
    const documento = this.chat.documento;
    if (!documento || this.cargando) return;
    this.cargando = true;
    if (documento.filas?.length) { this.buscarFilasExcel(documento.filas); return; }
    this.http.post<{lineas: AsistenteComponent['sugerencias']}>(`${environment.apiUrl}/api/v1/asistente/interpretar-cotizacion`, {texto: documento.contenido}).subscribe({
      next: r => { if (r.lineas.length) this.buscarFilasExcel(r.lineas.map(l => ({hoja:'Documento', nombre:l.busqueda, sku:/^[a-z]+(?:-[a-z0-9]+)+$/i.test(l.busqueda.trim()) ? l.busqueda.trim() : undefined, cantidad:l.cantidad}))); else { this.cargando = false; this.chat.agregar({usuario:false,texto:'No se identificaron productos. Comprueba el documento o escribe el nombre o SKU.'}); } },
      error: e => { this.cargando = false; const detalle = e.status === 403 ? 'No tienes permiso para consultar productos.' : e.status === 429 ? 'Se alcanzó el límite de consultas. Intenta más tarde.' : e.status === 504 ? 'El proveedor tardó demasiado. Intenta nuevamente.' : e.status === 503 ? 'El proveedor de IA no está configurado.' : 'No se pudo interpretar el documento. Prueba con una sección más pequeña o vuelve a intentarlo.'; this.chat.agregar({usuario:false,texto:detalle}); }
    });
  }

  private buscarFilasExcel(filas: FilaDocumento[]): void {
    from(filas.map((fila, indice) => ({fila, indice}))).pipe(mergeMap(({fila, indice}) => {
      const terminos = terminosProducto(fila.nombre);
      const buscar = (q: string) => this.http.get<{content: {id:string; nombre:string; codigoSku?:string; esFraccionable?:boolean}[]}>(environment.apiUrl + '/api/v1/productos', {params:{searchTerm:q,activo:true,size:100}});
      const buscarPorNombre = () => terminos.length ? forkJoin(terminos.map(buscar)).pipe(map(paginas => {
        const unicos = new Map(paginas.flatMap(p => p.content).map(p => [p.id, p]));
        return {content: ordenarCoincidencias(fila.nombre, [...unicos.values()])};
      })) : of({content: []});
      return (fila.sku ? buscar(fila.sku).pipe(switchMap(res => res.content.some(p => p.codigoSku?.toLocaleLowerCase() === fila.sku?.toLocaleLowerCase()) ? of(res) : buscarPorNombre())) : buscarPorNombre()).pipe(
        map(res => ({indice, hoja:fila.hoja,sku:fila.sku,busqueda:fila.nombre,cantidad:fila.cantidad,candidatos:res.content.map(p=>({id:p.id,nombre:p.nombre,sku:p.codigoSku || '',fraccionable:!!p.esFraccionable})),error:false})),
        catchError(() => of({indice,hoja:fila.hoja,sku:fila.sku,busqueda:fila.nombre,cantidad:fila.cantidad,candidatos:[],error:true}))
      );
    }, 5), toArray()).subscribe(resultados => {
      resultados.sort((a,b) => a.indice - b.indice);
      this.sugerencias = resultados; this.agregarCoincidenciasExactas(); this.cargando = false;
      const fallos = resultados.filter(r => r.error).length;
      this.chat.agregar({usuario:false,texto:'Se revisaron ' + resultados.length + ' de ' + filas.length + ' líneas' + '. ' + (fallos ? fallos + ' búsquedas fallaron. ' : '') + 'Abre «Preparar cotización» y confirma cada posible coincidencia. Aclara las cantidades ambiguas.'});
    });
  }
  private agregarCoincidenciasExactas(): void {
    let agregados = 0;
    for (const sugerencia of [...this.sugerencias]) {
      const codigo = (sugerencia.sku || sugerencia.busqueda).trim().toLocaleLowerCase();
      const exactos = sugerencia.candidatos.filter(c => c.sku && c.sku.trim().toLocaleLowerCase() === codigo);
      if (exactos.length !== 1 || this.lineas.length >= 40) continue;
      this.elegirProducto(sugerencia, exactos[0]);
      agregados++;
    }
    if (agregados) {
      this.sincronizarSeleccion();
      this.chat.agregar({usuario:false,texto:`Se prepararon ${agregados} coincidencias exactas. Revisa cantidades y selecciona fracciones antes de usarlas.`});
    }
  }
  quitarLinea(indice: number): void {
    this.lineas.splice(indice, 1);
    this.sincronizarSeleccion();
    if (!this.lineas.length) this.lineas = [{tipo:'producto', id:'', fraccionId:'', cantidad:1}];
  }

  sincronizarSeleccion(): void {
    const validas = this.lineas.filter(l => l.tipo === 'producto' && !!l.id && Number.isFinite(l.cantidad) && l.cantidad > 0 && (l.fraccionable === false || (l.fraccionable === true && !!l.fraccionId)));
    this.chat.seleccion.set(validas.map(l => ({id:l.id,nombre:l.nombre || 'Producto',fraccionId:l.fraccionId,cantidad:l.cantidad})));
  }
  compartirSeleccion(): void {
    if (this.lineas.some(l => l.tipo === 'servicio')) {
      this.chat.agregar({usuario:false,texto:'La transferencia a POS o Cotizaciones admite productos. Retira los servicios para continuar.'}); return;
    }
    const productos = this.lineas.filter(l => l.tipo === 'producto');
    if (!productos.length || productos.some(l => !l.id || !Number.isFinite(l.cantidad) || l.cantidad <= 0 || l.fraccionable == null || (l.fraccionable && !l.fraccionId))) {
      this.chat.agregar({usuario:false,texto:'Selecciona productos del catálogo, cantidades y fracciones válidas antes de transferir.'}); return;
    }
    this.chat.seleccion.set(productos.map(l=>({id:l.id,nombre:l.nombre || 'Producto',fraccionId:l.fraccionId,cantidad:l.cantidad})));
    this.chat.agregar({usuario:false,texto:'Selección lista. En POS o Cotizaciones pulsa «Usar selección del asistente» y revisa los datos antes de continuar.'});
  }
  limpiarCotizacion(): void {
    this.chat.seleccion.set([]);
    this.lineas = [{tipo:'producto', id:'', fraccionId:'', cantidad:1}];
    this.clienteId = ''; this.sugerencias = []; this.propuesta = null; this.confirmarLimpieza = false;
  }

  prepararCotizacion(): void {
    if (this.cargando || this.propuesta) return;
    if (this.lineas.some(l => l.tipo === 'producto' && l.fraccionable === true && !l.fraccionId)) { this.chat.agregar({ usuario: false, texto: 'Selecciona una fracción disponible para cada producto fraccionable antes de calcular.' }); return; }
    if (!this.sedeId.trim() || this.lineas.some(l => !l.id.trim() || !(l.cantidad >= 0.0001) || (l.tipo === 'producto' && l.fraccionable == null))) { this.chat.agregar({ usuario: false, texto: 'Selecciona la sede, los productos o servicios y cantidades válidas.' }); return; }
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
      next: r => { if (r.lineas.length) this.buscarFilasExcel(r.lineas.map(l => ({hoja:'Texto',nombre:l.busqueda,sku:/^[a-z]+(?:-[a-z0-9]+)+$/i.test(l.busqueda.trim()) ? l.busqueda.trim() : undefined,cantidad:l.cantidad}))); else { this.cargando = false; this.chat.agregar({usuario:false,texto:'No se identificaron productos en el texto.'}); } },
      error: () => { this.cargando = false; this.chat.agregar({ usuario: false, texto: 'No se pudo interpretar la cotización. Comprueba la configuración, permisos e inténtalo de nuevo.' }); },
    });
  }

  elegirProducto(sugerencia: AsistenteComponent['sugerencias'][number], producto: AsistenteComponent['sugerencias'][number]['candidatos'][number]): void {
    if (this.lineas.length === 1 && !this.lineas[0].id) this.lineas = [];
    if (this.lineas.length >= 40) return;
    this.lineas.push({ tipo: 'producto', id: producto.id, nombre: producto.nombre, fraccionId: '', fraccionable: producto.fraccionable, cantidad: sugerencia.cantidad ?? 0 });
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
