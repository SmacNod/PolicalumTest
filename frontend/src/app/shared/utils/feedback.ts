import { AbstractControl, FormGroup } from '@angular/forms';
import { ApiProblem } from '../../core/api/openapi.types';

export function isProblem(value: unknown): value is ApiProblem {
  return typeof value === 'object' && value !== null && ('message' in value || 'status' in value);
}

export function problemText(error: unknown): string {
  if (isProblem(error)) {
    if (error.errores && error.errores.length > 0) {
      return error.errores.map((item) => `Fila ${item.fila ?? '?'}: ${item.motivo ?? 'Error'}`).join('\n');
    }
    if (error.fieldErrors && Object.keys(error.fieldErrors).length > 0) {
      return Object.entries(error.fieldErrors)
        .map(([campo, mensaje]) => `${campo}: ${mensaje}`)
        .join(' · ');
    }
    return error.message ?? 'No se pudo completar la operación.';
  }
  return 'No se pudo completar la operación.';
}

export function problemStatus(error: unknown): number | null {
  return isProblem(error) && typeof error.status === 'number' ? error.status : null;
}

/** La baja con historial responde el registro inactivo. Sin historial responde vacío. */
export function mensajeBaja(respuesta: unknown, eliminado: string, inactivo: string): string {
  if (respuesta && typeof respuesta === 'object') {
    const fila = respuesta as { activo?: boolean; activa?: boolean };
    if (fila.activo === false || fila.activa === false) return inactivo;
  }
  return eliminado;
}

export function applyServerErrors(form: FormGroup, error: unknown): void {
  if (!isProblem(error) || !error.fieldErrors) return;
  for (const [field, message] of Object.entries(error.fieldErrors)) {
    const control = form.get(field.replace(/\[(\d+)\]/g, '.$1'));
    if (!control) continue;
    control.setErrors({ ...(control.errors ?? {}), server: message });
    control.markAsTouched();
  }
}

export function fieldError(control: AbstractControl | null, custom: Record<string, string> = {}): string | null {
  if (!control || !control.errors || !(control.touched || control.dirty)) return null;
  const [key] = Object.keys(control.errors);
  if (!key) return null;
  if (key === 'server' && typeof control.errors['server'] === 'string') return String(control.errors['server']);
  if (key === 'minlength') {
    const detail = control.errors['minlength'] as { requiredLength?: number };
    return `Mínimo ${detail.requiredLength ?? ''} caracteres.`;
  }
  if (key === 'maxlength') {
    const detail = control.errors['maxlength'] as { requiredLength?: number };
    return `Máximo ${detail.requiredLength ?? ''} caracteres.`;
  }
  if (key === 'min') {
    const detail = control.errors['min'] as { min?: number };
    return `El mínimo es ${detail.min}.`;
  }
  if (key === 'max') {
    const detail = control.errors['max'] as { max?: number };
    return `El máximo es ${detail.max}.`;
  }
  const defaults: Record<string, string> = {
    required: 'Este campo es obligatorio.',
    email: 'Ingresa un correo válido.',
    pattern: 'El formato no es válido. Revisa el ejemplo o las indicaciones del campo.',
    ubigeo: 'Selecciona un distrito del catálogo INEI.',
    placa: 'Ingresa una matrícula peruana en el formato de la tarjeta vehicular. Ejemplo: ABC-123, A1B-234 o 1234-AB.',
    fechaPasada: 'Elige la fecha de hoy o una fecha posterior.',
    celularPeru: 'El celular peruano debe tener 9 dígitos y comenzar por 9.',
    cantidadNoCero: 'La cantidad del ajuste debe ser distinta de cero.',
    ruc: 'Verifica los 11 dígitos y el dígito de control del RUC en la ficha SUNAT.',
    documento: 'DNI: 8 dígitos. RUC: 11 dígitos. CE o pasaporte: entre 6 y 20 caracteres.',
    linea: 'Selecciona únicamente un producto o un servicio. La fracción requiere un producto.',
    lineaUnica: 'Selecciona únicamente un producto o un servicio. La fracción requiere un producto.',
    json: 'El JSON de permisos no es válido.',
  };
  return custom[key] ?? defaults[key] ?? 'Valor no válido.';
}

export function readPath(row: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((current, part) => {
    if (!current || typeof current !== 'object' || !(part in current)) return undefined;
    return (current as Record<string, unknown>)[part];
  }, row);
}

export function displayText(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}
