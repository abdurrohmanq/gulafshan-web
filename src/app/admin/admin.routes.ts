import { Route, Routes } from '@angular/router';
import { adminGuard, superAdminGuard } from './core/admin.guard';

const placeholder = () =>
  import('./features/placeholder/admin-placeholder').then((m) => m.AdminPlaceholder);

/** Oddiy (Admin + SuperAdmin) placeholder sahifalar. */
const SHARED_KEYS = [
  'complaints',
];

/** Faqat SuperAdmin placeholder sahifalar. */
const SUPER_ADMIN_KEYS = ['settings', 'commission', 'audit'];

const sharedRoutes: Route[] = SHARED_KEYS.map((path) => ({ path, loadComponent: placeholder }));
const superAdminRoutes: Route[] = SUPER_ADMIN_KEYS.map((path) => ({
  path,
  canActivate: [superAdminGuard],
  loadComponent: placeholder,
}));

export const ADMIN_ROUTES: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/login/admin-login').then((m) => m.AdminLogin),
    title: 'Gulafshan Admin — Kirish',
  },
  {
    path: '',
    canActivate: [adminGuard],
    loadComponent: () => import('./layout/admin-shell/admin-shell').then((m) => m.AdminShell),
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/admin-dashboard').then((m) => m.AdminDashboard),
        title: 'Boshqaruv paneli — Admin',
      },
      {
        path: 'applications',
        loadComponent: () => import('./features/applications/admin-applications').then((m) => m.AdminApplications),
        title: 'Sotuvchi arizalari — Admin',
      },
      {
        path: 'orders',
        loadComponent: () => import('./features/orders/admin-orders').then((m) => m.AdminOrders),
        title: 'Buyurtmalar — Admin',
      },
      {
        path: 'payments',
        loadComponent: () => import('./features/payments/admin-payments').then((m) => m.AdminPayments),
        title: "To'lovlar — Admin",
      },
      {
        path: 'returns',
        loadComponent: () => import('./features/refunds/admin-refunds').then((m) => m.AdminRefunds),
        title: 'Qaytarishlar — Admin',
      },
      {
        path: 'payout',
        loadComponent: () => import('./features/payouts/admin-payouts').then((m) => m.AdminPayouts),
        title: "Sotuvchilarga to'lov — Admin",
      },
      {
        path: 'sellers',
        loadComponent: () => import('./features/sellers/admin-sellers').then((m) => m.AdminSellers),
        title: 'Sotuvchilar — Admin',
      },
      {
        path: 'shops',
        loadComponent: () => import('./features/shops/admin-shops').then((m) => m.AdminShops),
        title: "Do'konlar — Admin",
      },
      {
        path: 'customers',
        loadComponent: () => import('./features/customers/admin-customers').then((m) => m.AdminCustomers),
        title: 'Xaridorlar — Admin',
      },
      {
        path: 'banners',
        loadComponent: () => import('./features/banners/admin-banners').then((m) => m.AdminBanners),
        title: 'Bannerlar — Admin',
      },
      {
        path: 'products',
        loadComponent: () => import('./features/products/admin-products').then((m) => m.AdminProducts),
        title: 'Mahsulotlar — Admin',
      },
      {
        path: 'products/:id',
        loadComponent: () => import('./features/products/admin-product-detail').then((m) => m.AdminProductDetail),
        title: 'Mahsulot — Admin',
      },
      {
        path: 'categories',
        loadComponent: () => import('./features/categories/admin-categories').then((m) => m.AdminCategories),
        title: 'Kategoriyalar — Admin',
      },
      {
        path: 'attributes',
        loadComponent: () => import('./features/attributes/admin-attributes').then((m) => m.AdminAttributes),
        title: 'Atributlar — Admin',
      },
      {
        path: 'admins',
        canActivate: [superAdminGuard],
        loadComponent: () => import('./features/admins/admin-admins').then((m) => m.AdminAdmins),
        title: 'Adminlar — Admin',
      },
      {
        path: 'reviews',
        loadComponent: () => import('./features/reviews/admin-reviews').then((m) => m.AdminReviews),
        title: 'Sharhlar — Admin',
      },
      ...sharedRoutes,
      ...superAdminRoutes,
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
];
