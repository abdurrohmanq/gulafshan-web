import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductsApiService } from '@core/api/products-api.service';
import { ProductListItem } from '@core/api/models/product.models';
import { UiPaginator } from '@shared/ui/paginator/paginator';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { I18nService } from '@core/i18n/i18n.service';

const PAGE_SIZE = 12;

/** Admin — barcha mahsulotlar: qidiruv (nom contains, server) + pagination + o'chirish. */
@Component({
  selector: 'app-admin-products',
  imports: [RouterLink, UiPaginator, PricePipe, TranslatePipe],
  templateUrl: './admin-products.html',
})
export class AdminProducts {
  private readonly api = inject(ProductsApiService);
  private readonly i18n = inject(I18nService);

  protected readonly pageSize = PAGE_SIZE;
  protected readonly items = signal<ProductListItem[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(true);
  protected readonly page = signal(1);
  protected readonly search = signal('');
  protected readonly deletingId = signal<string | null>(null);
  protected readonly featuringId = signal<string | null>(null);

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.fetch();
  }

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.page.set(1);
      this.fetch();
    }, 350);
  }

  protected onPage(page: number): void {
    this.page.set(page);
    this.fetch();
  }

  protected delete(product: ProductListItem): void {
    if (!confirm(this.i18n.t('sellerProducts.deleteConfirm', { name: product.name }))) return;
    this.deletingId.set(product.id);
    this.api.delete(product.id).subscribe({
      next: () => {
        this.deletingId.set(null);
        if (this.items().length === 1 && this.page() > 1) this.page.update((p) => p - 1);
        this.fetch();
      },
      error: () => this.deletingId.set(null),
    });
  }

  /** "Tavsiya etilamiz" belgisini almashtiradi — bosh sahifaga chiqishni boshqaradi. */
  protected toggleFeatured(product: ProductListItem): void {
    const next = !product.isFeatured;
    this.featuringId.set(product.id);
    this.api.setFeatured(product.id, next).subscribe({
      next: () => {
        this.items.update((list) =>
          list.map((item) => (item.id === product.id ? { ...item, isFeatured: next } : item)),
        );
        this.featuringId.set(null);
      },
      error: () => this.featuringId.set(null),
    });
  }

  private fetch(): void {
    this.loading.set(true);
    this.api.listAll(this.search(), this.page(), this.pageSize).subscribe({
      next: (result) => {
        this.items.set(result.data);
        this.total.set(result.total);
        this.loading.set(false);
      },
      error: () => {
        this.items.set([]);
        this.total.set(0);
        this.loading.set(false);
      },
    });
  }
}
