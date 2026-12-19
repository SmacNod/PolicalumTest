import { registerLocaleData } from '@angular/common';
import localeEsPe from '@angular/common/locales/es-PE';
import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { ApplicationConfig, LOCALE_ID } from '@angular/core';
import { provideRouter, withInMemoryScrolling, withViewTransitions } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { portalErrorInterceptor } from './core/error.interceptor';
import { portalMockInterceptor } from './core/portal.mock';
import { portalCredentialsInterceptor } from './core/portal-credentials.interceptor';
import { routes } from './app.routes';

registerLocaleData(localeEsPe);

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' }), withViewTransitions()),
    provideHttpClient(withInterceptors([portalMockInterceptor, portalCredentialsInterceptor, portalErrorInterceptor]), withXhr()),
    provideServiceWorker('ngsw-worker.js', {
      enabled: typeof window !== 'undefined' && window.location.protocol === 'https:',
      registrationStrategy: 'registerWhenStable:30000',
    }),
    { provide: LOCALE_ID, useValue: 'es-PE' },
  ],
};
