import { Component, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime } from 'rxjs';
import { SellerStatusService } from '@core/seller/seller-status.service';
import { I18nService } from '@core/i18n/i18n.service';
import { ProductsApiService } from '@core/api/products-api.service';
import { ProductListItem } from '@core/api/models/product.models';
import { UiButton } from '@shared/ui/button/button';
import { UiIcon } from '@shared/ui/icon/icon';
import { UiPaginator } from '@shared/ui/paginator/paginator';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

const PAGE_SIZE = 12;

/**
 * Sotuvchi mahsulotlari ro'yxati: server qidiruv (nom `contains` + narx oralig'i) + pagination
 * + amallar (tahrirlash, media, o'chirish). Dizayn: seller-panel-ui.jsx (Mahsulotlar).
 */
@Component({
  selector: 'app-seller-products',
  imports: [RouterLink, UiButton, UiIcon, UiPaginator, PricePipe, TranslatePipe],
  templateUrl: './seller-products.html',
})
export class SellerProducts {
  private readonly sellerStatus = inject(SellerStatusService);
  private readonly productsApi = inject(ProductsApiService);
  private readonly i18n = inject(I18nService);

  protected readonly products = signal<ProductListItem[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(true);
  protected readonly deletingId = signal<string | null>(null);

  protected readonly search = signal('');
  protected readonly minPrice = signal<number | null>(null);
  protected readonly maxPrice = signal<number | null>(null);
  protected readonly page = signal(1);
  protected readonly pageSize = PAGE_SIZE;

  private storeId: string | null = null;
  private readonly criteria$ = new Subject<void>();

  constructor() {
    // Qidiruv/narx o'zgarsa — debounce bilan serverga.
    this.criteria$.pipe(debounceTime(350), takeUntilDestroyed()).subscribe(() => this.fetch());

    this.sellerStatus.load();
    effect(() => {
      const storeId = this.sellerStatus.status()?.storeId;
      if (storeId && storeId !== this.storeId) {
        this.storeId = storeId;
        this.fetch();
      }
    });
  }

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    this.page.set(1);
    this.criteria$.next();
  }

  protected onMinPrice(event: Event): void {
    this.minPrice.set(this.parseNumber(event));
    this.page.set(1);
    this.criteria$.next();
  }

  protected onMaxPrice(event: Event): void {
    this.maxPrice.set(this.parseNumber(event));
    this.page.set(1);
    this.criteria$.next();
  }

  protected onPage(page: number): void {
    this.page.set(page);
    this.fetch();
  }

  protected delete(product: ProductListItem): void {
    if (!confirm(this.i18n.t('sellerProducts.deleteConfirm', { name: product.name }))) return;

    this.deletingId.set(product.id);
    this.productsApi.delete(product.id).subscribe({
      next: () => {
        this.deletingId.set(null);
        // Sahifadagi oxirgi element o'chsa, oldingi sahifaga qaytamiz.
        if (this.products().length === 1 && this.page() > 1) this.page.update((p) => p - 1);
        this.fetch();
      },
      error: () => this.deletingId.set(null),
    });
  }

  private parseNumber(event: Event): number | null {
    const value = (event.target as HTMLInputElement).value.trim();
    if (value === '') return null;
    const num = Number(value);
    return Number.isNaN(num) ? null : num;
  }

  private fetch(): void {
    if (!this.storeId) return;
    this.loading.set(true);
    this.productsApi
      .listByStore({
        storeId: this.storeId,
        search: this.search(),
        minPrice: this.minPrice(),
        maxPrice: this.maxPrice(),
        page: this.page(),
        pageSize: this.pageSize,
      })
      .subscribe({
        next: (result) => {
          this.products.set(result.data);
          this.total.set(result.total);
          this.loading.set(false);
        },
        error: () => {
          this.products.set([]);
          this.total.set(0);
          this.loading.set(false);
        },
      });
  }
}
