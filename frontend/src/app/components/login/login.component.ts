// src/app/components/login/login.component.ts
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, HostListener, OnInit, OnDestroy, ChangeDetectionStrategy, ElementRef, inject, viewChild } from '@angular/core';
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
import { Subject, Subscription, map, timeout, TimeoutError } from 'rxjs';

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
  copied = false;
  errorAyuda = '';
  roofMode: 'assembled' | 'exploded' = 'assembled';
  roofFinish: 'alveolar' | 'solido' | 'bronce' = 'alveolar';
  online = typeof navigator === 'undefined' ? true : navigator.onLine;
  entrando = false;
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panelAcceso');
  private readonly cambios = inject(ChangeDetectorRef);
  private readonly ayuda = viewChild<ElementRef<HTMLDialogElement>>('ayuda');
  private barrido?: Animation;
  private destruido = false;
  private intentoActual?: Subscription;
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
    this.destruido = true;
    this.barrido?.cancel();
    this.detenerIntento();
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSubmit(): void {
    if (!this.online || this.isLoading || this.entrando) return;
    this.emailTouched = true;
    this.passwordTouched = true;
    if (this.emailError || this.passwordError) {
      this.error = null;
      return;
    }

    this.intentarAcceso();
  }

  private intentarAcceso(): void {
    this.isLoading = true;
    this.error = null;
    if (typeof localStorage !== 'undefined') {
      if (this.rememberEmail) localStorage.setItem('policalum_remembered_email', this.email.trim());
      else localStorage.removeItem('policalum_remembered_email');
    }

    this.intentoActual = this.authService.login({ email: this.email.trim(), password: this.password }).pipe(
      timeout({ first: 12_000 }),
      takeUntil(this.destroy$),
      finalize(() => {
        this.isLoading = false;
        if (!this.destruido) this.cambios.markForCheck();
      }),
    ).subscribe({
      next: (_response: LoginResponse) => void this.abrirSede(),
      error: (err: ApiProblem | TimeoutError) => {
        const status = err instanceof TimeoutError ? 408 : err?.status ?? 0;
        this.error = status === 0 || status === 408 || status >= 500
          ? 'No pudimos conectar con el servidor. Tu correo sigue aquí. Pulsa Ingresar para intentarlo otra vez.'
          : err.message || 'Verifica tu correo y tu contraseña.';
      },
    });
  }

  cancelarConexion(): void {
    this.detenerIntento();
    this.error = 'Cancelaste el intento. Puedes volver a ingresar cuando quieras.';
  }

  private async abrirSede(): Promise<void> {
    this.entrando = true;
    this.password = '';
    const panel = this.panel()?.nativeElement;
    if (panel?.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.barrido = panel.animate(
        [{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(-46%)', opacity: 0 }],
        { duration: 320, easing: 'cubic-bezier(.36,0,.24,1)', fill: 'forwards' },
      );
      await this.barrido.finished.catch(() => undefined);
    }
    if (this.destruido) return;
    try {
      if (await this.router.navigate(['/elegir-sede'])) return;
    } catch {
      // The authenticated destination did not load. Restore the form.
    }
    this.barrido?.cancel();
    this.entrando = false;
    this.error = 'No se pudo abrir la selección de sede. Intenta ingresar de nuevo.';
    this.cambios.markForCheck();
  }

  private detenerIntento(): void {
    this.intentoActual?.unsubscribe();
    this.intentoActual = undefined;
    this.isLoading = false;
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
    this.capsLock = typeof event.getModifierState === 'function' && event.getModifierState('CapsLock');
  }

  clearCapsLock(): void {
    this.capsLock = false;
  }

  openHelp(): void {
    this.ayuda()?.nativeElement.showModal();
  }

  closeHelp(): void {
    this.ayuda()?.nativeElement.close();
  }

  restablecerAyuda(): void {
    this.copied = false;
    this.errorAyuda = '';
  }

  async copyHelpPhone(): Promise<void> {
    try {
      await navigator.clipboard.writeText('+51 932 884 516');
      this.copied = true;
    } catch {
      this.errorAyuda = 'No se pudo copiar el número.';
    }
    this.cambios.markForCheck();
  }

  @HostListener('window:online')
  onOnline(): void {
    this.online = true;
  }

  @HostListener('window:offline')
  onOffline(): void {
    this.online = false;
    if (this.isLoading) this.detenerIntento();
  }
}
