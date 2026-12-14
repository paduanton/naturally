import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, mergeMap, throwError } from 'rxjs';
import { SessionStore } from './session-store';

/** Reconcile a rejected session with /me; never replay the original operation. */
export const sessionExpiryInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/v1/') || request.url.split('?')[0] === '/api/v1/auth/me')
    return next(request);
  const session = inject(SessionStore);
  return next(request).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) return throwError(() => error);
      return from(session.restore()).pipe(mergeMap(() => throwError(() => error)));
    }),
  );
};
