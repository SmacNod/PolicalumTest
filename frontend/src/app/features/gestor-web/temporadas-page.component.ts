import { HttpClient } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { TokenService } from '../../services/token.service';
import { TemporadaErpService } from '../../shared/services/temporada-erp.service';
import { problemText } from '../../shared/utils/feedback';

type Perfil = 'ERP' | 'ESCRITORIO' | 'TABLET' | 'MOVIL' | 'PWA' | 'AMPLIA' | 'TV';
interface Puerta { dia: number; mensaje: string; ruta: string; codigo: string; vence: string; }
interface Evento {
  id: string; nombre: string; mensaje: string; regla: string; desde: string; hasta: string;
  prioridad: number; estado: string; efecto: string; cuenta: string; secundario: boolean; imagen: string;
  colores: { primario: string; secundario: string; acento: string; fondo: string };
  perfiles: Record<Perfil, number>; puertas: Puerta[];
}
interface Tramo { evento: Evento; inicio: string; fin: string; }
interface Entrada { version: number; tipo: string; autor: string; fecha: number; }
interface Control { modo: string; evento: string; vence: number | null; }
interface Calendario {
  eventos: Evento[]; borrador: number; publicacion: number; tramos: Tramo[]; historial: Entrada[];
  activa: string | null; activaErp: string | null; control: Control | null; servidor: number;
}

