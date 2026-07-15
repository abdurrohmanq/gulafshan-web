import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductSort } from '@core/api/models/product-search.models';
import { ProductSummary } from '@core/api/models/product.models';
import { StoreModel } from '@core/api/models/store.models';
import { ProductsApiService } from '@core/api/products-api.service';
import { StoresApiService } from '@core/api/stores-api.service';
import { CartActionService } from '@core/cart/cart-action.service';
import { WishlistStore } from '@core/wishlist/wishlist-store.service';
import { UiIcon } from '@shared/ui/icon/icon';
import { UiProductCard } from '@shared/ui/product-card/product-card';
import { UiRating } from '@shared/ui/rating/rating';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

interface CategoryChip {
  id: string;
  name: string;
  count: number;
}

interface SortOption {
  value: ProductSort;
  labelKey: string;
}

const SORT_OPTIONS: readonly SortOption[] = [
  { value: ProductSort.Popular, labelKey: 'store.sort.popular' },
  { value: ProductSort.Newest, labelKey: 'store.sort.newest' },
  { value: ProductSort.PriceAsc, labelKey: 'store.sort.priceAsc' },
  { value: ProductSort.PriceDesc, labelKey: 'store.sort.priceDesc' },
  { value: ProductSort.RatingDesc, labelKey: 'store.sort.rating' },
];

/** Meta yuklash uchun bir martalik so'rov hajmi (chip + agregat reyting uchun). */
const META_PAGE_SIZE = 100;
/** Grid uchun bir sahifada ko'rsatiladigan mahsulotlar. */
const GRID_PAGE_SIZE = 48;

/**
 * Ommaviy do'kon sahifasi `/store/:slug` — xaridorlar ko'radi.
 * Header (banner + logo + meta), kategoriya chiplari + saralash, mahsulotlar grid.
 * Manba: GetStores (slug filtri) + Products search (storeId). Dizayn: seller-store-page.jsx.
 */
@Component({
  selector: 'app-store-page',
  imports: [RouterLink, UiIcon, UiProductCard, UiRating, TranslatePipe],
  templateUrl: './store-page.html',
})
export class StorePage {
  private readonly storesApi = inject(StoresApiService);
  private readonly productsApi = inject(ProductsApiService);
  protected readonly cartAction = inject(CartActionService);
  protected readonly wishlist = inject(WishlistStore);

  /** Route param (`withComponentInputBinding`). */
  readonly slug = input.required<string>();

  protected readonly store = signal<StoreModel | null>(null);
  protected readonly storeLoading = signal(true);
  protected readonly notFound = signal(false);

  protected readonly products = signal<ProductSummary[]>([]);
  protected readonly productsLoading = signal(true);

  protected readonly productCount = signal(0);
  protected readonly rating = signal(0);
  protected readonly reviewCount = signal(0);
  protected readonly categoryChips = signal<CategoryChip[]>([]);

  protected readonly activeCategoryId = signal<string | null>(null);
  protected readonly sort = signal<ProductSort>(ProductSort.Popular);
  protected readonly aboutExpanded = signal(false);

  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly skeletons = Array.from({ length: 8 });

  /** Logo bo'lmaganda ko'rsatiladigan harf. */
  protected readonly initial = computed(() => (this.store()?.name ?? 'G')[0].toUpperCase());

  /** "Sotuvchiga yozish" — chat endpoint yo'q, telefon orqali bog'lanish. */
  protected readonly contactHref = computed(() => {
    const phone = this.store()?.phoneNumber;
    return phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : null;
  });

  protected readonly aboutText = computed(() => {
    const s = this.store();
    return s?.about?.trim() || s?.description?.trim() || '';
  });

  constructor() {
    // Slug o'zgarsa — do'konni qayta yuklaymiz.
    effect(() => this.loadStore(this.slug()));

    // Do'kon ma'lum bo'lgach — bir marta meta (chip + agregat reyting).
    effect(() => {
      const store = this.store();
      if (store) this.loadMeta(store.id);
    });

    // Do'kon / kategoriya / saralash o'zgarsa — gridni yangilaymiz.
    effect(() => {
      const store = this.store();
      const categoryId = this.activeCategoryId();
      const sort = this.sort();
      if (store) this.loadProducts(store.id, categoryId, sort);
    });
  }

  protected selectCategory(categoryId: string | null): void {
    this.activeCategoryId.set(categoryId);
  }

  protected onSortChange(value: string): void {
    this.sort.set(Number(value) as ProductSort);
  }

  protected toggleAbout(): void {
    this.aboutExpanded.update((v) => !v);
  }

  private loadStore(slug: string): void {
    this.storeLoading.set(true);
    this.notFound.set(false);
    this.storesApi.getBySlug(slug).subscribe({
      next: (store) => {
        this.store.set(store);
        this.notFound.set(store === null);
        this.storeLoading.set(false);
      },
      error: () => {
        this.store.set(null);
        this.notFound.set(true);
        this.storeLoading.set(false);
      },
    });
  }

  private loadMeta(storeId: string): void {
    this.productsApi
      .search({ storeId, pageSize: META_PAGE_SIZE, sort: ProductSort.Popular })
      .subscribe({
        next: (result) => {
          this.productCount.set(result.items.total);

          const nameById = new Map<string, string>();
          for (const product of result.items.data) {
            nameById.set(product.categoryId, product.categoryName);
          }
          this.categoryChips.set(
            result.facets.categories
              .map((bucket) => ({
                id: bucket.key,
                name: nameById.get(bucket.key) ?? '',
                count: bucket.count,
              }))
              .filter((chip) => chip.name),
          );

          let reviews = 0;
          let weighted = 0;
          for (const product of result.items.data) {
            reviews += product.reviewCount;
            weighted += product.averageRating * product.reviewCount;
          }
          this.reviewCount.set(reviews);
          this.rating.set(reviews > 0 ? weighted / reviews : 0);
        },
        error: () => {
          this.categoryChips.set([]);
        },
      });
  }

  private loadProducts(storeId: string, categoryId: string | null, sort: ProductSort): void {
    this.productsLoading.set(true);
    this.productsApi
      .search({ storeId, categoryId, sort, pageSize: GRID_PAGE_SIZE })
      .subscribe({
        next: (result) => {
          this.products.set(result.items.data);
          this.productsLoading.set(false);
        },
        error: () => {
          this.products.set([]);
          this.productsLoading.set(false);
        },
      });
  }
}
