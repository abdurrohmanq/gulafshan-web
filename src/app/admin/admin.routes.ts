import { Route, Routes } from '@angular/router';
import { adminGuard, superAdminGuard } from './core/admin.guard';

const placeholder = () =>
  import('./features/placeholder/admin-placeholder').then((m) => m.AdminPlaceholder);

/** Oddiy (Admin + SuperAdmin) placeholder sahifalar. */
const SHARED_KEYS = [
  'orders', 'payments', 'returns',
  'sellers', 'shops', 'payout',
  'customers',
  'reviews', 'complaints',
];

/** Faqat SuperAdmin placeholder sahifalar. */
const SUPER_ADMIN_KEYS = ['admins', 'settings', 'commission', 'audit'];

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
        path: 'products',
        loadComponent: () => import('./features/products/admin-products').then((m) => m.AdminProducts),
        title: 'Mahsulotlar — Admin',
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
      ...sharedRoutes,
      ...superAdminRoutes,
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
];
