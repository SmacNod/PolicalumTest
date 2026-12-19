import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../environments/environment';

export const portalCredentialsInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(`${environment.apiUrl}/api/v1/`)) return next(request);
  return next(request.clone({ withCredentials: true }));
};
