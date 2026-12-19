import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TokenService } from '../../services/token.service';
import { ContinuidadSesionService } from '../../shared/services/continuidad-sesion.service';
import { problemText } from '../../shared/utils/feedback';
import { IconComponent } from '../../shared/components/icon/icon.component';

@Component({
  selector: 'app-continuidad-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [CommonModule, RouterLink, IconComponent],
  template: `
    <main class="continuity-page">
      <section class="continuity-card">
        <app-icon [name]="error ? 'alert' : 'shield'" aria-hidden="true"></app-icon>
        <h1>{{ error ? 'No se pudo continuar' : 'Conectando con tu sesión' }}</h1>
        <p *ngIf="!error">Validando un código temporal de un solo uso…</p>
        <p *ngIf="error" role="alert">{{ error }}</p>
        <a *ngIf="error" routerLink="/login" class="btn btn-primary">Volver al inicio de sesión</a>
      </section>
    </main>
  `,
  styles: [`
    .continuity-page { min-height: 100dvh; display: grid; place-items: center; padding: 20px; }
    .continuity-card { width: min(440px, 100%); display: grid; justify-items: center; gap: 12px; padding: 28px; text-align: center; color: var(--color-text); background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); box-shadow: var(--shadow-lg); }
    .continuity-card app-icon { width: 44px; height: 44px; color: var(--color-primary); }
    .continuity-card h1, .continuity-card p { margin: 0; }
  `],
})
export class ContinuidadPageComponent implements OnInit {
  error: string | null = null;
  private readonly continuidad = inject(ContinuidadSesionService);
  private readonly tokens = inject(TokenService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    const encoded = window.location.hash.slice(1);
    window.history.replaceState(null, '', window.location.pathname);
    if (!encoded) {
      this.error = 'El código no existe o ya fue retirado de la dirección.';
      return;
    }
    let token = '';
    try {
      token = decodeURIComponent(encoded);
    } catch {
      this.error = 'El código temporal tiene un formato inválido.';
      return;
    }
    this.continuidad.redimir(token).subscribe({
      next: (response) => {
        this.tokens.setToken(response.token);
        this.tokens.setRefresh(response.refreshToken);
        this.tokens.setUser({
          id: response.usuarioId,
          nombre: response.nombre,
          email: response.email,
          rol: response.rol,
          totpConfigurado: response.totpConfigurado,
          sedeId: response.sedeId,
          sedeNombre: response.sedeNombre,
        });
        void this.router.navigateByUrl('/elegir-sede');
      },
      error: (problem) => {
        this.error = problemText(problem) || 'El código expiró o ya fue utilizado.';
      },
    });
  }
}
