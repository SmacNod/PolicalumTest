import { Injectable, effect, inject, signal } from '@angular/core';
import { CmsStore } from './cms.store';
import { PortalApi, media } from './portal.api';
import { EmpresaPublica } from './models';

@Injectable({ providedIn: 'root' })
export class EmpresaStore {
  private readonly api = inject(PortalApi);
  private readonly cms = inject(CmsStore);
  readonly empresa = signal<EmpresaPublica>({ nombreComercial: 'POLICALUM' });

  logo(): string | null {
    const ruta = this.empresa().logoUrl;
    if (!ruta) return null;
    const url = media(ruta);
    if (!url) return null;
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}v=${encodeURIComponent(this.cms.revisionPublica() || String(this.cms.revision()))}`;
  }

  private pintarMarca(): void {
    const nombre = this.empresa().nombreComercial?.trim() || 'POLICALUM';
    // Route titles are managed by Angular and SeoService, not asynchronous branding.
    const icono = this.logo() || 'favicon.svg';
    document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]').forEach((nodo) => nodo.remove());
    const enlace = document.createElement('link');
    enlace.rel = 'icon';
    enlace.href = icono;
    document.head.appendChild(enlace);
  }

  constructor() {
    effect(() => {
      this.cms.revision();
      this.cms.revisionPublica();
      this.api.empresa().subscribe({
        next: (empresa) => {
          this.empresa.set(empresa);
          this.pintarMarca();
        },
        error: () => undefined,
      });
    });
  }
}
