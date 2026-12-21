import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AvisoCompraService } from '../core/aviso-compra.service';
import { CarritoService } from '../core/carrito.service';
import { EmpresaStore } from '../core/empresa.store';
import { PortalApi } from '../core/portal.api';
import { AsistenteComponent } from './asistente.component';
import { ClienteCuentaService } from '../core/cliente-cuenta.service';

describe('Asistente flotante del sitio', () => {
  afterEach(() => {
    localStorage.removeItem('policalum-chat');
    TestBed.resetTestingModule();
  });

  function crearAsistente() {
    localStorage.removeItem('policalum-chat');
    TestBed.configureTestingModule({
      imports: [AsistenteComponent],
      providers: [
        { provide: PortalApi, useValue: {} },
        { provide: EmpresaStore, useValue: { empresa: signal({}) } },
        { provide: CarritoService, useValue: { snapshot: () => [] } },
        { provide: AvisoCompraService, useValue: { enlace: () => null, comprar: vi.fn() } },
        { provide: ClienteCuentaService, useValue: { sesion: signal(null) } },
      ],
    });
    const fixture = TestBed.createComponent(AsistenteComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('renders the robot launcher and compact close control', () => {
    const fixture = crearAsistente();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.launcher-mascota')?.getAttribute('src')).toBe('/mascota/pali-ayuda.webp');
    expect(root.querySelector('.launcher-dismiss')?.getAttribute('aria-label')).toBe('Ocultar el asistente');
    expect(root.querySelector('.flotantes')?.classList.contains('flotantes-horizontal')).toBe(true);

    fixture.destroy();
  });

  it('replaces the hidden launcher with a restore tab and brings it back on activation', () => {
    const fixture = crearAsistente();
    const root = fixture.nativeElement as HTMLElement;
    (root.querySelector('.launcher-dismiss') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(root.querySelector('.launcher')).toBeNull();
    const restore = root.querySelector('.launcher-restore') as HTMLButtonElement | null;
    expect(restore).not.toBeNull();
    expect(root.querySelector('.flotantes')?.classList.contains('lanzador-oculto')).toBe(true);

    restore?.click();
    fixture.detectChanges();
    expect(root.querySelector('.launcher')).not.toBeNull();

    fixture.destroy();
  });

  it('keeps WhatsApp aligned and allows hiding only that launcher', () => {
    const fixture = crearAsistente();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.whatsapp-wrap')).not.toBeNull();

    (root.querySelector('.whatsapp-dismiss') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(root.querySelector('.whatsapp-wrap')).toBeNull();
    expect(root.querySelector('.launcher-wrap')).not.toBeNull();
    expect(root.querySelector('.whatsapp-restore')).not.toBeNull();
    fixture.destroy();
  });

  it('shows three typing dots while the sales team is composing a reply', () => {
    const fixture = crearAsistente();
    fixture.componentInstance.equipoEscribiendo.set(true);
    fixture.componentInstance.abierto.set(true);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelectorAll('.typing-indicator i').length).toBe(3);

    fixture.destroy();
  });

  it('opens a visible Pali chat dialog with welcome and controls', () => {
    const fixture = crearAsistente();
    fixture.componentInstance.abierto.set(true);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const panel = root.querySelector('.chat-panel') as HTMLElement | null;
    expect(panel).not.toBeNull();
    expect(root.querySelector('.chat-mascota')?.getAttribute('src')).toBe('/mascota/pali-ayuda.webp');
    expect(root.querySelector('.chat-welcome img')?.getAttribute('src')).toBe('/mascota/pali-bienvenida.webp');
    expect(panel?.hasAttribute('hidden')).toBe(false);
    expect(root.querySelector('.chat-opciones')).not.toBeNull();
    fixture.destroy();
  });
});
