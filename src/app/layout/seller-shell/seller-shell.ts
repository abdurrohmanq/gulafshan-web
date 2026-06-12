import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';

interface SellerNavItem {
  path: string;
  label: string;
  icon: string;
}

/** Sotuvchi paneli layout: chap sidebar (desktop) + kontent. Dizayn: seller-panel-ui.jsx. */
@Component({
  selector: 'app-seller-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './seller-shell.html',
})
export class SellerShell {
  protected readonly auth = inject(AuthService);

  protected readonly navItems: SellerNavItem[] = [
    { path: 'dashboard', label: 'Dashboard', icon: 'grid' },
    { path: 'products', label: 'Mahsulotlar', icon: 'box' },
    { path: 'orders', label: 'Buyurtmalar', icon: 'receipt' },
    { path: 'inquiries', label: 'Savol-javob', icon: 'chat' },
    { path: 'reviews', label: 'Sharhlar', icon: 'star' },
    { path: 'settings', label: "Do'kon sozlamalari", icon: 'gear' },
  ];
}
