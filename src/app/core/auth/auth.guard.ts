import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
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

    return auth.currentUser()?.roles.includes(role) ? true : router.parseUrl('/');
  };
}
