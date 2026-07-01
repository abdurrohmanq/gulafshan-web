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
        path: 'dashboard',
        loadComponent: () =>
          import('./dashboard/seller-dashboard').then((m) => m.SellerDashboard),
        title: 'Dashboard — Seller',
      },
      {
        path: 'products',
        loadComponent: () =>
          import('./products/seller-products').then((m) => m.SellerProducts),
        title: 'Mahsulotlar — Seller',
      },
      {
        path: 'orders',
        loadComponent: () => import('./orders/seller-orders').then((m) => m.SellerOrders),
        title: 'Buyurtmalar — Seller',
      },
      {
        path: 'earnings',
        loadComponent: () => import('./earnings/seller-earnings').then((m) => m.SellerEarnings),
        title: 'Daromad — Seller',
      },
      {
        path: 'refunds',
        loadComponent: () => import('./refunds/seller-refunds').then((m) => m.SellerRefunds),
        title: 'Qaytarishlar — Seller',
      },
      {
        path: 'products/new',
        loadComponent: () =>
          import('./product-wizard/product-wizard').then((m) => m.ProductWizard),
        title: "Yangi mahsulot — Seller",
      },
      {
        path: 'products/:id/edit',
        loadComponent: () =>
          import('./products/edit/product-edit').then((m) => m.ProductEdit),
        title: 'Mahsulotni tahrirlash — Seller',
      },
      {
        path: 'products/:id/media',
        loadComponent: () =>
          import('./products/media/product-media').then((m) => m.ProductMediaPage),
        title: 'Rasmlar — Seller',
      },
      {
        path: 'products/:id/variants',
        loadComponent: () =>
          import('./products/variants/product-variants').then((m) => m.ProductVariantsPage),
        title: 'Variantlar — Seller',
      },
      {
        path: 'settings',
        loadComponent: () => import('./settings/seller-settings').then((m) => m.SellerSettings),
        title: "Do'kon sozlamalari — Seller",
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
];
