import { Routes } from '@angular/router';

export const AUTH_ROUTES: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./login/login').then((m) => m.Login),
    title: 'Kirish — Gulafshan',
  },
  {
    path: 'register',
    loadComponent: () => import('./register/register').then((m) => m.Register),
    title: "Ro'yxatdan o'tish — Gulafshan",
  },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
];
