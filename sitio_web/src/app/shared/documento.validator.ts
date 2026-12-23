import { AbstractControl, ValidationErrors } from '@angular/forms';

export function documentoPorTipo(tipo: string, numero: string): boolean {
  const valor = numero.trim();
  if (tipo === 'DNI') return /^\d{8}$/.test(valor);
  if (tipo === 'RUC') return /^\d{11}$/.test(valor);
  return (tipo === 'CE' || tipo === 'PASAPORTE') && valor.length >= 6 && valor.length <= 20;
}

export function documentoIdentidad(campoTipo: string) {
  return (control: AbstractControl): ValidationErrors | null => {
    const tipo = String(control.parent?.get(campoTipo)?.value ?? 'DNI');
    const numero = String(control.value ?? '');
    return !numero || documentoPorTipo(tipo, numero) ? null : { documento: true };
  };
}

export function ayudaDocumento(tipo: string): string {
  if (tipo === 'DNI') return 'DNI: 8 dígitos.';
  if (tipo === 'RUC') return 'RUC: 11 dígitos.';
  return 'Copia el número del documento (entre 6 y 20 caracteres).';
}
