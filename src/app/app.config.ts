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
import { languageInterceptor } from '@core/i18n/language.interceptor';
import { AuthService } from '@core/auth/auth.service';
import { TokenStorage } from '@core/auth/token-storage.service';
import { I18nService } from '@core/i18n/i18n.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
    ),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor, languageInterceptor])),
    // Tanlangan (yoki default) tilni ilova ko'rinishidan oldin yuklaymiz.
    provideAppInitializer(() => inject(I18nService).init()),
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
