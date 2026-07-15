import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ProductsApiService } from '@core/api/products-api.service';
import { ProductSummary } from '@core/api/models/product.models';
import { CartActionService } from '@core/cart/cart-action.service';
import { WishlistStore } from '@core/wishlist/wishlist-store.service';
import { UiProductCard } from '@shared/ui/product-card/product-card';
import { UiIcon } from '@shared/ui/icon/icon';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/**
 * Sevimlilar sahifasi `/favorites` — mijozning wishlist mahsulotlari.
 * Id'lar WishlistStore'dan, to'liq kartochkalar ES qidiruvidan (ids filtri) keladi.
 * Kartochkadan yurakcha bosilganda mahsulot ro'yxatdan reaktiv chiqadi.
 */
@Component({
  selector: 'app-wishlist-page',
  imports: [RouterLink, UiProductCard, UiIcon, TranslatePipe],
  templateUrl: './wishlist-page.html',
})
export class WishlistPage {
  private readonly productsApi = inject(ProductsApiService);
  protected readonly wishlist = inject(WishlistStore);
  protected readonly cartAction = inject(CartActionService);

  private readonly products = signal<ProductSummary[]>([]);
  protected readonly loading = signal(false);

  /** Sevimlilarda hali turgan mahsulotlar (olib tashlanganda reaktiv yo'qoladi). */
  protected readonly displayed = computed(() =>
    this.products().filter((p) => this.wishlist.has(p.id)),
  );

  constructor() {
    // Id'lar yuklanganda yoki yangi mahsulot qo'shilganda yetishmagan kartochkalarni oladi.
    effect(() => {
      const ids = [...this.wishlist.ids()];
      const known = new Set(this.products().map((p) => p.id));
      const missing = ids.filter((id) => !known.has(id));
      if (missing.length > 0) this.fetch(ids);
    });
  }

  private fetch(ids: string[]): void {
    this.loading.set(true);
    this.productsApi.search({ ids, pageSize: 100 }).subscribe({
      next: (result) => {
        this.products.set(result.items.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
