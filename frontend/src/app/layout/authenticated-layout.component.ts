import { ConversacionService } from '../shared/components/asistente/conversacion.service';
import { Component, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet } from '@angular/router';
import { BreadcrumbsComponent } from '../shared/components/breadcrumbs/breadcrumbs.component';
import { AvatarService } from '../shared/services/avatar.service';
import { CajaGateService } from '../shared/services/caja-gate.service';
import { LayoutService } from '../shared/services/layout.service';
import { HeaderComponent } from './components/header/header';
import { NavbarComponent } from './components/navbar/navbar';
import { SidebarComponent } from './components/sidebar/sidebar';
import { AsistenteComponent } from '../shared/components/asistente/asistente.component';
import { NetworkStatusComponent } from '../shared/components/network-status/network-status.component';
import { RoleAccessService } from '../shared/services/role-access.service';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-authenticated-layout',
  standalone: true,
  imports: [CommonModule, HeaderComponent, NavbarComponent, SidebarComponent, RouterOutlet, BreadcrumbsComponent, AsistenteComponent, NetworkStatusComponent],
  template: `
    <div class="app-shell" [class.sidebar-collapsed]="layout.collapsed()" [class.sidebar-open]="layout.mobileOpen()">
      <app-sidebar></app-sidebar>
      <app-network-status></app-network-status>
      <div class="app-main">
        <app-header></app-header>
        <app-navbar></app-navbar>
        <main class="app-content">
          <app-breadcrumbs></app-breadcrumbs>
          <router-outlet></router-outlet>
        </main>
      </div>
      @for (contexto of [conversacion.actual()]; track contexto) {
      <app-asistente *ngIf="!enPaginaAsistente()"></app-asistente>
      }
    </div>
  `,
  styles: [`
    .app-shell {
      display: grid;
      grid-template-columns: 268px minmax(0, 1fr);
      min-width: 0;
      width: 100%;
    }
    .app-shell.sidebar-collapsed {
      grid-template-columns: 82px minmax(0, 1fr);
    }
    .app-main {
      grid-column: 2;
      grid-row: 1;
      min-width: 0;
      width: 100%;
    }
    @media (max-width: 1024px) {
      .app-shell {
        grid-template-columns: minmax(0, 1fr);
      }
      .app-main {
        grid-column: 1;
      }
    }
  `],
})
export class AuthenticatedLayoutComponent implements OnInit {
  readonly conversacion = inject(ConversacionService);
  constructor(readonly layout: LayoutService, private readonly caja: CajaGateService, private readonly avatar: AvatarService, private readonly router: Router, private readonly acceso: RoleAccessService) {}

  enPaginaAsistente(): boolean { return this.router.url.split('?')[0] === '/asistente'; }

  ngOnInit(): void {
    this.caja.vigilar();
    this.avatar.cargar();
    this.acceso.cargar().subscribe();
  }
}
