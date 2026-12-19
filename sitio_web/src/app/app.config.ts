import { registerLocaleData } from '@angular/common';
import localeEsPe from '@angular/common/locales/es-PE';
import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { ApplicationConfig, LOCALE_ID } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { portalErrorInterceptor } from './core/error.interceptor';
import { portalMockInterceptor } from './core/portal.mock';
import { routes } from './app.routes';

registerLocaleData(localeEsPe);

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideHttpClient(withInterceptors([portalMockInterceptor, portalErrorInterceptor]), withXhr()),
    { provide: LOCALE_ID, useValue: 'es-PE' },
  ],
};
