// src/main.ts
import 'zone.js';
import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app'; // ← Importa App desde app.ts
import { appConfig } from './app/app.config';

bootstrapApplication(App, appConfig)
  .then(() => {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
    void navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
      .catch((error: unknown) => console.warn('No se pudo activar el modo sin conexión.', error));
  })
  .catch((err) => console.error(err));
