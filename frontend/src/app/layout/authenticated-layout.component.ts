import { ConversacionService } from '../shared/components/asistente/conversacion.service';
import { Component, OnInit, ChangeDetectionStrategy, inject, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet } from '@angular/router';
import { BreadcrumbsComponent } from '../shared/components/breadcrumbs/breadcrumbs.component';
import { AvatarService } from '../shared/services/avatar.service';
import { CajaGateService } from '../shared/services/caja-gate.service';
import { LayoutService } from '../shared/services/layout.service';
import { HeaderComponent } from './components/header/header';
import { SidebarComponent } from './components/sidebar/sidebar';
import { AsistenteComponent } from '../shared/components/asistente/asistente.component';
import { NetworkStatusComponent } from '../shared/components/network-status/network-status.component';
import { RoleAccessService } from '../shared/services/role-access.service';
import { TemporadaErpService } from '../shared/services/temporada-erp.service';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-authenticated-layout',
  standalone: true,
  imports: [CommonModule, HeaderComponent, SidebarComponent, RouterOutlet, BreadcrumbsComponent, AsistenteComponent, NetworkStatusComponent],
  template: `
    <div class="app-shell" data-app-shell [class.sidebar-collapsed]="layout.collapsed()" [class.sidebar-open]="layout.mobileOpen()">
      <app-sidebar></app-sidebar>
      <app-network-status></app-network-status>
      <div class="app-main">
        <app-header [asistenteEnPagina]="enPaginaAsistente()" (abrirAsistente)="abrirAsistente($event)"
          [class.temporada-activa]="temporadas.tema()" [style.--season-accent]="temporadas.acento()"
          [style.--season-weight]="temporadas.intensidad()"></app-header>
        <main class="app-content" tabindex="-1">
          <app-breadcrumbs></app-breadcrumbs>
          <router-outlet></router-outlet>
        </main>
      </div>
      @for (contexto of [conversacion.actual()]; track contexto) {
      <app-asistente *ngIf="!enPaginaAsistente()"></app-asistente>
      }
    </div>
  `,
  styleUrls: ['./authenticated-layout.component.css'],
})
export class AuthenticatedLayoutComponent implements OnInit {
  private readonly asistente = viewChild(AsistenteComponent);
  readonly conversacion = inject(ConversacionService);
  readonly temporadas = inject(TemporadaErpService);
  constructor(readonly layout: LayoutService, private readonly caja: CajaGateService, private readonly avatar: AvatarService, private readonly router: Router, private readonly acceso: RoleAccessService) {}

  enPaginaAsistente(): boolean { return this.router.url.split('?')[0] === '/asistente'; }

  abrirAsistente(origen: HTMLElement): void { this.asistente()?.cambiarAbierto(true, origen); }

  ngOnInit(): void {
    this.caja.vigilar();
    this.avatar.cargar();
    this.acceso.cargar().subscribe();
  }
}
