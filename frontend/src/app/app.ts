import { Component, ChangeDetectionStrategy, inject, OnDestroy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AvisoSistemaHostComponent } from './shared/components/aviso-sistema/aviso-sistema-host.component';
import { ToastHostComponent } from './shared/components/toast/toast-host.component';
import { MarcaService } from './shared/services/marca.service';
import { ScrollEdgeService } from './shared/services/scroll-edge.service';
import { ThemeService } from './shared/services/theme.service';
import { ExportProgressComponent } from './shared/components/export-progress/export-progress.component';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastHostComponent, AvisoSistemaHostComponent, ExportProgressComponent],
  template: `<router-outlet></router-outlet><app-toast-host></app-toast-host><app-aviso-sistema-host></app-aviso-sistema-host><app-export-progress></app-export-progress>`,
  styleUrls: ['./app.css']
})
export class App implements OnDestroy {
  title = 'POLICALUM';
  private readonly scrollEdge = inject(ScrollEdgeService);

  constructor() {
    inject(ThemeService);
    inject(MarcaService).cargar();
    this.scrollEdge.start();
  }

  ngOnDestroy(): void {
    this.scrollEdge.stop();
  }
}
