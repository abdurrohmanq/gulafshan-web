import { Routes } from '@angular/router';
import { roleGuard } from '@core/auth/auth.guard';
import { UserRole } from '@core/auth/auth.models';

export const SELLER_ROUTES: Routes = [
  {
    path: '',
    canActivate: [roleGuard(UserRole.Seller)],
    loadComponent: () => import('@layout/seller-shell/seller-shell').then((m) => m.SellerShell),
    children: [
      {
        path: 'products',
        loadComponent: () =>
          import('./products/seller-products').then((m) => m.SellerProducts),
        title: 'Mahsulotlar — Seller',
      },
      {
        path: 'products/new',
        loadComponent: () =>
          import('./product-wizard/product-wizard').then((m) => m.ProductWizard),
        title: "Yangi mahsulot — Seller",
      },
      { path: '', redirectTo: 'products', pathMatch: 'full' },
    ],
  },
];
