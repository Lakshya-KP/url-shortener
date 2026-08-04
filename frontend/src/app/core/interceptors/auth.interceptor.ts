import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';

import { AuthService } from '../services/auth.service';

/**
 * Endpoints that must never trigger a refresh-and-retry: the credential
 * endpoints themselves (a 401 there is a real failure) and the public link
 * endpoints (which take no token at all).
 */
const SKIP_REFRESH = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
  '/links/',
];

function shouldSkip(req: HttpRequest<unknown>): boolean {
  return SKIP_REFRESH.some((path) => req.url.includes(path));
}

function withToken(req: HttpRequest<unknown>, token: string) {
  return req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const token = auth.accessToken;

  const request = token && !shouldSkip(req) ? withToken(req, token) : req;

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || shouldSkip(req)) {
        return throwError(() => error);
      }

      // Access tokens are short-lived, so a 401 usually just means "expired".
      // One refresh, one retry — never a loop.
      return auth.refreshAccessToken().pipe(
        switchMap((fresh) => next(withToken(req, fresh))),
        catchError((refreshError) => {
          auth.clearSession();
          router.navigate(['/login'], {
            queryParams: { returnUrl: router.url },
          });
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};
