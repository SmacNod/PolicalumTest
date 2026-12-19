import { Component, ChangeDetectionStrategy, inject, OnDestroy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AvisoSistemaHostComponent } from './shared/components/aviso-sistema/aviso-sistema-host.component';
import { ToastHostComponent } from './shared/components/toast/toast-host.component';
import { MarcaService } from './shared/services/marca.service';
import { ScrollEdgeService } from './shared/services/scroll-edge.service';
import { ThemeService } from './shared/services/theme.service';
import { ExportProgressComponent } from './shared/components/export-progress/export-progress.component';
import { PwaControlsComponent } from './shared/components/pwa-controls/pwa-controls.component';
import { ExperienceModeService } from './shared/services/experience-mode.service';
import { KioskSessionService } from './shared/services/kiosk-session.service';
import { ContinuidadTvComponent } from './shared/components/continuidad-tv/continuidad-tv.component';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastHostComponent, AvisoSistemaHostComponent, ExportProgressComponent, PwaControlsComponent, ContinuidadTvComponent],
  template: `<router-outlet></router-outlet><app-toast-host></app-toast-host><app-aviso-sistema-host></app-aviso-sistema-host><app-export-progress></app-export-progress><app-pwa-controls></app-pwa-controls><app-continuidad-tv></app-continuidad-tv>`,
  styleUrls: ['./app.css']
})
export class App implements OnDestroy {
  title = 'POLICALUM';
  private readonly scrollEdge = inject(ScrollEdgeService);

  constructor() {
    inject(ExperienceModeService);
    inject(KioskSessionService);
    inject(ThemeService);
    inject(MarcaService).cargar();
    this.scrollEdge.start();
  }

  ngOnDestroy(): void {
    this.scrollEdge.stop();
  }
}
