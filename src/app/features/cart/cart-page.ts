import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '@core/auth/auth.service';
import { CartStore } from '@core/cart/cart-store.service';
import { CartItem } from '@core/api/models/cart.models';

import { UiIcon } from '@shared/ui/icon/icon';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/**
 * Savat sahifasi `/cart` — do'kon bo'yicha guruhlangan qatorlar + buyurtma xulosasi.
 * Dizayn: design_handoff/cart-page.jsx (CartDesktop / CartMobile).
 */
@Component({
  selector: 'app-cart-page',
  imports: [RouterLink, UiIcon, PricePipe, TranslatePipe],
  templateUrl: './cart-page.html',
})
export class CartPage {
  protected readonly auth = inject(AuthService);
  protected readonly cart = inject(CartStore);
  private readonly router = inject(Router);

  protected readonly itemCount = this.cart.count;
  protected readonly isLoading = computed(() => this.cart.loading() && !this.cart.loaded());

  constructor() {
    if (this.auth.isAuthenticated()) {
      this.cart.load();
    }
  }

  protected increment(item: CartItem): void {
    if (item.quantity >= item.availableQuantity) return;
    this.cart.setQuantity(item.productVariantId, item.quantity + 1);
  }

  protected decrement(item: CartItem): void {
    this.cart.setQuantity(item.productVariantId, item.quantity - 1);
  }

  protected remove(item: CartItem): void {
    this.cart.remove(item.productVariantId);
  }

  /** Stok kam qolganini ko'rsatish kerakmi (dizayn: "Oxirgi N ta"). */
  protected isLowStock(item: CartItem): boolean {
    return item.isAvailable && item.availableQuantity > 0 && item.availableQuantity <= 3;
  }

  protected checkout(): void {
    void this.router.navigate(['/checkout']);
  }
}
