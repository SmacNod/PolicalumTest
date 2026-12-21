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
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }), withViewTransitions({
      skipInitialTransition: true,
      onViewTransitionCreated: ({ transition, from, to }) => {
        const leaf = (snapshot: typeof from) => {
          let current = snapshot;
          while (current.firstChild) current = current.firstChild;
          return current;
        };
        const previa = leaf(from);
        const siguiente = leaf(to);
        if (
          window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
          document.documentElement.dataset['connection'] === 'constrained' ||
          (previa.routeConfig === siguiente.routeConfig && previa.url.join('/') === siguiente.url.join('/'))
        ) {
          if (transition.types) transition.types.add('policalum-static');
          else transition.skipTransition();
        }
      },
    })),
    provideHttpClient(withInterceptors([portalMockInterceptor, portalCredentialsInterceptor, portalErrorInterceptor]), withXhr()),
    provideServiceWorker('ngsw-worker.js', {
      enabled: typeof window !== 'undefined' && window.location.protocol === 'https:',
      registrationStrategy: 'registerWhenStable:30000',
    }),
    { provide: LOCALE_ID, useValue: 'es-PE' },
  ],
};
