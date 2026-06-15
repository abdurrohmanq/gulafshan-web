import { Routes } from '@angular/router';
import { authGuard } from '@core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'seller',
    loadChildren: () => import('@features/seller/seller.routes').then((m) => m.SELLER_ROUTES),
  },
  {
    path: 'admin',
    loadChildren: () => import('./admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  {
    path: '',
    loadComponent: () =>
      import('@layout/customer-shell/customer-shell').then((m) => m.CustomerShell),
    children: [
      {
        path: '',
        loadComponent: () => import('@features/home/home').then((m) => m.Home),
        title: 'Gulafshan — Bosh sahifa',
      },
      {
        path: 'store/:slug',
        loadComponent: () => import('@features/store/store-page').then((m) => m.StorePage),
        title: "Do'kon — Gulafshan",
      },
      {
        path: 'account',
        canActivate: [authGuard],
        loadComponent: () => import('@features/account/account').then((m) => m.Account),
        title: 'Hisobim — Gulafshan',
      },
      {
        path: 'become-seller',
        canActivate: [authGuard],
        loadComponent: () =>
          import('@features/seller/become-seller/become-seller').then((m) => m.BecomeSeller),
        title: "Sotuvchi bo'lish — Gulafshan",
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
