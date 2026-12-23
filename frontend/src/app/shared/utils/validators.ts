import { AbstractControl, ValidationErrors } from '@angular/forms';
import { hoyLima } from './precio-oferta';

export const AYUDA_PLACA = 'Auto o camión: ABC-123 o A1B-234. Moto: 1234-AB o ABC-1234. Copia la matrícula de la tarjeta vehicular.';

export function placaPeruValida(value: string): boolean {
  const placa = value.trim().toUpperCase();
  return /^(?:[A-Z][A-Z0-9]{2}[- ]?\d{3}|\d{4}[- ]?[A-Z0-9][A-Z]|[A-Z]{3}[- ]?\d{4})$/.test(placa);
}

export function placaVehicular(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '');
  return !value || placaPeruValida(value) ? null : { placa: true };
}

/** Mismo formato y dígito de control empleado por la validación fiscal del backend. */
export function rucValido(valor: string): boolean {
  if (!/^(10|15|16|17|20)\d{9}$/.test(valor)) return false;
  const factores = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  const suma = factores.reduce((total, factor, indice) => total + factor * Number(valor[indice]), 0);
  const digito = 11 - suma % 11;
  return Number(valor[10]) === (digito === 10 ? 0 : digito === 11 ? 1 : digito);
}

export function rucFiscal(control: AbstractControl): ValidationErrors | null {
  const valor = String(control.value ?? '').trim();
  return !valor || rucValido(valor) ? null : { ruc: true };
}

export function fechaNoPasada(control: AbstractControl): ValidationErrors | null {
  const fecha = String(control.value ?? '');
  return !fecha || fecha >= hoyLima() ? null : { fechaPasada: true };
}

export function textoNoVacio(control: AbstractControl): ValidationErrors | null {
  return typeof control.value === 'string' && control.value.length > 0 && !control.value.trim() ? { required: true } : null;
}

export function cantidadNoCero(control: AbstractControl): ValidationErrors | null {
  return Number.isFinite(Number(control.value)) && Number(control.value) !== 0 ? null : { cantidadNoCero: true };
}

export function documentoCliente(control: AbstractControl): ValidationErrors | null {
  const tipo = control.parent?.get('tipoDocumento')?.value as string | undefined;
  const value = String(control.value ?? '').trim();
  if (!value) return null;
  if (tipo === 'DNI' && !/^\d{8}$/.test(value)) return { documento: true };
  if (tipo === 'RUC' && !/^\d{11}$/.test(value)) return { documento: true };
  if ((tipo === 'CE' || tipo === 'PASAPORTE') && (value.length < 6 || value.length > 20)) return { documento: true };
  return null;
}

export function jsonObject(control: AbstractControl): ValidationErrors | null {
  const raw = String(control.value ?? '').trim();
  if (!raw) return { required: true };
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { json: true };
    if (Object.keys(parsed).length === 0) return { json: true };
    return null;
  } catch {
    return { json: true };
  }
}

export function lineaProductoOServicio(control: AbstractControl): ValidationErrors | null {
  const producto = control.get('productoId')?.value;
  const servicio = control.get('servicioId')?.value;
  const fraccion = control.get('fraccionId')?.value;
  if (!!producto === !!servicio || (fraccion && !producto)) return { linea: true };
  return null;
}

/** La fracción pertenece al producto y nunca a una línea de servicio. */
export function lineaProductoServicioOFraccion(control: AbstractControl): ValidationErrors | null {
  return lineaProductoOServicio(control) ? { lineaUnica: true } : null;
}
