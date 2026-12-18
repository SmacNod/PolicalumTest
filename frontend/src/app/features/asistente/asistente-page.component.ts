import { inject } from '@angular/core';
import { ConversacionService } from '../../shared/components/asistente/conversacion.service';
import { RecursosComponent } from './recursos.component';
import { Component } from '@angular/core';
import { AsistenteComponent } from '../../shared/components/asistente/asistente.component';

@Component({
  selector: 'app-asistente-page', standalone: true, imports: [AsistenteComponent, RecursosComponent],
  template: `
    <section class="workspace">
      @for (contexto of [conversacion.actual()]; track contexto) {
      <div class="workspace-layout">
        <div class="workspace-main">
          <div class="intro"><span class="kicker">ASISTENTE POLICALUM</span><h1>¿Qué necesitas resolver?</h1><p>Consulta tu operación, interpreta documentos y prepara cotizaciones con información de tu ERP.</p></div>
          <app-recursos></app-recursos>
          <app-asistente [pagina]="true"></app-asistente>
        </div>
      </div>
      }
    </section>`,
  styles: [`
    .workspace{max-width:1180px;margin:auto;padding-bottom:24px}.workspace-layout,.workspace-main{display:grid;gap:16px;min-width:0}.intro{min-width:0;padding:4px 2px}.kicker{font-size:11px;letter-spacing:.12em;font-weight:750;color:var(--color-primary)}h1{margin:5px 0;font-size:clamp(25px,2.4vw,34px);letter-spacing:-.035em;color:var(--color-text)}.intro p{margin:0;color:var(--color-text-muted);max-width:700px}@media(max-width:600px){.workspace{padding-inline:0}.workspace-main{gap:12px}.intro{padding-inline:4px}}
  `],
})
export class AsistentePageComponent { readonly conversacion = inject(ConversacionService); }
