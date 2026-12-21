import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TokenService } from '../../../services/token.service';
import { ConversacionService } from './conversacion.service';
import { AsistenteComponent } from './asistente.component';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

describe('Conversación temporal', () => {
  const session = signal<{id:string}|null>(null);
  const sessionGeneration = signal(0);
  beforeEach(() => {
    session.set({id:'uno'});
    sessionGeneration.set(0);
    TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting(),
      {provide:TokenService,useValue:{session,sessionGeneration,getUser:()=>session(),isAdmin:()=>false}}]});
  });
  it('muestra el lanzador flotante con el robot y sus controles accesibles', () => {
    const fixture = TestBed.createComponent(AsistenteComponent);
    fixture.detectChanges();
    const launcher = fixture.nativeElement.querySelector('.launcher') as HTMLButtonElement;

    expect(launcher.querySelector('.launcher-mascota')).not.toBeNull();
    expect(launcher.getAttribute('aria-label')).toBe('Abrir Asistente IA');
    expect(fixture.nativeElement.querySelector('.launcher-dismiss')?.getAttribute('aria-label')).toBe('Ocultar el botón flotante de IA');
    fixture.destroy();
  });

  it('abre como chat flotante y permite ampliarlo sin reservar espacio lateral', () => {
    const fixture = TestBed.createComponent(AsistenteComponent);
    const root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();

    (root.querySelector('.launcher') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(root.querySelector('.panel.panel-popup')).not.toBeNull();
    expect(root.querySelector('.ancho')).toBeNull();
    const expandir = root.querySelector('.panel-expand') as HTMLButtonElement | null;
    expect(expandir).not.toBeNull();

    expandir?.click();
    fixture.detectChanges();
    expect(root.querySelector('.panel.panel-expanded')).not.toBeNull();
    expect(root.querySelector('.panel-expand')?.getAttribute('aria-pressed')).toBe('true');

    fixture.destroy();
  });

  it('anuncia la espera con tres puntos animados', () => {
    const fixture = TestBed.createComponent(AsistenteComponent);
    fixture.componentInstance.cambiarAbierto(true);
    fixture.componentInstance.cargando = true;
    fixture.detectChanges();
    const indicador = fixture.nativeElement.querySelector('.thinking') as HTMLElement | null;

    expect(indicador?.getAttribute('role')).toBe('status');
    expect(indicador?.querySelectorAll('.typing-indicator i').length).toBe(3);

    fixture.destroy();
  });

  it('pliega el acceso junto al borde y lo restaura al arrastrar hacia afuera', () => {
    const fixture = TestBed.createComponent(AsistenteComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const ocultar = root.querySelector('.launcher-dismiss') as HTMLButtonElement | null;
    expect(ocultar).not.toBeNull();
    ocultar!.click();
    fixture.detectChanges();
    expect(root.querySelector('.launcher')).toBeNull();
    expect(root.querySelector('.launcher-dock')?.classList.contains('launcher-collapsed')).toBe(true);

    const asa = root.querySelector('.launcher-restore') as HTMLButtonElement;
    expect(getComputedStyle(asa).width).toBe('36px');
    expect(getComputedStyle(asa).height).toBe('36px');
    expect(getComputedStyle(asa).opacity).toBe('0.42');
    expect(getComputedStyle(root.querySelector('.launcher-dock')!).right).toBe('0px');
    const pointer = (type: string, clientX: number) => {
      const event = new Event(type, { bubbles: true });
      Object.defineProperty(event, 'clientX', { value: clientX });
      Object.defineProperty(event, 'pointerId', { value: 1 });
      return event;
    };
    asa.dispatchEvent(pointer('pointerdown', 380));
    asa.dispatchEvent(pointer('pointermove', 340));
    fixture.detectChanges();
    expect(root.querySelector('.launcher')).toBeNull();
    asa.dispatchEvent(pointer('pointermove', 315));
    fixture.detectChanges();
    expect(root.querySelector('.launcher')).not.toBeNull();
    fixture.destroy();
  });

  it('permite revelar el acceso plegado también mediante activación de botón', () => {
    const fixture = TestBed.createComponent(AsistenteComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const ocultar = root.querySelector('.launcher-dismiss') as HTMLButtonElement | null;
    expect(ocultar).not.toBeNull();
    ocultar?.click();
    fixture.detectChanges();
    const asa = root.querySelector('.launcher-restore') as HTMLButtonElement | null;
    expect(asa).not.toBeNull();
    asa?.click();
    fixture.detectChanges();
    expect(root.querySelector('.launcher')).not.toBeNull();
    fixture.destroy();
  });
  it('comparte la carga y recibe la respuesta al cambiar de ruta', () => {
    const lateral=TestBed.createComponent(AsistenteComponent);
    lateral.componentInstance.texto='consulta';
    lateral.componentInstance.enviar();
    const req=TestBed.inject(HttpTestingController).expectOne(r=>r.url.endsWith('/asistente'));
    lateral.destroy();
    const centro=TestBed.createComponent(AsistenteComponent);
    centro.componentRef.setInput('pagina',true);
    centro.detectChanges();
    expect(centro.componentInstance.cargando).toBe(true);
    req.flush({respuesta:'resultado privado'});
    centro.detectChanges();
    expect(centro.nativeElement.textContent).toContain('resultado privado');
    expect(centro.nativeElement.textContent).not.toContain('UUID');
  });
  it('aísla una respuesta tardía y acota los mensajes de cada sesión', () => {
    const svc=TestBed.inject(ConversacionService);
    const previo=svc.actual().chat;
    for(let i=0;i<50;i++) previo.agregar({usuario:true,texto:String(i)});
    expect(previo.mensajes().length).toBe(40);
    session.set(null);
    expect(svc.actual().chat.mensajes()).toEqual([]);
    session.set({id:'dos'});
    previo.agregar({usuario:false,texto:'tarde'});
    expect(svc.actual().chat.mensajes()).toEqual([]);
  });
  it('descarta la conversación si el mismo usuario vuelve a iniciar sesión antes de leer el estado', () => {
    const svc = TestBed.inject(ConversacionService);
    svc.actual().chat.agregar({usuario: false, texto: 'dato privado'});
    session.set(null);
    sessionGeneration.update(value => value + 1);
    session.set({id:'uno'});
    expect(svc.actual().chat.mensajes()).toEqual([]);
  });
  it('envía el extracto solo al preguntar por el documento y lo borra al cerrar sesión', () => {
    const svc=TestBed.inject(ConversacionService);
    svc.actual().chat.documento={nombre:'prueba.xlsx',contenido:'SKU FICTICIO'};
    const componente=TestBed.createComponent(AsistenteComponent).componentInstance;
    componente.texto='Hola'; componente.enviar();
    const http=TestBed.inject(HttpTestingController);
    const normal=http.expectOne(r=>r.url.endsWith('/asistente'));
    expect(normal.request.body.mensaje).toBe('Hola'); normal.flush({respuesta:'Hola'});
    componente.texto='¿Qué dice el documento?'; componente.enviar();
    const contextual=http.expectOne(r=>r.url.endsWith('/asistente'));
    expect(contextual.request.body.mensaje).toContain('SKU FICTICIO'); contextual.flush({respuesta:'Revisado'});
    session.set(null); expect(svc.actual().chat.documento).toBeNull();
  });
  it('impide calcular un producto fraccionable sin selección', () => {
    const componente=TestBed.createComponent(AsistenteComponent).componentInstance;
    componente.sedeId='sede';
    componente.lineas=[{tipo:'producto',id:'producto',fraccionId:'',fraccionable:true,cantidad:1}];
    componente.prepararCotizacion();
    TestBed.inject(HttpTestingController).expectNone(r=>r.url.endsWith('/propuestas'));
    expect(componente.mensajes.at(-1)?.texto).toContain('fracción disponible');
  });

  it('mantiene las filas del documento que superan los primeros 650 caracteres', () => {
    const svc=TestBed.inject(ConversacionService);
    svc.actual().chat.documento={nombre:'prueba.xlsx',contenido:'x'.repeat(900)+' PRODUCTO FINAL'};
    const componente=TestBed.createComponent(AsistenteComponent).componentInstance;
    componente.texto='¿Qué contiene el documento?'; componente.enviar();
    const req=TestBed.inject(HttpTestingController).expectOne(r=>r.url.endsWith('/asistente'));
    expect(req.request.body.mensaje).toContain('PRODUCTO FINAL'); req.flush({respuesta:'OK'});
  });
  it('permite quitar un archivo seleccionado', () => {
    const componente=TestBed.createComponent(AsistenteComponent).componentInstance;
    componente.imagen=new File(['prueba'],'prueba.pdf',{type:'application/pdf'});
    componente.quitarAdjunto();
    expect(componente.imagen).toBeNull();
  });

  it('desplaza el chat al mensaje más reciente del usuario y del asistente', async () => {
    const fixture = TestBed.createComponent(AsistenteComponent);
    fixture.componentRef.setInput('pagina', true);
    fixture.detectChanges();
    const viewport = fixture.nativeElement.querySelector('.messages') as HTMLElement;
    let scrollPosition = 0;
    let scrollHeight = 480;
    Object.defineProperty(viewport, 'scrollHeight', { configurable: true, get: () => scrollHeight });
    Object.defineProperty(viewport, 'scrollTop', {
      configurable: true,
      get: () => scrollPosition,
      set: (value: number) => { scrollPosition = value; },
    });

    fixture.componentInstance.chat.agregar({ usuario: true, texto: 'Consulta reciente' });
    fixture.detectChanges();
    await fixture.whenStable();
    expect(viewport.scrollTop).toBe(480);

    scrollPosition = 0;
    scrollHeight = 760;
    fixture.componentInstance.chat.agregar({ usuario: false, texto: 'Respuesta reciente' });
    fixture.detectChanges();
    await fixture.whenStable();
    expect(viewport.scrollTop).toBe(760);
    fixture.destroy();
  });

  it('presenta los turnos separados y expone el historial como registro accesible', () => {
    const fixture = TestBed.createComponent(AsistenteComponent);
    fixture.componentRef.setInput('pagina', true);
    fixture.detectChanges();

    fixture.componentInstance.chat.agregar({ usuario: true, texto: 'Consulta de prueba' });
    fixture.componentInstance.chat.agregar({ usuario: false, texto: 'Respuesta de prueba' });
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.messages[role="log"]')).not.toBeNull();
    expect(root.querySelector('.message-row.user-row')).not.toBeNull();
    expect(root.querySelector('.message-row.assistant-row')).not.toBeNull();
    fixture.destroy();
  });

  it('muestra Pali en el encabezado y en las respuestas del asistente', () => {
    const fixture = TestBed.createComponent(AsistenteComponent);
    fixture.componentRef.setInput('pagina', true);
    fixture.componentInstance.chat.agregar({ usuario: false, texto: 'Respuesta' });
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.assistant-mascot img')?.getAttribute('src')).toBe('/mascota-policalum.svg');
    expect(root.querySelector('.assistant-row .avatar img')?.getAttribute('src')).toBe('/mascota-policalum.svg');
    fixture.destroy();
  });

  it('keeps the composer and dialog visible when rendered as a page', () => {
    const fixture = TestBed.createComponent(AsistenteComponent);
    fixture.componentRef.setInput('pagina', true);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.panel')?.hasAttribute('hidden')).toBe(false);
    expect(root.querySelector('.messages')).not.toBeNull();
    expect(root.querySelector('.composer')).not.toBeNull();
    expect(root.querySelector('#asistente-mensaje')).not.toBeNull();
    fixture.destroy();
  });

});
