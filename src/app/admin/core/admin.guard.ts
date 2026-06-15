import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';

/** Admin paneliga faqat Admin/SuperAdmin kiradi; aks holda login sahifasiga. */
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isAdminPanelUser() ? true : router.parseUrl('/admin/login');
};

/** SuperAdmin-only sahifalar (Adminlar, Tizim) — boshqalar dashboard'ga qaytariladi. */
export const superAdminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isSuperAdmin() ? true : router.parseUrl('/admin/dashboard');
};
