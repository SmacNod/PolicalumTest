// src/app/components/login/login.component.ts
import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit, OnDestroy, ChangeDetectionStrategy, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { ApiProblem } from '../../core/api/openapi.types';
import { LoginResponse } from '../../models/user.model';
import { AuthService } from '../../services/auth.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { MarcaService } from '../../shared/services/marca.service';
import { ThemeService } from '../../shared/services/theme.service';
import { TemporadaErpService } from '../../shared/services/temporada-erp.service';
import { Roof3dComponent } from './roof-3d.component';
import { finalize, takeUntil } from 'rxjs/operators';
import { Subject, Subscription, map } from 'rxjs';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent, Roof3dComponent, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent implements OnInit, OnDestroy {
  readonly temporadas = inject(TemporadaErpService);
  readonly vistaPreviaNavidad = toSignal(inject(ActivatedRoute).queryParamMap.pipe(
    map(parametros => parametros.get('vista-temporada') === 'navidad'),
  ), { initialValue: false });
  email: string = '';
  password: string = '';
  isLoading: boolean = false;
  error: string | null = null;
  notice: string | null = null;
  showPassword: boolean = false;
  emailTouched = false;
  passwordTouched = false;
  rememberEmail = false;
  capsLock = false;
  helpOpen = false;
  copied = false;
  roofMode: 'assembled' | 'exploded' = 'assembled';
  roofFinish: 'alveolar' | 'solido' | 'bronce' = 'alveolar';
  online = typeof navigator === 'undefined' ? true : navigator.onLine;
  reintentoAutomatico = 0;
  progresoConexion = 0;
  puedeReintentar = false;
  private intentoActual?: Subscription;
  private timerReintento?: ReturnType<typeof setTimeout>;
  private timerProgreso?: ReturnType<typeof setInterval>;
  private readonly destroy$ = new Subject<void>();

  constructor(
    private authService: AuthService,
    private router: Router,
    readonly marca: MarcaService,
    readonly theme: ThemeService,
  ) {}

  ngOnInit(): void {
    if (typeof sessionStorage === 'undefined') return;
    this.notice = sessionStorage.getItem('auth_notice');
    sessionStorage.removeItem('auth_notice');
    if (typeof localStorage === 'undefined') return;
    const remembered = localStorage.getItem('policalum_remembered_email');
    if (remembered) {
      this.email = remembered;
      this.rememberEmail = true;
    }
  }

  ngOnDestroy(): void {
    this.detenerIntento();
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSubmit(): void {
    this.emailTouched = true;
    this.passwordTouched = true;
    if (this.emailError || this.passwordError) {
      this.error = null;
      return;
    }

    if (this.isLoading) this.detenerIntento();
    this.intentarAcceso();
  }

  private intentarAcceso(): void {
    if (this.isLoading) return;
    this.detenerIntento();
    this.isLoading = true;
    this.puedeReintentar = false;
    this.error = null;
    this.progresoConexion = 4;
    if (typeof localStorage !== 'undefined') {
      if (this.rememberEmail) localStorage.setItem('policalum_remembered_email', this.email.trim());
      else localStorage.removeItem('policalum_remembered_email');
    }

    this.timerProgreso = setInterval(() => {
      if (this.progresoConexion < 88) this.progresoConexion += Math.max(1, Math.round((90 - this.progresoConexion) / 8));
    }, 900);
    this.intentoActual = this.authService.login({ email: this.email.trim(), password: this.password }).pipe(
      takeUntil(this.destroy$),
      finalize(() => {
        clearInterval(this.timerProgreso);
        this.timerProgreso = undefined;
        this.isLoading = false;
      }),
    ).subscribe({
      next: (_response: LoginResponse) => {
        this.progresoConexion = 100;
        this.isLoading = false;
        this.detenerProgramacion();
        void this.router.navigate(['/elegir-sede']);
      },
      error: (err: ApiProblem) => {
        this.isLoading = false;
        this.error = err?.message || 'Error al iniciar sesión. Verifica tus credenciales.';
        if (this.esFalloTransitorio(err)) {
          this.puedeReintentar = true;
          this.programarReintento();
        }
      },
    });
  }

  reintentarAhora(): void {
    this.detenerProgramacion();
    this.intentarAcceso();
  }

  cancelarConexion(): void {
    this.detenerIntento();
    this.error = 'Conexión cancelada. Puedes volver a intentar cuando el servidor esté disponible.';
    this.puedeReintentar = true;
  }

  private programarReintento(): void {
    this.detenerProgramacion();
    this.reintentoAutomatico += 1;
    const demora = Math.min(3000 * this.reintentoAutomatico, 12000);
    this.error = `El servidor no respondió. Reintentando automáticamente en ${Math.round(demora / 1000)} s.`;
    this.timerReintento = setTimeout(() => this.intentarAcceso(), demora);
  }

  private esFalloTransitorio(err: ApiProblem): boolean {
    const status = err?.status ?? 0;
    return status === 0 || status === 408 || status >= 500;
  }

  private detenerProgramacion(): void {
    clearTimeout(this.timerReintento);
    this.timerReintento = undefined;
  }

  private detenerIntento(): void {
    this.intentoActual?.unsubscribe();
    this.intentoActual = undefined;
    clearInterval(this.timerProgreso);
    this.timerProgreso = undefined;
    this.isLoading = false;
    this.detenerProgramacion();
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  get emailError(): string | null {
    if (!this.email.trim()) return 'Ingresa tu correo.';
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email) ? null : 'Ingresa un correo válido.';
  }

  get passwordError(): string | null {
    if (!this.password) return 'Ingresa tu contraseña.';
    const remaining = 8 - this.password.length;
    return remaining > 0
      ? `Debe tener al menos 8 caracteres (faltan ${remaining}).`
      : null;
  }

  get passwordLengthMet(): boolean {
    return this.password.length >= 8;
  }

  updateCapsLock(event: KeyboardEvent): void {
    this.capsLock = event.getModifierState('CapsLock');
  }

  clearCapsLock(): void {
    this.capsLock = false;
  }

  openHelp(): void {
    this.helpOpen = true;
  }

  closeHelp(): void {
    this.helpOpen = false;
    this.copied = false;
  }

  async copyHelpPhone(): Promise<void> {
    try {
      await navigator.clipboard.writeText('+51 932 884 516');
      this.copied = true;
    } catch {
      this.error = 'No se pudo copiar el número. Usa +51 932 884 516.';
    }
  }

  @HostListener('window:online')
  onOnline(): void {
    this.online = true;
    if (this.puedeReintentar && this.email.trim() && this.password) this.reintentarAhora();
  }

  @HostListener('window:offline')
  onOffline(): void {
    this.online = false;
  }
}
