import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmpresaStore } from '../core/empresa.store';
import { SedePublica } from '../core/models';
import { PortalApi, mensajeError } from '../core/portal.api';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-contacto-inmersivo',
  imports: [RouterLink],
  templateUrl: './contacto-inmersivo.component.html',
})
export class ContactoInmersivoComponent implements OnInit {
  readonly marca = inject(EmpresaStore);
  readonly sedes = signal<SedePublica[]>([]);
  readonly error = signal('');
  readonly abiertas = signal(new Set<number>([0]));
  private readonly api = inject(PortalApi);
  private readonly sanitizer = inject(DomSanitizer);

  ngOnInit(): void {
    this.api.sedes().subscribe({
      next: (sedes) => this.sedes.set(sedes),
      error: (error) => this.error.set(mensajeError(error)),
    });
  }

  alternarFaq(index: number): void {
    this.abiertas.update((actual) => {
      const next = new Set(actual);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  mapa(sede: SedePublica): string {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${sede.direccion || ''} ${sede.ciudad || 'Trujillo'}, Perú`)}`;
  }

  mapaEmbebido(sede: SedePublica): SafeResourceUrl {
    const consulta = encodeURIComponent(`${sede.direccion || ''} ${sede.ciudad || 'Trujillo'}, Perú`);
    return this.sanitizer.bypassSecurityTrustResourceUrl(`https://maps.google.com/maps?q=${consulta}&t=m&z=16&output=embed`);
  }

  horarioSede(indice: number): string {
    if (indice === 0) return 'Consulta el horario publicado del ERP antes de visitarnos.';
    return 'Atención coordinada con la sede y el equipo comercial.';
  }
}
