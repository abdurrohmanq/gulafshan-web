import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'auth',
    loadChildren: () => import('@features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: 'seller',
    loadChildren: () => import('@features/seller/seller.routes').then((m) => m.SELLER_ROUTES),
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
    ],
  },
  { path: '**', redirectTo: '' },
];
