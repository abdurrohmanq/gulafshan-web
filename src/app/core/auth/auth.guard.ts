import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { UserRole } from './auth.models';
import { AuthDialogService } from './auth-dialog.service';
import { AuthService } from './auth.service';

/** Faqat tizimga kirgan foydalanuvchilarni o'tkazadi; aks holda login modalini ochadi. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const dialog = inject(AuthDialogService);
  const router = inject(Router);

  if (auth.isAuthenticated()) {
    return true;
  }

  dialog.open(state.url);
  return router.parseUrl('/');
};

/** Berilgan rolga ega foydalanuvchini o'tkazadi (masalan, seller paneli). */
export function roleGuard(role: UserRole): CanActivateFn {
  return (_route, state) => {
    const auth = inject(AuthService);
    const dialog = inject(AuthDialogService);
    const router = inject(Router);

    if (!auth.isAuthenticated()) {
      dialog.open(state.url);
      return router.parseUrl('/');
    }

    if (!auth.currentUser()?.roles.includes(role)) {
      return router.parseUrl('/');
    }

    // Seller roli `/users/me`'dan keladi va admin tasdiqlashidan keyin token yangilanmagan
    // bo'lishi mumkin — bunda access token'da sellerId/storeId claim'lari yo'q va panel
    // so'rovlari workcontext'da do'konsiz ketadi. Kirishdan oldin token'ni jim yangilaymiz.
    if (role === UserRole.Seller && !auth.tokenHasSellerClaims()) {
      return auth.refresh().pipe(
        switchMap(() => auth.loadCurrentUser()),
        map(() => true as const),
        catchError(() => of(router.parseUrl('/'))),
      );
    }

    return true;
  };
}
