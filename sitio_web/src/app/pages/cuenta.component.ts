import { Component, Injector, afterNextRender, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ClienteCuentaService } from '../core/cliente-cuenta.service';
import { mensajeError } from '../core/portal.api';
import { FieldFeedbackComponent } from '../shared/field-feedback.component';
import { CmsStore } from '../core/cms.store';
import { EmpresaStore } from '../core/empresa.store';

@Component({
  selector: 'app-cuenta',
  imports: [ReactiveFormsModule, RouterLink, FieldFeedbackComponent],
  templateUrl: './cuenta.component.html',
})
export class CuentaComponent {
  private readonly injector = inject(Injector);
  private readonly fb = inject(FormBuilder);
  private readonly cuenta = inject(ClienteCuentaService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly sesion = this.cuenta.sesion;
  readonly registro = signal(false);
  readonly ocupada = signal(false);
  readonly error = signal('');
  readonly intentado = signal(false);
  readonly mostrarPassword = signal(false);
  readonly recuperando = signal(false);
  readonly resetToken = signal(this.route.snapshot.queryParamMap.get('reset') ?? '');
  readonly cms = inject(CmsStore);
  readonly marca = inject(EmpresaStore);
  readonly login = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });
  readonly alta = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required, Validators.minLength(8)]],
    nombre: ['', [Validators.required, Validators.maxLength(150)]],
    apellidos: ['', [Validators.required, Validators.maxLength(150)]],
    telefono: ['', Validators.pattern(/^$|^[0-9+()\- ]{6,20}$/)],
  });
  readonly recuperacion = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });
  readonly restablecer = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required, Validators.minLength(8)]],
  });

  entrar(): void {
    this.intentado.set(true);
    if (this.login.invalid) {
      this.login.markAllAsTouched();
      this.enfocarInvalido();
      this.error.set('Revisa los campos marcados para ingresar.');
      return;
    }
    this.enviar(() => this.cuenta.login(this.login.getRawValue()));
  }

  crear(): void {
    this.intentado.set(true);
    if (this.alta.invalid || this.alta.controls.password.value !== this.alta.controls.confirmPassword.value) {
      this.alta.markAllAsTouched();
      this.enfocarInvalido();
      this.error.set(this.alta.controls.password.value !== this.alta.controls.confirmPassword.value
        ? 'La confirmación debe coincidir con la contraseña.'
        : 'Revisa los campos marcados para crear tu cuenta.');
      return;
    }
    this.enviar(() => this.cuenta.registrar(this.alta.getRawValue()));
  }

  solicitarRecuperacion(): void {
    this.intentado.set(true);
    if (this.recuperacion.invalid) {
      this.recuperacion.markAllAsTouched();
      this.enfocarInvalido();
      return;
    }
    this.ocupada.set(true);
    this.cuenta.recuperar(this.recuperacion.controls.email.value).subscribe({
      next: () => {
        this.ocupada.set(false);
        this.error.set('');
        this.recuperando.set(false);
        window.alert('Si el correo está registrado, recibirás un enlace de recuperación.');
      },
      error: (error: unknown) => {
        this.ocupada.set(false);
        this.error.set(mensajeError(error));
      },
    });
  }

  guardarNuevaPassword(): void {
    this.intentado.set(true);
    const valor = this.restablecer.getRawValue();
    if (this.restablecer.invalid || valor.password !== valor.confirmPassword || !this.resetToken()) {
      this.restablecer.markAllAsTouched();
      this.enfocarInvalido();
      this.error.set('Revisa la contraseña y su confirmación.');
      return;
    }
    this.ocupada.set(true);
    this.cuenta.restablecer({ token: this.resetToken(), ...valor }).subscribe({
      next: () => {
        this.ocupada.set(false);
        this.resetToken.set('');
        this.error.set('');
        this.registro.set(false);
        this.recuperando.set(false);
      },
      error: (error: unknown) => {
        this.ocupada.set(false);
        this.error.set(mensajeError(error));
      },
    });
  }

  cerrar(): void {
    this.cuenta.salir();
  }

  cambiarAcceso(registrar: boolean): void {
    this.registro.set(registrar);
    this.recuperando.set(false);
    this.intentado.set(false);
    this.error.set('');
    afterNextRender(() => {
      if (this.registro() !== registrar || this.recuperando() || this.sesion()) return;
      document.querySelector<HTMLElement>(registrar ? '#alta-nombre' : '#login-email')?.focus();
    }, { injector: this.injector });
  }

  private enviar(solicitud: () => ReturnType<ClienteCuentaService['login']>): void {
    this.error.set('');
    this.ocupada.set(true);
    solicitud().subscribe({
      next: () => {
        this.ocupada.set(false);
        const destino = this.route.snapshot.queryParamMap.get('continuar') || '/cuenta';
        void this.router.navigateByUrl(destino);
      },
      error: (error: unknown) => {
        this.ocupada.set(false);
        this.error.set(mensajeError(error));
      },
    });
  }

  private enfocarInvalido(): void {
    window.setTimeout(() => document.querySelector<HTMLElement>('.ng-invalid:not(form)')?.focus(), 0);
  }
}
