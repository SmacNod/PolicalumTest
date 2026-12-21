import { Component, HostListener, OnDestroy, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvisoCompraService } from '../core/aviso-compra.service';
import { CarritoService } from '../core/carrito.service';
import { EmpresaStore } from '../core/empresa.store';
import { LineaChat, PortalApi, mensajeError } from '../core/portal.api';
import { ClienteCuentaService } from '../core/cliente-cuenta.service';
import { FieldFeedbackComponent } from '../shared/field-feedback.component';

const FICHA = 'policalum-chat';

interface FichaChat {
  clave?: string;
  nombre: string;
  correo: string;
  telefono: string;
  empresa: string;
}

interface NotaLocal {
  texto: string;
  lado: 'guia' | 'cliente';
}

type Paso = 'menu' | 'pedido' | 'cotizar' | 'comprar' | 'stock' | 'escribir' | 'confirmar';

@Component({
  selector: 'app-asistente',
  imports: [ReactiveFormsModule, RouterLink, FieldFeedbackComponent],
  template: `
    <div class="flotantes flotantes-horizontal" [class.lanzador-oculto]="lanzadorOculto" [class.desplazando]="desplazando()">
      @if (abierto()) {
        <button type="button" class="chat-backdrop" aria-label="Cerrar chat" (click)="cerrar()"></button>
        <section class="chat-panel" role="dialog" aria-modal="true" aria-label="Chat con ventas">
          <header>
            <img class="chat-mascota" src="/mascota/pali-ayuda.webp" alt="" />
            <div>
              <strong>Ventas POLICALUM</strong>
              <p role="status" aria-live="polite"><span class="status-dot"></span>
                <span>{{ equipoEscribiendo() ? 'El equipo está escribiendo' : 'Mensajes' }}</span>
                @if (equipoEscribiendo()) { <span class="typing-indicator" aria-hidden="true"><i></i><i></i><i></i></span> }
              </p>
            </div>
            <button type="button" (click)="cerrar()" aria-label="Cerrar chat">×</button>
          </header>
          <div class="chat-cuerpo">
            @if (lineas().length === 0) {
              <div class="chat-welcome">
                <img src="/mascota/pali-bienvenida.webp" alt="" />
                <span class="eyebrow">Asistente de ventas</span>
                <h2>Hola, soy Pali</h2>
                <p>Te ayudo a elegir materiales, revisar stock, cotizar y coordinar con ventas.</p>
              </div>
            }
            @for (nota of locales(); track $index) {
              <p class="burbuja" [class.yo]="nota.lado === 'cliente'" [class.ellos]="nota.lado === 'guia'">{{ nota.texto }}</p>
            }
            @for (linea of lineas(); track linea.id) {
              <p class="burbuja" [class.yo]="linea.autor === 'CLIENTE'" [class.ellos]="linea.autor === 'EQUIPO'">
                @if (linea.autor === 'EQUIPO') { <small>{{ linea.autorNombre || 'POLICALUM' }}</small> }
                {{ linea.texto }}
                @if (hora(linea.createdAt); as marca) { <time>{{ marca }}</time> }
              </p>
            }
            @if (equipoEscribiendo()) { <p class="escribiendo">El equipo está escribiendo…</p> }
            @if (error()) { <p class="alert">{{ error() }}</p> }
          </div>
          @if (paso() !== 'escribir' && paso() !== 'confirmar') {
            <div class="chat-opciones">
              @for (opcion of opciones(); track opcion.id) {
                <button type="button" (click)="elegir(opcion.id)">{{ opcion.texto }}</button>
              }
            </div>
          } @else if (paso() === 'confirmar' && anterior()) {
            <div class="chat-opciones">
              <p class="burbuja ellos">Ya hemos tenido una conversación anterior con {{ anterior()?.nombre }}. ¿Eras tú?</p>
              <button type="button" (click)="confirmar(true)">Sí, soy yo</button>
              <button type="button" (click)="confirmar(false)">No, soy otra persona</button>
            </div>
          } @else if (!identidad()) {
            <a class="btn btn-primary btn-sm" routerLink="/cuenta">Inicia sesión para hablar con ventas</a>
          } @else {
            <form class="chat-form" [formGroup]="texto" (ngSubmit)="enviar()">
              <textarea id="chat-mensaje" class="textarea" formControlName="mensaje" rows="2" placeholder="Escribe un mensaje" aria-label="Mensaje" aria-describedby="chat-mensaje-msg" (input)="presencia()" (keydown)="tecla($event)"></textarea>
              <app-field-feedback id="chat-mensaje-msg" [control]="texto.controls.mensaje" etiqueta="Mensaje" />
              <button type="submit" class="btn btn-primary btn-sm" [disabled]="enviando() || texto.invalid">{{ enviando() ? 'Enviando...' : 'Enviar' }}</button>
            </form>
          }
        </section>
      }
      @if (!abierto() && !lanzadorOculto) {
        <div class="launcher-wrap">
          <button type="button" class="flotante chat launcher" (click)="alternar()" [attr.aria-expanded]="abierto()" aria-label="Abrir asistente de ventas POLICALUM">
          <img class="launcher-mascota" src="/mascota/pali-ayuda.webp" alt="" />
            @if (noLeidos() > 0) { <span class="chat-badge">{{ noLeidos() > 9 ? '9+' : noLeidos() }}</span> }
          </button>
          <button type="button" class="launcher-dismiss" (click)="ocultarLanzador()" aria-label="Ocultar el asistente"><span aria-hidden="true">×</span></button>
        </div>
      } @else if (!abierto() && lanzadorOculto) {
        <button type="button" class="launcher-restore" (click)="mostrarLanzador()" aria-label="Mostrar el asistente" title="Mostrar el asistente"><span aria-hidden="true">‹</span></button>
      }
      @if (!abierto() && !whatsappOculto) {
        <div class="whatsapp-wrap">
          <a class="flotante wa" href="https://wa.me/51954668279" target="_blank" rel="noopener" aria-label="WhatsApp 954668279">
            <svg class="marca-wa" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 3.5A11 11 0 0 0 2.1 16.8L1 23l6.4-1.1A11 11 0 0 0 12 23a11 11 0 0 0 8.5-19.5zM12 21a9 9 0 0 1-4.6-1.3l-.3-.2-3.7.6.7-3.6-.2-.3A9 9 0 1 1 12 21zm5-6.8c-.3-.1-1.6-.8-1.8-.9s-.4-.1-.6.1-.7.9-.8 1-.3.2-.6.1a7.4 7.4 0 0 1-2.2-1.4 8 8 0 0 1-1.5-1.9c-.2-.3 0-.4.1-.6l.4-.4c.1-.2.1-.3 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.6 4.1c.6.2 1.1.4 1.5.5a3.6 3.6 0 0 0 1.7.1 2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .2-1.3c-.1-.2-.3-.2-.6-.3z"/></svg>
          </a>
          <button type="button" class="whatsapp-dismiss" (click)="ocultarWhatsapp()" aria-label="Ocultar WhatsApp">×</button>
        </div>
      } @else if (!abierto() && whatsappOculto) {
        <button type="button" class="whatsapp-restore" (click)="mostrarWhatsapp()" aria-label="Mostrar WhatsApp" title="Mostrar WhatsApp">W</button>
      }
    </div>
  `,
})
export class AsistenteComponent implements OnDestroy {
  private readonly api = inject(PortalApi);
  private readonly marca = inject(EmpresaStore);
  private readonly carrito = inject(CarritoService);
  private readonly compra = inject(AvisoCompraService);
  private readonly cuenta = inject(ClienteCuentaService);
  private reloj = 0;
  private ultimaPresencia = 0;
  readonly abierto = signal(false);
  readonly desplazando = signal(false);
  lanzadorOculto = false;
  whatsappOculto = false;
  private scrollTimer = 0;
  readonly enviando = signal(false);
  readonly error = signal('');
  readonly paso = signal<Paso>('menu');
  readonly locales = signal<NotaLocal[]>([{ lado: 'guia', texto: 'Hola. Elige cómo quieres continuar.' }]);
  readonly lineas = signal<LineaChat[]>([]);
  readonly noLeidos = signal(0);
  readonly equipoEscribiendo = signal(false);
  readonly clave = signal('');
  readonly anterior = signal<{ nombre: string; referencia: string } | null>(null);
  readonly identidad = signal<FichaChat | null>(null);
  readonly datos = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(120)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    telefono: ['', Validators.pattern(/^$|^[0-9+()\- ]{6,20}$/)],
    empresa: ['', Validators.maxLength(150)],
  });
  readonly texto = inject(FormBuilder).nonNullable.group({
    mensaje: ['', [Validators.required, Validators.maxLength(2000)]],
  });

  constructor() {
    const sesion = this.cuenta.sesion();
    if (sesion) localStorage.removeItem(FICHA);
    const ficha: FichaChat | null = sesion ? {
      nombre: sesion.nombre, correo: sesion.email, telefono: sesion.telefono ?? '', empresa: '',
    } : this.leer();
    if (ficha) {
      this.identidad.set(ficha);
      this.clave.set(ficha.clave ?? '');
      if (ficha.clave) this.paso.set('escribir');
    }
    this.refrescar();
    this.reloj = window.setInterval(() => this.refrescar(), 2500);
  }

  ngOnDestroy(): void {
    window.clearInterval(this.reloj);
    window.clearTimeout(this.scrollTimer);
  }

  whatsapp(): string | null {
    const total = this.carrito.snapshot().reduce((suma, linea) => suma + linea.precio * linea.cantidad, 0);
    return this.compra.enlace(total);
  }

  escribirWhatsapp(): void {
    const total = this.carrito.snapshot().reduce((suma, linea) => suma + linea.precio * linea.cantidad, 0);
    this.compra.comprar(total);
  }

  opciones(): { id: string; texto: string }[] {
    if (this.paso() === 'menu') {
      return [
        { id: 'pedido', texto: 'a) Cómo realizo un pedido' },
        { id: 'stock', texto: 'b) Los productos están actualizados' },
        { id: 'encargado', texto: 'c) Contactar al encargado' },
      ];
    }
    if (this.paso() === 'pedido') {
      return [
        { id: 'cotizar', texto: 'Primero una cotización' },
        { id: 'comprar', texto: 'Comprar productos' },
        { id: 'menu', texto: 'Volver al inicio' },
      ];
    }
    if (this.paso() === 'cotizar' || this.paso() === 'comprar' || this.paso() === 'stock') {
      return [
        { id: 'cotizar', texto: 'Cómo cotizo' },
        { id: 'comprar', texto: 'Cómo compro los productos' },
        { id: 'encargado', texto: 'Contactar al encargado' },
        { id: 'menu', texto: 'Volver al inicio' },
      ];
    }
    return [];
  }

  elegir(id: string): void {
    this.error.set('');
    if (id === 'menu') {
      this.paso.set('menu');
      this.locales.update((lista) => [...lista, { lado: 'guia', texto: 'Elige cómo quieres continuar.' }]);
      return;
    }
    if (id === 'pedido') {
      this.anotar('a) Cómo realizo un pedido', this.textoPedido());
      this.paso.set('pedido');
      return;
    }
    if (id === 'cotizar') {
      this.anotar('Primero una cotización', this.textoCotizar());
      this.paso.set('cotizar');
      return;
    }
    if (id === 'comprar') {
      this.anotar('Comprar productos', this.textoComprar());
      this.paso.set('comprar');
      return;
    }
    if (id === 'stock') {
      this.anotar('b) Los productos están actualizados', 'Sí. Los productos se trabajan con la información real del ERP. El precio, el stock y los datos que ves en el sitio salen de ese registro. Cuando el equipo actualiza un producto, el sitio muestra ese cambio.');
      this.paso.set('stock');
      return;
    }
    const numero = this.telefonoEmpresa();
    const aviso = numero
      ? `Puedes comunicarte por este medio. Déjanos tu mensaje y el equipo te responde aquí.\nSi en 24 horas no recibes respuesta, llama al ${numero}.`
      : 'Puedes comunicarte por este medio. Déjanos tu mensaje y el equipo te responde aquí.\nSi en 24 horas no recibes respuesta, vuelve a escribir por este chat.';
    this.anotar('c) Contactar al encargado', aviso);
    this.paso.set('escribir');
  }

  guardarDatos(): void {
    if (this.datos.invalid) {
      this.datos.markAllAsTouched();
      this.error.set('Indica tu nombre y un correo válido.');
      return;
    }
    const valor = this.datos.getRawValue();
    const ficha: FichaChat = {
      clave: this.clave() || undefined,
      nombre: valor.nombre.trim(),
      correo: valor.correo.trim(),
      telefono: valor.telefono.trim(),
      empresa: valor.empresa.trim(),
    };
    this.error.set('');
    this.api.coincidencias(ficha.correo, ficha.telefono, dispositivo(), this.cuenta.token()).subscribe({
      next: (coincidencia) => {
        if (!coincidencia.encontrada || !coincidencia.referencia) {
          this.guardar(ficha);
          this.identidad.set(ficha);
          return;
        }
        if (coincidencia.mismoDispositivo) {
          this.retomar(coincidencia.referencia, ficha);
          return;
        }
        this.anterior.set({ nombre: coincidencia.nombre || 'un cliente', referencia: coincidencia.referencia });
        this.paso.set('confirmar');
      },
      error: () => {
        this.guardar(ficha);
        this.identidad.set(ficha);
      },
    });
  }

  confirmar(soyYo: boolean): void {
    const valor = this.datos.getRawValue();
    const ficha: FichaChat = {
      nombre: valor.nombre.trim(),
      correo: valor.correo.trim(),
      telefono: valor.telefono.trim(),
      empresa: valor.empresa.trim(),
    };
    const referencia = this.anterior()?.referencia;
    this.anterior.set(null);
    if (!soyYo || !referencia) {
      this.clave.set('');
      this.guardar(ficha);
      this.identidad.set(ficha);
      this.paso.set('escribir');
      return;
    }
    this.retomar(referencia, ficha);
  }

  private retomar(referencia: string, ficha: FichaChat): void {
    this.api.continuarChat({ referencia, correo: ficha.correo, telefono: ficha.telefono, dispositivo: dispositivo() }, this.cuenta.token()).subscribe({
      next: (respuesta) => {
        ficha.clave = respuesta.clave;
        this.clave.set(respuesta.clave);
        this.guardar(ficha);
        this.identidad.set(ficha);
        this.paso.set('escribir');
        this.refrescar();
      },
      error: (error: unknown) => this.error.set('No se pudo retomar la conversación.'),
    });
  }

  enviar(): void {
    const quien = this.identidad();
    if (!quien || this.texto.invalid || this.enviando()) {
      this.texto.markAllAsTouched();
      return;
    }
    const mensaje = this.texto.controls.mensaje.value.trim();
    if (!mensaje) return;
    this.enviando.set(true);
    this.error.set('');
    this.api.enviarChat({
      clave: this.clave() || undefined,
      nombre: quien.nombre,
      correo: quien.correo,
      telefono: quien.telefono || undefined,
      empresa: quien.empresa || undefined,
      texto: mensaje,
      dispositivo: dispositivo(),
    }, this.cuenta.token()).subscribe({
      next: (hilo) => {
        this.enviando.set(false);
        this.clave.set(hilo.clave);
        this.lineas.set(hilo.lineas ?? []);
        this.guardar({ ...quien, clave: hilo.clave });
        this.texto.reset();
        this.bajar();
      },
      error: (error: unknown) => {
        this.enviando.set(false);
        this.error.set(mensajeError(error));
      },
    });
  }

  presencia(): void {
    const clave = this.clave();
    const activo = this.texto.controls.mensaje.value.trim().length > 0;
    const ahora = Date.now();
    if (!clave || ahora - this.ultimaPresencia < 2000) return;
    this.ultimaPresencia = ahora;
    this.api.presenciaChat(clave, activo, this.cuenta.token()).subscribe({ error: () => undefined });
  }

  tecla(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.enviar();
    }
  }

  alternar(): void {
    prepararCliente();
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') void Notification.requestPermission();
    this.abierto.update((valor) => !valor);
    if (this.abierto()) this.marcarLeido();
  }

  ocultarLanzador(): void {
    this.lanzadorOculto = true;
  }

  ocultarWhatsapp(): void {
    this.whatsappOculto = true;
  }

  mostrarWhatsapp(): void {
    this.whatsappOculto = false;
  }

  @HostListener('window:scroll')
  alDesplazar(): void {
    this.desplazando.set(true);
    window.clearTimeout(this.scrollTimer);
    this.scrollTimer = window.setTimeout(() => this.desplazando.set(false), 650);
  }

  mostrarLanzador(): void {
    this.lanzadorOculto = false;
  }

  cerrar(): void {
    this.abierto.set(false);
  }

  hora(valor?: string): string {
    if (!valor) return '';
    const fecha = new Date(valor);
    if (Number.isNaN(fecha.getTime())) return '';
    return fecha.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  }

  private yaCargo = false;

  private refrescar(): void {
    const clave = this.clave();
    if (!clave) return;
    this.api.leerChat(clave, this.cuenta.token()).subscribe({
      next: (hilo) => {
        const anteriores = this.lineas().filter((linea) => linea.autor === 'EQUIPO').length;
        const actuales = (hilo.lineas ?? []).filter((linea) => linea.autor === 'EQUIPO').length;
        this.lineas.set(hilo.lineas ?? []);
        if (this.yaCargo && actuales > anteriores) this.avisarCliente(hilo.lineas ?? []);
        this.yaCargo = true;
        this.equipoEscribiendo.set(hilo.equipoEscribiendo);
        if (this.abierto()) {
          this.noLeidos.set(0);
          if (hilo.noLeidos > 0) this.api.leerChatCliente(clave, this.cuenta.token()).subscribe({ error: () => undefined });
        } else {
          this.noLeidos.set(hilo.noLeidos ?? 0);
        }
        if (this.abierto()) this.bajar();
      },
      error: () => {
        localStorage.removeItem(FICHA);
        this.clave.set('');
        this.identidad.set(null);
        this.lineas.set([]);
        this.paso.set('menu');
      },
    });
  }

  private avisarCliente(lineas: LineaChat[]): void {
    sonarCliente();
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const ultima = [...lineas].reverse().find((linea) => linea.autor === 'EQUIPO');
    const aviso = new Notification('Mensaje de POLICALUM', {
      body: ultima?.texto || 'El equipo te respondió.',
      tag: 'policalum-cliente',
    });
    aviso.onclick = () => {
      window.focus();
      aviso.close();
      this.abierto.set(true);
      this.marcarLeido();
    };
  }

  private marcarLeido(): void {
    this.noLeidos.set(0);
    const clave = this.clave();
    if (clave) this.api.leerChatCliente(clave, this.cuenta.token()).subscribe({ error: () => undefined });
    this.bajar();
  }

  private anotar(pregunta: string, respuesta: string): void {
    this.locales.update((lista) => [...lista, { lado: 'cliente', texto: pregunta }, { lado: 'guia', texto: respuesta }]);
    this.bajar();
  }

  private textoPedido(): string {
    return 'Para comprar en POLICALUM puedes seguir estos pasos:\n1. Entra a Catálogo y elige el producto.\n2. Revisa medida, color y stock.\n3. Pulsa Agregar. El producto queda en tu carrito.\n\nSi todavía estás definiendo cantidades o el traslado, conviene cotizar primero. Si ya sabes lo que necesitas, puedes seguir con la compra.\n\n¿Qué quieres hacer primero?';
  }

  private textoCotizar(): string {
    return 'Para cotizar:\n1. Arma la lista en el catálogo y agrégala al carrito.\n2. Entra a Cotizar y deja tu nombre, documento, teléfono y el distrito de entrega.\n3. El sistema calcula material, movilidad y los otros cargos con los datos del ERP.\n4. Ventas revisa la solicitud y te confirma el monto. Si ajusta un cargo, la cotización indica qué cambió.\n5. Cuando aceptas, se coordina el pago y la entrega.\n\nAsí el pedido queda claro antes de pagar.';
  }

  private textoComprar(): string {
    return 'Para comprar los productos:\n1. Abre el producto en el catálogo y confirma medida, color y disponibilidad.\n2. Pulsa Agregar. Si ya está en el carrito, el botón lo indica.\n3. Entra a Carrito y revisa las cantidades.\n4. Si el dato está completo, sigue con la solicitud. Si falta medida, traslado o un cargo, pide la cotización.\n\nEl precio que ves es el que está publicado en el ERP.';
  }

  private telefonoEmpresa(): string {
    return (this.marca.empresa().telefono ?? '').trim();
  }

  private guardar(ficha: FichaChat): void {
    if (!this.cuenta.activa()) localStorage.setItem(FICHA, JSON.stringify(ficha));
    this.identidad.set(ficha);
  }

  private leer(): FichaChat | null {
    try {
      const crudo = localStorage.getItem(FICHA);
      if (!crudo) return null;
      const ficha = JSON.parse(crudo) as FichaChat;
      return ficha?.nombre && ficha?.correo ? ficha : null;
    } catch {
      return null;
    }
  }

  private bajar(): void {
    window.setTimeout(() => {
      const caja = document.querySelector('.chat-cuerpo');
      if (caja) caja.scrollTop = caja.scrollHeight;
    }, 0);
  }
}

