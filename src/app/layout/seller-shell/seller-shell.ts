import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { SellerStatusService } from '@core/seller/seller-status.service';
import { I18nService } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { UiLangSwitcher } from '@shared/ui/lang-switcher/lang-switcher';

interface SellerNavItem {
  path: string;
  labelKey: string;
  icon: string;
}

/** Sotuvchi paneli layout: chap sidebar (desktop) + kontent. Dizayn: seller-panel-ui.jsx. */
@Component({
  selector: 'app-seller-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TranslatePipe, UiLangSwitcher],
  templateUrl: './seller-shell.html',
})
export class SellerShell {
  protected readonly auth = inject(AuthService);
  protected readonly sellerStatus = inject(SellerStatusService);
  private readonly i18n = inject(I18nService);

  protected readonly storeName = computed(() => this.sellerStatus.status()?.storeName || this.i18n.t('seller.defaultStoreName'));
  protected readonly storeInitial = computed(() => this.storeName()[0].toUpperCase());

  constructor() {
    this.sellerStatus.load();
  }

  protected readonly navItems: SellerNavItem[] = [
    { path: 'dashboard', labelKey: 'seller.nav.dashboard', icon: 'grid' },
    { path: 'products', labelKey: 'seller.nav.products', icon: 'box' },
    { path: 'orders', labelKey: 'seller.nav.orders', icon: 'receipt' },
    { path: 'inquiries', labelKey: 'seller.nav.inquiries', icon: 'chat' },
    { path: 'reviews', labelKey: 'seller.nav.reviews', icon: 'star' },
    { path: 'settings', labelKey: 'seller.nav.settings', icon: 'gear' },
  ];
}