@Component({
  selector: 'app-temporadas-page',
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [DatePipe, FormsModule, RouterLink, PageHeaderComponent],
  templateUrl: './temporadas-page.component.html',
  styleUrl: './temporadas-page.component.css',
})
export class TemporadasPageComponent {
  private readonly http = inject(HttpClient);
  private readonly destroy = inject(DestroyRef);
  private readonly token = inject(TokenService);
  private readonly temporadas = inject(TemporadaErpService);
  private readonly url = `${environment.apiUrl}/api/v1/cms/temporadas`;
  readonly enlaceVistaPrevia = !environment.production || environment.sitioWebUrl.startsWith('https://')
    ? environment.sitioWebUrl.replace(/\/$/, '') + '/?vista-temporada=navidad' : null;
  readonly perfiles: { id: Perfil; nombre: string }[] = [
    { id: 'ERP', nombre: 'ERP' }, { id: 'ESCRITORIO', nombre: 'Escritorio' },
    { id: 'TABLET', nombre: 'Tablet' }, { id: 'MOVIL', nombre: 'Móvil' }, { id: 'PWA', nombre: 'PWA' },
    { id: 'AMPLIA', nombre: 'Pantalla amplia' }, { id: 'TV', nombre: 'TV' },
  ];
  readonly colores = [
    { id: 'primario', nombre: 'Luz primaria' }, { id: 'secundario', nombre: 'Color secundario' },
    { id: 'acento', nombre: 'Acento y borde' }, { id: 'fondo', nombre: 'Fondo de ambientación' },
  ] as const;
  readonly reglas = [
    ['MANUAL', 'Campaña de una sola vez'], ['FIJA', 'Anual con fechas fijas'], ['DIA_SEMANA', 'Día de semana de un mes'],
    ['PASCUA', 'Jueves a domingo de Semana Santa'],
    ['MADRE', 'Viernes al segundo domingo de mayo'], ['PADRE', 'Viernes al tercer domingo de junio'],
    ['ARQUITECTURA', 'Viernes al primer lunes de octubre'], ['CYBER', 'Miércoles antes de Black Friday a Cyber Monday'],
  ];
  readonly estados = [['BORRADOR', 'Borrador'], ['PUBLICADO', 'Publicado'], ['PROGRAMADO', 'Programado'],
    ['DESACTIVADO', 'Desactivado'], ['ARCHIVADO', 'Archivado']];
  readonly efectos = [['LUZ', 'Luz cálida'], ['CORAZONES', 'Corazones'], ['LINEAS', 'Líneas editoriales'],
    ['ONDAS', 'Ondas'], ['HOJAS', 'Hojas'], ['FLORES', 'Flores'], ['CINTA', 'Cinta'],
    ['PLANO', 'Plano arquitectónico'], ['SOMBRAS', 'Sombras'], ['CRIOLLA', 'Líneas criollas'], ['BARRIDO', 'Barrido de luz'], ['NIEVE', 'Nieve']];
  readonly cuentas = [['NINGUNA', 'Sin cuenta regresiva'], ['FIN', 'Fin de la campaña'],
    ['NAVIDAD', 'Navidad y Adviento'], ['ANIO_NUEVO', 'Año Nuevo']];
  readonly meses = Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat('es-PE', {
    month: 'long', timeZone: 'UTC',
  }).format(new Date(Date.UTC(2027, i, 1))));
  readonly semana = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  readonly semanaRegla = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
  anio = Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'America/Lima' }).format());
  mes = -1;
  datos?: Calendario;
  seleccionado = 0;
  dispositivo: Perfil = 'ESCRITORIO';
  oscuro = false;
  sucio = false;
  private solicitudes = 0;
  aviso = '';
  error = '';
  modo = 'AUTOMATICO';
  forzada = '';
  expira = '';
  revisionParaPublicar = 0;
  puertaElegida?: Puerta;

  constructor() { this.cargar(); }

  get editar(): boolean { return this.token.isAdmin(); }
  get ocupado(): boolean { return this.solicitudes > 0; }
  get evento(): Evento | undefined { return this.datos?.eventos[this.seleccionado]; }
  get tramos(): Tramo[] {
    const lista = this.datos?.tramos ?? [];
    if (this.mes < 0) return lista;
    const mes = String(this.mes + 1).padStart(2, '0');
    const inicio = `${this.anio}-${mes}-01`;
    const fin = `${this.anio}-${mes}-31`;
    return lista.filter(t => t.inicio <= fin && t.fin >= inicio);
  }
  get diasMes(): (number | null)[] {
    if (this.mes < 0) return [];
    const inicio = new Date(Date.UTC(this.anio, this.mes, 1));
    const ultimo = new Date(Date.UTC(this.anio, this.mes + 1, 0)).getUTCDate();
    const blancos = Array.from({ length: (inicio.getUTCDay() + 6) % 7 }, () => null);
    return [...blancos, ...Array.from({ length: ultimo }, (_, i) => i + 1)];
  }
  get proximos(): Tramo[] {
    if (!this.datos) return [];
    const hoy = new Intl.DateTimeFormat('sv', { timeZone: 'America/Lima', dateStyle: 'short' }).format(this.datos.servidor);
    return this.datos.tramos.filter(t => t.inicio > hoy && ['PUBLICADO', 'PROGRAMADO'].includes(t.evento.estado)).slice(0, 3);
  }
  delDia(dia: number): Tramo[] {
    const fecha = `${this.anio}-${String(this.mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
    return this.tramos.filter(t => t.inicio <= fecha && t.fin >= fecha);
  }

  cargar(): void {
    if (!Number.isInteger(this.anio) || this.anio < 1900 || this.anio > 2200) return;
    this.solicitar(this.http.get<Calendario>(this.url, { params: { anio: this.anio } }), datos => {
      const id = this.evento?.id;
      this.datos = datos;
      this.seleccionado = Math.max(0, datos.eventos.findIndex(item => item.id === id));
      this.puertaElegida = undefined;
      this.sucio = false;
    });
  }

  elegir(id: string): void {
    const indice = this.datos?.eventos.findIndex(item => item.id === id) ?? -1;
    if (indice >= 0) { this.seleccionado = indice; this.puertaElegida = undefined; }
  }

  cambiarRegla(evento: Evento, regla: string): void {
    evento.regla = regla;
    if (regla === 'DIA_SEMANA' && !/^\d\d-[1-5]-[A-Z]+$/.test(evento.desde)) {
      evento.desde = '10-1-MONDAY';
      evento.hasta = '0';
    }
  }

  cambiarOcurrencia(evento: Evento, indice: number, valor: string): void {
    const partes = evento.desde.split('-');
    partes[indice] = valor;
    evento.desde = partes.join('-');
    this.sucio = true;
  }

  nuevo(): void {
    if (!this.datos || !this.editar || this.datos.eventos.length >= 64) return;
    const id = 'campana-' + crypto.randomUUID().slice(0, 8);
    this.datos.eventos.push({
      id, nombre: '', mensaje: '', regla: 'MANUAL', desde: '', hasta: '', prioridad: 90, estado: 'BORRADOR',
      efecto: 'LUZ', cuenta: 'NINGUNA', secundario: false, imagen: '', puertas: [],
      colores: { primario: '#1fa2d6', secundario: '#8d553a', acento: '#d8a07c', fondo: '#102538' },
      perfiles: { ERP: 15, ESCRITORIO: 70, TABLET: 40, MOVIL: 30, PWA: 25, AMPLIA: 80, TV: 30 },
    });
    this.seleccionado = this.datos.eventos.length - 1;
    this.puertaElegida = undefined;
    this.sucio = true;
  }

  solapa(tramo: Tramo): boolean {
    const vigente = (evento: Evento) => ['PUBLICADO', 'PROGRAMADO'].includes(evento.estado);
    return vigente(tramo.evento) && !!this.datos?.tramos.some(item => item.evento.id !== tramo.evento.id
      && vigente(item.evento) && item.inicio <= tramo.fin && item.fin >= tramo.inicio);
  }

  guardar(): void {
    if (!this.editar || !this.datos) return;
    this.solicitar(this.http.post<Entrada>(this.url + '/borradores', this.datos.eventos), item => {
      this.aviso = `Borrador ${item.version} guardado.`;
      this.cargar();
    });
  }

  publicar(): void {
    const revision = this.revisionParaPublicar;
    if (!this.editar || !revision || this.sucio) return;
    this.solicitar(this.http.post<Entrada>(this.url + '/publicaciones/' + revision, {}), item => {
      this.aviso = `Versión ${item.version} publicada.`;
      this.revisionParaPublicar = 0;
      this.temporadas.actualizar();
      this.cargar();
    });
  }

  guardarControl(): void {
    if (!this.editar) return;
    const vence = this.modo === 'AUTOMATICO' ? null : Date.parse(this.expira + ':00-05:00');
    if (this.modo !== 'AUTOMATICO' && !Number.isFinite(vence)) {
      this.error = 'Indica la fecha y hora de vencimiento en Perú.';
      return;
    }
    this.solicitar(this.http.put<Entrada>(this.url + '/control', { modo: this.modo, evento: this.forzada, vence }), () => {
      this.aviso = 'Control temporal actualizado.';
      this.temporadas.actualizar();
      this.cargar();
    });
  }

  subir(evento: Evento, input: HTMLInputElement): void {
    const archivo = input.files?.[0];
    if (!archivo || !this.editar) return;
    const datos = new FormData();
    datos.append('archivo', archivo);
    this.solicitar(this.http.post<{ ruta: string }>(`${environment.apiUrl}/api/v1/cms/medios`, datos), medio => {
      evento.imagen = medio.ruta;
      this.sucio = true;
    });
  }

  imagen(ruta: string): string { return ruta.startsWith('/') ? environment.apiUrl + ruta : ruta; }
  estado(valor: string): string { return this.estados.find(item => item[0] === valor)?.[1] ?? valor; }
  nombreVigente(id: string | null): string {
    return id ? this.datos?.eventos.find(item => item.id === id)?.nombre || id : 'Policalum estándar';
  }

  puerta(evento: Evento, dia: number): void {
    let puerta = evento.puertas.find(item => item.dia === dia);
    if (!puerta && this.editar) {
      puerta = { dia, mensaje: '', ruta: '', codigo: '', vence: '' };
      evento.puertas.push(puerta);
      this.sucio = true;
    }
    this.puertaElegida = puerta;
  }
  readonly dias = Array.from({ length: 24 }, (_, index) => index + 1);

  private solicitar<T>(peticion: Observable<T>, exito: (resultado: T) => void): void {
    this.solicitudes++;
    this.error = '';
    peticion.pipe(takeUntilDestroyed(this.destroy), finalize(() => this.solicitudes--)).subscribe({
      next: exito,
      error: error => this.error = problemText(error),
    });
  }
}
