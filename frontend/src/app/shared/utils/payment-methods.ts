export const PAYMENT_METHODS = [
  { code: 'EFECTIVO', label: 'Efectivo', icon: 'cash' },
  { code: 'TARJETA', label: 'Tarjeta (Izipay)', icon: 'card' },
  { code: 'YAPE', label: 'Yape', icon: 'phone' },
  { code: 'PLIN', label: 'Plin', icon: 'qr' },
  { code: 'TRANSFERENCIA', label: 'Transferencia', icon: 'building' },
  { code: 'SIP_AGORA', label: 'Agora', icon: 'wallet' },
] as const;

export type PaymentMethodCode = typeof PAYMENT_METHODS[number]['code'];

export interface PaymentMethodPresentation {
  code: string;
  label: string;
  icon: string;
}

export function paymentMethodPresentation(method: string | null | undefined): PaymentMethodPresentation {
  const raw = method?.trim() ?? '';
  const code = raw
    .replace(/\s*\([^)]*\)/g, '')
    .trim()
    .toLocaleUpperCase('es-PE')
    .replace(/[\s/-]+/g, '_');
  return PAYMENT_METHODS.find((item) => item.code === code) ?? {
    code: code || 'UNKNOWN',
    label: raw || 'Pago',
    icon: 'wallet',
  };
}
