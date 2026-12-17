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
          <div class="intro"><span class="kicker">INTELIGENCIA PARA TU NEGOCIO</span><h1>Tu espacio de IA</h1><p>Consulta tu operación, interpreta documentos y prepara cotizaciones con información de tu ERP.</p></div>
          <app-recursos></app-recursos>
          <app-asistente [pagina]="true"></app-asistente>
        </div>
        <aside><div class="aside-title"><span>✦</span><div><strong>Tu centro de trabajo</strong><small>Conversación temporal de esta sesión</small></div></div><h2>¿Qué puedes hacer?</h2><article><b>01</b><div><strong>Consultar inventario</strong><p>Busca productos y revisa existencias por almacén.</p></div></article><article><b>02</b><div><strong>Dar seguimiento</strong><p>Consulta cotizaciones y resume la información disponible.</p></div></article><article><b>03</b><div><strong>Interpretar documentos</strong><p>Adjunta un PDF o imagen y revisa los datos extraídos.</p></div></article><article><b>04</b><div><strong>Preparar cotizaciones</strong><p>Revisa las líneas y el total antes de confirmar.</p></div></article><div class="note">El asistente utiliza los permisos de tu usuario. Revisa sus respuestas antes de tomar decisiones.</div></aside>
      </div>
      }
    </section>`,
  styles: [`
    .workspace{max-width:1520px;margin:auto;padding-bottom:24px}.workspace-layout{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:18px;align-items:start}.workspace-main{display:grid;gap:22px;min-width:0}.intro{min-width:0}.kicker{font-size:11px;letter-spacing:.16em;font-weight:800;color:var(--color-primary)}h1{margin:8px 0;font-size:clamp(28px,3vw,42px);letter-spacing:-.035em;color:var(--color-text)}.intro p{margin:0;color:var(--color-text-muted);max-width:700px}.workspace-layout aside{background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:22px;color:var(--color-text)}.aside-title{display:flex;gap:12px;align-items:center;padding-bottom:20px;border-bottom:1px solid var(--color-border)}.aside-title>span{display:grid;place-items:center;width:42px;height:42px;border-radius:13px;background:color-mix(in srgb,var(--color-primary) 18%,transparent);color:var(--color-primary);font-size:24px}.aside-title strong,.aside-title small{display:block}.aside-title small{color:var(--color-text-muted);margin-top:4px}h2{font-size:13px;text-transform:uppercase;letter-spacing:.1em;margin:25px 0 12px;color:var(--color-text-muted)}article{display:flex;gap:14px;padding:13px 0;border-bottom:1px solid var(--color-border)}article b{color:var(--color-primary);font-size:12px}article strong{font-size:14px}article p{font-size:12px;line-height:1.5;color:var(--color-text-muted);margin:5px 0}.note{margin-top:20px;padding:14px;border-radius:12px;background:color-mix(in srgb,var(--color-primary) 10%,var(--color-surface));color:var(--color-text-muted);font-size:12px;line-height:1.5}@media(max-width:1000px){.workspace-layout{grid-template-columns:1fr}.workspace-layout aside{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.aside-title,h2,.note{grid-column:1/-1}}@media(max-width:600px){.workspace-layout aside{grid-template-columns:1fr}}
  `],
})
export class AsistentePageComponent { readonly conversacion = inject(ConversacionService); }
