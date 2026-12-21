import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class NotificacionesService {
  private readonly http = inject(HttpClient);
  readonly compatible = signal('Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window);
  readonly estado = signal<NotificationPermission>(typeof Notification === 'undefined' ? 'denied' : Notification.permission);
  readonly ocupada = signal(false);

  async activar(): Promise<void> {
    if (!this.compatible() || this.ocupada()) return;
    this.ocupada.set(true);
    try {
      const permiso = await Notification.requestPermission();
      this.estado.set(permiso);
      if (permiso !== 'granted') return;
      const clave = await firstValueFrom(this.http.get<{ publica: string }>(
        `${environment.apiUrl}/api/v1/public/notificaciones/clave`));
      const registro = await navigator.serviceWorker.ready;
      const subscription = await registro.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(clave.publica),
      });
      const json = subscription.toJSON();
      await firstValueFrom(this.http.post(
        `${environment.apiUrl}/api/v1/public/notificaciones`,
        { endpoint: json.endpoint, keys: json.keys }));
    } finally {
      this.ocupada.set(false);
    }
  }

  async desactivar(): Promise<void> {
    if (!this.compatible()) return;
    const registro = await navigator.serviceWorker.ready;
    const subscription = await registro.pushManager.getSubscription();
    if (!subscription) return;
    const endpoint = subscription.endpoint;
    await subscription.unsubscribe();
    await firstValueFrom(this.http.delete(`${environment.apiUrl}/api/v1/public/notificaciones`, {
      params: { endpoint },
    }));
  }
}

function urlBase64ToUint8Array(valor: string): Uint8Array<ArrayBuffer> {
  const relleno = '='.repeat((4 - valor.length % 4) % 4);
  const base64 = (valor + relleno).replace(/-/g, '+').replace(/_/g, '/');
  const binario = window.atob(base64);
  const salida = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i += 1) salida[i] = binario.charCodeAt(i);
  return salida;
}
