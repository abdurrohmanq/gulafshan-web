import { Injectable, inject } from '@angular/core';
import { AuthService } from '@core/auth/auth.service';
import { AuthDialogService } from '@core/auth/auth-dialog.service';
import { CartStore } from './cart-store.service';
import { ProductSummary } from '@core/api/models/product.models';

/**
 * Kartochkadan savatga qo'shish amali — auth tekshirish + default variantni qo'shish.
 * Home, search, store kartochkalari shu yagona xizmatdan foydalanadi (DRY).
 */
@Injectable({ providedIn: 'root' })
export class CartActionService {
  private readonly auth = inject(AuthService);
  private readonly authDialog = inject(AuthDialogService);
  private readonly cart = inject(CartStore);

  /** Mahsulot kartochkasi `cartAdd` chiqishi uchun ishlovchi. */
  addToCart(product: ProductSummary): void {
    if (!this.auth.isAuthenticated()) {
      this.authDialog.open();
      return;
    }
    if (product.defaultVariantId) {
      this.cart.add(product.defaultVariantId);
    }
  }
}
