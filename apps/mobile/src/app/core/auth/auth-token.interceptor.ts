import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { environment } from '../../../environments/environment';

import { AuthTokenStore } from './auth-token.store';

function isApiRequest(url: string): boolean {
  return url.startsWith(environment.apiBaseUrl) || url.startsWith('/api/');
}

/**
 * Añade el token del dispositivo a las peticiones a la API de Sirenis.
 * El token nunca se registra ni se incluye en peticiones externas.
 */
export const authTokenInterceptor: HttpInterceptorFn = (request, next) => {
  const token = inject(AuthTokenStore).current();

  if (!token || !isApiRequest(request.url) || request.headers.has('Authorization')) {
    return next(request);
  }

  return next(
    request.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    }),
  );
};