let audioCliente: AudioContext | undefined;
let ultimoCliente = 0;

function prepararCliente(): void {
  const Fabrica = window.AudioContext;
  if (!Fabrica) return;
  audioCliente = audioCliente ?? new Fabrica();
  void audioCliente.resume();
}

function sonarCliente(): void {
  const ahora = Date.now();
  if (ahora - ultimoCliente < 2000) return;
  ultimoCliente = ahora;
  prepararCliente();
  notaCliente(494, 0, 0.18);
  notaCliente(370, 0.2, 0.24);
}

function notaCliente(hz: number, espera: number, duracion: number): void {
  const ctx = audioCliente;
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const ganancia = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.value = hz;
  ganancia.gain.setValueAtTime(0.0001, ctx.currentTime + espera);
  ganancia.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + espera + 0.02);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + espera + duracion);
  osc.connect(ganancia);
  ganancia.connect(ctx.destination);
  osc.start(ctx.currentTime + espera);
  osc.stop(ctx.currentTime + espera + duracion + 0.02);
}

function dispositivo(): string {
  const clave = 'policalum-dispositivo';
  const actual = localStorage.getItem(clave);
  if (actual) return actual;
  const nuevo = crypto.randomUUID();
  localStorage.setItem(clave, nuevo);
  return nuevo;
}
