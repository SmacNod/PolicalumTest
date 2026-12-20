import { inject } from '@angular/core';
import { ConversacionService } from '../../shared/components/asistente/conversacion.service';
import { RecursosComponent } from './recursos.component';
import { Component } from '@angular/core';
import { AsistenteComponent } from '../../shared/components/asistente/asistente.component';
import { IconComponent } from '../../shared/components/icon/icon.component';

@Component({
  selector: 'app-asistente-page', standalone: true, imports: [AsistenteComponent, RecursosComponent, IconComponent],
  template: `
    <section class="workspace">
      @for (contexto of [conversacion.actual()]; track contexto) {
      <div class="workspace-layout">
        <aside class="gemini-sidebar" aria-label="Herramientas del asistente">
          <div class="gemini-brand">
            <span class="gemini-mark">P</span>
            <div><strong>POLICALUM</strong><small>Asistente IA</small></div>
          </div>
          <button type="button" class="new-chat" (click)="nuevaConversacion()">Nuevo chat <app-icon name="plus" aria-hidden="true"></app-icon></button>
          <div class="sidebar-section">
            <p>Herramientas</p>
            <app-recursos></app-recursos>
          </div>
          <div class="sidebar-section recent">
            <p>Conversación actual</p>
            <button type="button" class="recent-chat active">
              <app-icon name="star" aria-hidden="true"></app-icon>
              <span>{{ tituloActual }}</span>
            </button>
          </div>
          <footer>
            <span class="engine-dot" aria-hidden="true"></span>
            <span>Agente conectado al ERP</span>
          </footer>
        </aside>
        <div class="workspace-main">
          <header class="assistant-topbar">
            <div>
              <span class="topbar-icon"><app-icon name="star" aria-hidden="true"></app-icon></span>
              <div><strong>PoliCalum Agente</strong><small>Asistente comercial</small></div>
            </div>
            <button type="button" class="topbar-action" (click)="nuevaConversacion()" aria-label="Iniciar un nuevo chat"><app-icon name="plus" aria-hidden="true"></app-icon><span>Nuevo</span></button>
          </header>
          <app-asistente [pagina]="true"></app-asistente>
        </div>
      </div>
      }
    </section>`,
  styles: [`
    :host{display:block;min-width:0}
    .workspace{max-width:none;width:100%;padding:0;margin:0}
    .workspace-layout{display:grid;grid-template-columns:264px minmax(0,1fr);min-height:calc(100dvh - 150px);overflow:hidden;background:var(--color-surface-solid);border:1px solid var(--color-border);border-radius:16px}
    .gemini-sidebar{display:flex;min-width:0;flex-direction:column;gap:12px;padding:12px;background:var(--color-bg-subtle);border-right:1px solid var(--color-border)}
    .gemini-brand{display:flex;align-items:center;gap:10px;min-height:56px;padding:6px 8px}
    .gemini-mark{display:grid;width:38px;height:38px;place-items:center;color:#fff;background:var(--color-primary);border-radius:11px;font-weight:700}
    .gemini-brand div{display:grid;gap:1px}.gemini-brand strong{font-size:.875rem}.gemini-brand small{color:var(--color-primary);font-size:.6875rem}
    .new-chat,.recent-chat,.topbar-action{display:flex;min-height:44px;align-items:center;justify-content:space-between;gap:8px;border-radius:10px;font-size:.8125rem;font-weight:600;cursor:pointer}
    .new-chat{padding:0 13px;color:#fff;background:#075985;border:1px solid #075985}
    .sidebar-section{display:grid;gap:6px}.sidebar-section>p{margin:12px 8px 2px;color:var(--color-text-muted);font-size:.6875rem;font-weight:600;letter-spacing:.08em;text-transform:uppercase}
    .recent{margin-top:4px}.recent-chat{width:100%;padding:0 10px;color:var(--color-text);background:var(--color-surface-solid);border:1px solid var(--color-border);text-align:left}
    .recent-chat span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.recent-chat app-icon{width:16px;height:16px;flex:none;color:var(--color-primary)}
    .gemini-sidebar footer{display:flex;align-items:center;gap:8px;margin-top:auto;padding:12px 8px;color:var(--color-text-muted);font-size:.75rem}
    .engine-dot{width:8px;height:8px;background:var(--color-success);border-radius:50%}
    .workspace-main{display:flex;min-width:0;min-height:0;flex-direction:column;background:var(--color-surface-solid)}
    .assistant-topbar{display:flex;min-height:56px;align-items:center;justify-content:space-between;gap:12px;padding:0 18px;background:var(--color-surface-solid);border-bottom:1px solid var(--color-border)}
    .assistant-topbar>div{display:flex;align-items:center;gap:8px}.assistant-topbar>div>div{display:grid;line-height:1.2}
    .assistant-topbar strong{font-size:.875rem}.assistant-topbar small{color:var(--color-text-muted);font-size:.6875rem}
    .topbar-icon{display:grid;width:30px;height:30px;place-items:center;color:var(--color-primary);background:var(--color-primary-soft);border-radius:8px}
    .topbar-action{padding:0 12px;color:var(--color-text);background:var(--color-surface-raised);border:1px solid var(--color-border)}
    .topbar-action app-icon{width:16px;height:16px}
    .gemini-sidebar ::ng-deep app-recursos{display:block;min-width:0}
    .gemini-sidebar ::ng-deep app-recursos>nav{display:grid;gap:4px}
    .gemini-sidebar ::ng-deep app-recursos nav button{width:100%;min-height:44px;justify-content:flex-start;padding:0 10px;color:var(--color-text);background:transparent;border:1px solid transparent;border-radius:10px;font-size:.8125rem;font-weight:500}
    .gemini-sidebar ::ng-deep app-recursos nav button:hover,.gemini-sidebar ::ng-deep app-recursos nav button[aria-expanded=true]{color:var(--color-primary);background:var(--color-primary-soft);border-color:color-mix(in srgb,var(--color-primary) 20%,var(--color-border))}
    .gemini-sidebar ::ng-deep app-recursos>section{margin:8px 0 0;padding:12px;max-height:55vh;overflow:auto;background:var(--color-surface-solid);border-radius:12px}
    @media(max-width:1023px){.workspace-layout{grid-template-columns:220px minmax(0,1fr)}.gemini-sidebar{padding:10px}}
    @media(max-width:767px){.workspace-layout{display:block;min-height:calc(100dvh - 110px);border:0;border-radius:0}.gemini-sidebar{display:none}.assistant-topbar{padding-inline:12px}.topbar-action span{display:none}}
  `],
})
export class AsistentePageComponent {
  readonly conversacion = inject(ConversacionService);
  get tituloActual(): string {
    const primero = this.conversacion.actual().chat.mensajes().find((mensaje) => mensaje.usuario);
    return primero?.texto.slice(0, 42) || 'Nueva conversación';
  }
  nuevaConversacion(): void {
    const chat = this.conversacion.actual().chat;
    chat.mensajes.set([]);
    chat.seleccion.set([]);
    chat.texto = '';
  }
}
