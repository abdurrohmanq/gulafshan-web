import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { AuthDialogService } from '@core/auth/auth-dialog.service';
import { AuthService } from '@core/auth/auth.service';
import { SellerStatusService } from '@core/seller/seller-status.service';
import { UiIcon } from '@shared/ui/icon/icon';
import { UiLangSwitcher } from '@shared/ui/lang-switcher/lang-switcher';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/** Xaridor (customer) tomoni layout: sticky header + kontent + footer. */
@Component({
  selector: 'app-customer-shell',
  imports: [RouterOutlet, RouterLink, UiIcon, UiLangSwitcher, TranslatePipe],
  templateUrl: './customer-shell.html',
})
export class CustomerShell {
  protected readonly auth = inject(AuthService);
  protected readonly authDialog = inject(AuthDialogService);
  protected readonly sellerStatus = inject(SellerStatusService);

  /** Account dropdown ochiq holati. */
  protected readonly menuOpen = signal(false);

  /** Ko'rsatiladigan ism (sotuvchi → Identity profili). Manba: SellerStatusService. */
  protected readonly displayName = this.sellerStatus.displayName;

  /** Avatar harfi (ism yoki "G"). */
  protected readonly initial = computed(() => (this.displayName() || 'G')[0].toUpperCase());

  constructor() {
    // Kirilganda sotuvchi holatini yuklaymiz; chiqilganda tozalaymiz.
    effect(() => {
      if (this.auth.isAuthenticated()) {
        this.sellerStatus.load();
      } else {
        this.sellerStatus.reset();
      }
    });
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected logout(): void {
    this.closeMenu();
    this.auth.logout();
  }
}
