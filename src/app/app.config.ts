import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { catchError, firstValueFrom, of } from 'rxjs';

import { routes } from './app.routes';
import { authInterceptor } from '@core/auth/auth.interceptor';
import { AuthService } from '@core/auth/auth.service';
import { TokenStorage } from '@core/auth/token-storage.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
    ),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    // Sahifa qayta yuklanganda token bo'lsa, foydalanuvchini tiklaymiz.
    provideAppInitializer(() => {
      const tokens = inject(TokenStorage);
      const auth = inject(AuthService);
      if (!tokens.accessToken()) {
        return;
      }
      return firstValueFrom(auth.loadCurrentUser().pipe(catchError(() => of(null))));
    }),
  ],
};
