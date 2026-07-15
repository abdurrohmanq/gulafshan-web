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
        path: 'search',
        loadComponent: () => import('@features/search/search-page').then((m) => m.SearchPage),
        title: "Qidiruv — Gulafshan",
      },
      {
        path: 'product/:slug',
        loadComponent: () => import('@features/product/product-page').then((m) => m.ProductPage),
        title: 'Mahsulot — Gulafshan',
      },
      {
        path: 'cart',
        loadComponent: () => import('@features/cart/cart-page').then((m) => m.CartPage),
        title: 'Savat — Gulafshan',
      },
      {
        path: 'checkout',
        canActivate: [authGuard],
        loadComponent: () => import('@features/checkout/checkout-page').then((m) => m.CheckoutPage),
        title: 'Buyurtma — Gulafshan',
      },
      {
        path: 'orders/:id',
        canActivate: [authGuard],
        loadComponent: () => import('@features/orders/order-detail').then((m) => m.OrderDetail),
        title: 'Buyurtma — Gulafshan',
      },
      {
        path: 'account',
        canActivate: [authGuard],
        loadComponent: () => import('@features/account/account').then((m) => m.Account),
        title: 'Hisobim — Gulafshan',
      },
      {
        path: 'favorites',
        loadComponent: () => import('@features/wishlist/wishlist-page').then((m) => m.WishlistPage),
        title: 'Sevimlilar — Gulafshan',
      },
      {
        path: 'refunds',
        canActivate: [authGuard],
        loadComponent: () => import('@features/refunds/my-refunds').then((m) => m.MyRefunds),
        title: 'Qaytarishlar — Gulafshan',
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
