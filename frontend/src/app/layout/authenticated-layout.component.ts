import { ConversacionService } from '../shared/components/asistente/conversacion.service';
import { Component, DestroyRef, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { BreadcrumbsComponent } from '../shared/components/breadcrumbs/breadcrumbs.component';
import { AvatarService } from '../shared/services/avatar.service';
import { CajaGateService } from '../shared/services/caja-gate.service';
import { LayoutService } from '../shared/services/layout.service';
import { FooterComponent } from './components/footer/footer';
import { HeaderComponent } from './components/header/header';
import { NavbarComponent } from './components/navbar/navbar';
import { SidebarComponent } from './components/sidebar/sidebar';
import { AsistenteComponent } from '../shared/components/asistente/asistente.component';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-authenticated-layout',
  standalone: true,
  imports: [CommonModule, HeaderComponent, NavbarComponent, SidebarComponent, FooterComponent, RouterOutlet, BreadcrumbsComponent, AsistenteComponent],
  template: `
    <div class="app-shell" [style.--ancho-ia]="anchoIa+'px'" [class.sidebar-collapsed]="layout.collapsed()" [class.sidebar-open]="layout.mobileOpen()" [class.asistente-abierto]="asistenteAbierto && !enPaginaAsistente()">
      <app-sidebar></app-sidebar>
      <div class="app-main">
        <app-header></app-header>
        <app-navbar></app-navbar>
        <main class="app-content">
          <app-breadcrumbs></app-breadcrumbs>
          <router-outlet></router-outlet>
        </main>
        <app-footer></app-footer>
      </div>
      @for (contexto of [conversacion.actual()]; track contexto) {
      <app-asistente (ancho)="anchoIa=$event" *ngIf="!enPaginaAsistente()" (abiertoChange)="asistenteAbierto = $event"></app-asistente>
      }
    </div>
  `,
})
export class AuthenticatedLayoutComponent implements OnInit {
  readonly conversacion = inject(ConversacionService);
  anchoIa = 480;
  asistenteAbierto = false;
  private readonly destroyRef = inject(DestroyRef);
  constructor(readonly layout: LayoutService, private readonly caja: CajaGateService, private readonly avatar: AvatarService, private readonly router: Router) {}

  enPaginaAsistente(): boolean { return this.router.url.split('?')[0] === '/asistente'; }

  ngOnInit(): void {
    this.router.events.pipe(filter(event => event instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (this.enPaginaAsistente()) this.asistenteAbierto = false;
    });
    this.caja.vigilar();
    this.avatar.cargar();
  }
}
