import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CategoriesApiService } from '@core/api/categories-api.service';
import { CategoryTreeNode } from '@core/api/models/category.models';
import { FacetBucket, ProductFacets, ProductSort } from '@core/api/models/product-search.models';
import { ProductSummary } from '@core/api/models/product.models';
import { ProductsApiService } from '@core/api/products-api.service';
import { CartActionService } from '@core/cart/cart-action.service';
import { I18nService } from '@core/i18n/i18n.service';
import { UiIcon } from '@shared/ui/icon/icon';
import { UiProductCard } from '@shared/ui/product-card/product-card';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

@Component({
  selector: 'app-search-page',
  imports: [NgTemplateOutlet, UiProductCard, UiIcon, PricePipe, TranslatePipe],
  templateUrl: './search-page.html',
})
export class SearchPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productsApi = inject(ProductsApiService);
  private readonly categoriesApi = inject(CategoriesApiService);
  protected readonly cartAction = inject(CartActionService);
  private readonly i18n = inject(I18nService);

  protected readonly ProductSort = ProductSort;

  protected readonly sortOptions: { value: ProductSort; labelKey: string }[] = [
    { value: ProductSort.Relevance, labelKey: 'search.sort.relevance' },
    { value: ProductSort.PriceAsc, labelKey: 'search.sort.priceAsc' },
    { value: ProductSort.PriceDesc, labelKey: 'search.sort.priceDesc' },
    { value: ProductSort.RatingDesc, labelKey: 'search.sort.rating' },
    { value: ProductSort.Newest, labelKey: 'search.sort.newest' },
  ];

  protected readonly difficultyLabels: { [k: string]: string | undefined } = {
    Beginner: 'Oson',
    Intermediate: "O'rtacha",
    Expert: 'Tajribali',
  };

  protected readonly lightLabels: { [k: string]: string | undefined } = {
    FullSun: "To'g'ri quyosh",
    PartialShade: 'Yarim soya',
    IndirectLight: "Tarqoq yorug'lik",
    LowLight: "Soya / kam yorug'lik",
  };

  // ─── UI holat ───────────────────────────────────────────────
  protected readonly loading = signal(false);
  protected readonly sortOpen = signal(false);
  protected readonly mobileFilterOpen = signal(false);

  // ─── Natijalar ──────────────────────────────────────────────
  protected readonly results = signal<ProductSummary[]>([]);
  protected readonly facets = signal<ProductFacets | null>(null);
  protected readonly total = signal(0);
  private currentPage = 1;
  private readonly PAGE_SIZE = 12;

  // ─── Filtr signallari (URL bilan sync) ──────────────────────
  protected readonly queryText = signal('');
  protected readonly selectedCategoryId = signal<string | null>(null);
  protected readonly selectedDifficulty = signal<string | null>(null);
  protected readonly selectedLightNeed = signal<string | null>(null);
  protected readonly minRating = signal<number | null>(null);
  protected readonly sortBy = signal<ProductSort>(ProductSort.Relevance);

  // Narx: alohida local holat, Apply tugmasida URL ga yoziladi
  protected readonly filterPriceFrom = signal('');
  protected readonly filterPriceTo = signal('');

  // Kategoriya daraxti (id → node) — signal, chunki getTree async keladi (kech kelsa ham re-render bo'lsin).
  private readonly categoryIndex = signal<Map<string, CategoryTreeNode>>(new Map());

  // ─── Computed ───────────────────────────────────────────────
  protected readonly hasNextPage = computed(() => this.currentPage * this.PAGE_SIZE < this.total());

  protected readonly activeFilterCount = computed(() =>
    [
      this.selectedCategoryId(),
      this.filterPriceFrom() || null,
      this.filterPriceTo() || null,
      this.selectedDifficulty(),
      this.selectedLightNeed(),
      this.minRating(),
    ].filter(v => v !== null).length,
  );

  protected readonly sortLabel = computed(
    () => this.sortOptions.find(o => o.value === this.sortBy())?.labelKey ?? 'search.sort.relevance',
  );

  constructor() {
    this.categoriesApi.getTree().subscribe({ next: tree => this.categoryIndex.set(this.flattenTree(tree)) });

    this.route.queryParams.subscribe(params => {
      this.queryText.set(params['q'] ?? '');
      this.selectedCategoryId.set(params['categoryId'] ?? null);
      this.filterPriceFrom.set(params['minPrice'] ?? '');
      this.filterPriceTo.set(params['maxPrice'] ?? '');
      this.selectedDifficulty.set(params['difficulty'] ?? null);
      this.selectedLightNeed.set(params['lightNeed'] ?? null);
      this.minRating.set(params['minRating'] ? +params['minRating'] : null);
      this.sortBy.set((params['sort'] ? +params['sort'] : ProductSort.Relevance) as ProductSort);
      this.currentPage = 1;
      this.doSearch(false);
    });
  }

  private flattenTree(
    nodes: CategoryTreeNode[],
    map = new Map<string, CategoryTreeNode>(),
  ): Map<string, CategoryTreeNode> {
    for (const n of nodes) {
      map.set(n.id, n);
      if (n.children.length) this.flattenTree(n.children, map);
    }
    return map;
  }

  /** Kategoriya nomi — joriy tilda (ru/en bo'sh bo'lsa o'zbekchaga qaytadi). Topilmasa — id. */
  protected categoryName(id: string): string {
    const node = this.categoryIndex().get(id);
    if (!node) return id;
    switch (this.i18n.lang()) {
      case 'ru': return node.nameRu || node.name;
      case 'en': return node.nameEn || node.name;
      default: return node.name;
    }
  }

  private buildParams(overrides: Record<string, string | number | null> = {}): Record<string, unknown> {
    const p: Record<string, unknown> = {};
    if (this.queryText()) p['q'] = this.queryText();
    p['categoryId'] = this.selectedCategoryId() ?? null;
    p['minPrice'] = this.filterPriceFrom() || null;
    p['maxPrice'] = this.filterPriceTo() || null;
    p['difficulty'] = this.selectedDifficulty() ?? null;
    p['lightNeed'] = this.selectedLightNeed() ?? null;
    p['minRating'] = this.minRating() ?? null;
    p['sort'] = this.sortBy() !== ProductSort.Relevance ? this.sortBy() : null;
    return { ...p, ...overrides };
  }

  private nav(overrides: Record<string, string | number | null> = {}): void {
    void this.router.navigate(['/search'], { queryParams: this.buildParams(overrides) });
  }

  private doSearch(append: boolean): void {
    this.loading.set(true);
    this.productsApi
      .search({
        text: this.queryText() || null,
        categoryId: this.selectedCategoryId(),
        minPrice: this.filterPriceFrom() ? +this.filterPriceFrom() : null,
        maxPrice: this.filterPriceTo() ? +this.filterPriceTo() : null,
        difficulty: this.selectedDifficulty(),
        lightNeed: this.selectedLightNeed(),
        minRating: this.minRating(),
        sort: this.sortBy(),
        page: this.currentPage,
        pageSize: this.PAGE_SIZE,
      })
      .subscribe({
        next: result => {
          this.results.update(prev =>
            append ? [...prev, ...result.items.data] : result.items.data,
          );
          this.total.set(result.items.total);
          this.facets.set(result.facets);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected toggleCategory(id: string): void {
    this.nav({ categoryId: this.selectedCategoryId() === id ? null : id });
  }

  protected toggleDifficulty(key: string): void {
    this.nav({ difficulty: this.selectedDifficulty() === key ? null : key });
  }

  protected toggleLightNeed(key: string): void {
    this.nav({ lightNeed: this.selectedLightNeed() === key ? null : key });
  }

  protected setMinRating(rating: number | null): void {
    this.nav({ minRating: rating });
  }

  protected setSort(value: ProductSort): void {
    this.sortOpen.set(false);
    this.nav({ sort: value !== ProductSort.Relevance ? value : null });
  }

  protected applyPrice(): void {
    this.nav({ minPrice: this.filterPriceFrom() || null, maxPrice: this.filterPriceTo() || null });
  }

  protected clearFilters(): void {
    void this.router.navigate(['/search'], {
      queryParams: this.queryText() ? { q: this.queryText() } : {},
    });
  }

  protected loadMore(): void {
    this.currentPage++;
    this.doSearch(true);
  }
}
