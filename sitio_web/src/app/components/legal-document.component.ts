import { Component, HostListener, Input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-legal-document',
  imports: [RouterLink],
  templateUrl: './legal-document.component.html',
  styleUrl: './legal-document.component.css',
})
export class LegalDocumentComponent {
  @Input({ required: true }) tipo: 'privacidad' | 'terminos' = 'privacidad';
  @Input({ required: true }) titulo = '';
  @Input() introduccion = '';
  @Input() texto = '';
  @Input() fallback: string[] = [];
  readonly progreso = signal(0);
  readonly compacto = signal(false);

  get bloques(): Array<{ titulo: string; contenido: string }> {
    const fuente = this.texto.trim();
    const partes = fuente
      ? fuente.split(/\n\s*\n/).map((item) => item.trim()).filter(Boolean)
      : this.fallback;
    return partes.map((item, index) => {
      const lineas = item.split(/\n+/).map((linea) => linea.trim()).filter(Boolean);
      const encabezado = lineas.length > 1 && /^#{1,3}\s+/.test(lineas[0]);
      return {
        titulo: encabezado ? lineas[0].replace(/^#{1,3}\s+/, '') : this.tituloSeccion(index),
        contenido: encabezado ? lineas.slice(1).join('\n') : lineas.join(' '),
      };
    });
  }

  private tituloSeccion(index: number): string {
    const privacy = ['Datos que usamos', 'Cómo los usamos', 'Protección y acceso', 'Conservación', 'Tus decisiones'];
    const terms = ['Información del catálogo', 'Cotizaciones', 'Stock y reservas', 'Entrega y medidas', 'Uso del sitio'];
    return (this.tipo === 'privacidad' ? privacy : terms)[index] ?? 'Información adicional';
  }

  ir(id: string): void {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  @HostListener('window:scroll')
  actualizarProgreso(): void {
    const inicio = document.documentElement.scrollTop;
    const total = document.documentElement.scrollHeight - window.innerHeight;
    this.progreso.set(total > 0 ? Math.min(100, Math.max(0, (inicio / total) * 100)) : 100);
  }
}
