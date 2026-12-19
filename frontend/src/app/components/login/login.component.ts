// src/app/components/login/login.component.ts
import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiProblem } from '../../core/api/openapi.types';
import { LoginResponse } from '../../models/user.model';
import { AuthService } from '../../services/auth.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { MarcaService } from '../../shared/services/marca.service';
import { ThemeService } from '../../shared/services/theme.service';
import { Roof3dComponent } from './roof-3d.component';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent, Roof3dComponent],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent implements OnInit {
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

  onSubmit(): void {
    this.emailTouched = true;
    this.passwordTouched = true;
    if (this.emailError || this.passwordError) {
      this.error = null;
      return;
    }

    this.isLoading = true;
    this.error = null;
    if (typeof localStorage !== 'undefined') {
      if (this.rememberEmail) localStorage.setItem('policalum_remembered_email', this.email.trim());
      else localStorage.removeItem('policalum_remembered_email');
    }

    this.authService.login({ email: this.email, password: this.password }).subscribe({
      next: (_response: LoginResponse) => {
        this.isLoading = false;
        void this.router.navigate(['/elegir-sede']);
      },
      error: (err: ApiProblem) => {
        this.isLoading = false;
        this.error = err?.message || 'Error al iniciar sesión. Verifica tus credenciales.';
      },
    });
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
  }

  @HostListener('window:offline')
  onOffline(): void {
    this.online = false;
  }
}
