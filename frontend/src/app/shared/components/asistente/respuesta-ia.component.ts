import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

type Bloque = { tipo: 'texto'; texto: string } | { tipo: 'tabla'; cabecera: string[]; filas: string[][] };

@Component({
  selector: 'app-respuesta-ia', standalone: true, imports: [CommonModule],
  template: `<ng-container *ngFor="let bloque of bloques"><p *ngIf="bloque.tipo === 'texto'">{{ bloque.texto }}</p><div *ngIf="bloque.tipo === 'tabla'" class="table-wrap"><table><thead><tr><th *ngFor="let celda of bloque.cabecera">{{ celda }}</th></tr></thead><tbody><tr *ngFor="let fila of bloque.filas"><td *ngFor="let celda of fila">{{ celda }}</td></tr></tbody></table></div></ng-container>`,
  styles: [`p{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6;margin:8px 0}.table-wrap{max-width:100%;overflow-x:auto;margin:12px 0}table{border-collapse:collapse;font-size:0.8125rem;width:100%;min-width:320px}th,td{padding:9px 10px;text-align:left;border:1px solid var(--color-border,#dbe5e9);vertical-align:top;overflow-wrap:anywhere}th{background:var(--color-surface-hover,#edf4f6);font-weight:700}`],
})
export class RespuestaIaComponent {
  bloques: Bloque[] = [];
  @Input() set texto(valor: string) { this.bloques = this.parsear(valor || ''); }

  private parsear(valor: string): Bloque[] {
    const lineas = valor.replace(/\r\n/g, '\n').split('\n');
    const bloques: Bloque[] = []; let texto: string[] = [];
    const limpiar = (s: string) => s.replace(/\*\*/g, '').trim();
    const celdas = (s: string) => s.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(limpiar);
    const vaciar = () => { const s = texto.join('\n').trim(); if (s) bloques.push({ tipo: 'texto', texto: s.replace(/\*\*/g, '') }); texto = []; };
    for (let i = 0; i < lineas.length; i++) {
      if (lineas[i].includes('|') && i + 1 < lineas.length && /^\s*\|?\s*:?-{3,}/.test(lineas[i + 1])) {
        vaciar(); const cabecera = celdas(lineas[i]); i += 2; const filas: string[][] = [];
        while (i < lineas.length && lineas[i].includes('|') && lineas[i].trim()) { filas.push(celdas(lineas[i])); i++; }
        i--; bloques.push({ tipo: 'tabla', cabecera, filas });
      } else texto.push(lineas[i]);
    }
    vaciar(); return bloques;
  }
}
