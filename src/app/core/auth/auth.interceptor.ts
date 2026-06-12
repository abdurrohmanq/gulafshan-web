import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { TokenStorage } from './token-storage.service';

/** Auth endpointlari (login/register/refresh) anonim — token qo'shilmaydi va 401 refresh qilinmaydi. */
function isAuthEndpoint(req: HttpRequest<unknown>): boolean {
  return req.url.includes('/auth/');
}

function withToken(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

/**
 * Access token'ni so'rovlarga qo'shadi. 401 kelsa bir marta refresh qilib qayta urinadi;
 * refresh ham muvaffaqiyatsiz bo'lsa — logout.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const tokens = inject(TokenStorage);
  const auth = inject(AuthService);

  const accessToken = tokens.accessToken();
  const authReq =
    accessToken && !isAuthEndpoint(req) ? withToken(req, accessToken) : req;

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      const canRefresh =
        error.status === 401 && !isAuthEndpoint(req) && tokens.refreshToken();

      if (!canRefresh) {
        return throwError(() => error);
      }

      return auth.refresh().pipe(
        switchMap((newTokens) => next(withToken(req, newTokens.accessToken))),
        catchError((refreshError) => {
          auth.logout();
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};
