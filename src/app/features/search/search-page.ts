import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { CategoriesApiService } from '@core/api/categories-api.service';
import { CategoryAttribute, CategoryTreeNode } from '@core/api/models/category.models';
import { FacetBucket, ProductFacets, ProductSort } from '@core/api/models/product-search.models';
import { ProductSummary } from '@core/api/models/product.models';
import { ProductsApiService } from '@core/api/products-api.service';
import { CartActionService } from '@core/cart/cart-action.service';
import { WishlistStore } from '@core/wishlist/wishlist-store.service';
import { I18nService } from '@core/i18n/i18n.service';
import { UiIcon } from '@shared/ui/icon/icon';
import { UiProductCard } from '@shared/ui/product-card/product-card';
import { ClickOutsideDirective } from '@shared/directives/click-outside.directive';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

@Component({
  selector: 'app-search-page',
  imports: [NgTemplateOutlet, UiProductCard, UiIcon, PricePipe, TranslatePipe, ClickOutsideDirective],
  templateUrl: './search-page.html',
})
export class SearchPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productsApi = inject(ProductsApiService);
  private readonly categoriesApi = inject(CategoriesApiService);
  protected readonly cartAction = inject(CartActionService);
  protected readonly wishlist = inject(WishlistStore);
  private readonly i18n = inject(I18nService);

  protected readonly ProductSort = ProductSort;

  protected readonly sortOptions: { value: ProductSort; labelKey: string }[] = [
    { value: ProductSort.Relevance, labelKey: 'search.sort.relevance' },
    { value: ProductSort.PriceAsc, labelKey: 'search.sort.priceAsc' },
    { value: ProductSort.PriceDesc, labelKey: 'search.sort.priceDesc' },
    { value: ProductSort.RatingDesc, labelKey: 'search.sort.rating' },
    { value: ProductSort.Newest, labelKey: 'search.sort.newest' },
  ];

  // Ichki facet (parvarish darajasi / yorug'lik) — ES kaliti → i18n kaliti. Tilга qarab tarjima qilinadi.
  private readonly difficultyKeys: Record<string, string> = {
    Beginner: 'care.difficulty.beginner',
    Intermediate: 'care.difficulty.medium',
    Expert: 'care.difficulty.experienced',
  };

  private readonly lightKeys: Record<string, string> = {
    FullSun: 'care.light.direct',
    PartialShade: 'care.light.partial',
    IndirectLight: 'care.light.diffuse',
    LowLight: 'care.light.shade',
  };

  /** Parvarish darajasi qiymatini joriy tilga tarjima qiladi (facet + chip). */
  protected difficultyLabel(key: string): string {
    const i18nKey = this.difficultyKeys[key];
    return i18nKey ? this.i18n.t(i18nKey) : key;
  }

  /** Yorug'lik qiymatini joriy tilga tarjima qiladi (facet + chip). */
  protected lightLabel(key: string): string {
    const i18nKey = this.lightKeys[key];
    return i18nKey ? this.i18n.t(i18nKey) : key;
  }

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

  /** Dinamik atribut filtrlari: slug → tanlangan qiymatlar (URL'da `a_{slug}=v1,v2`). */
  protected readonly selectedAttributes = signal<Record<string, string[]>>({});

  /** Tanlangan kategoriya atributlari (merosli, faqat filtrlanadigan) — label va tartib uchun. */
  private readonly categoryAttributes = signal<Map<string, CategoryAttribute>>(new Map());
  private attributesLoadedFor: string | null = null;

  // Narx: alohida local holat, Apply tugmasida URL ga yoziladi
  protected readonly filterPriceFrom = signal('');
  protected readonly filterPriceTo = signal('');

  // Kategoriya daraxti (id → node) — signal, chunki getTree async keladi (kech kelsa ham re-render bo'lsin).
  private readonly categoryIndex = signal<Map<string, CategoryTreeNode>>(new Map());

  /** Qidiruv matni kiritilganda debounce bilan URL/natijalarni yangilash uchun oqim. */
  private readonly queryInput$ = new Subject<string>();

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
    ].filter(v => v !== null).length + Object.keys(this.selectedAttributes()).length,
  );

  /**
   * Dinamik atribut filtr bo'limlari — ES facet'laridan (joriy natijadagi slug → qiymat+son).
   * Label/tartib tanlangan kategoriya atributlaridan (merosli); topilmasa slug'dan.
   */
  protected readonly attributeFacets = computed(() => {
    const buckets = this.facets()?.attributes ?? {};
    const meta = this.categoryAttributes();
    return Object.entries(buckets)
      .filter(([, values]) => values.length > 0)
      .map(([slug, values]) => {
        const attr = meta.get(slug);
        return {
          slug,
          label: attr?.name ?? this.humanizeSlug(slug),
          sortOrder: attr?.sortOrder ?? 999,
          values,
        };
      })
      .sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
  });

  /** Chip qatori uchun: tanlangan atribut qiymatlari tekislangan ro'yxati. */
  protected readonly selectedAttributeChips = computed(() =>
    Object.entries(this.selectedAttributes()).flatMap(([slug, values]) =>
      values.map(value => ({ slug, value }))),
  );

  protected readonly sortLabel = computed(
    () => this.sortOptions.find(o => o.value === this.sortBy())?.labelKey ?? 'search.sort.relevance',
  );

  constructor() {
    this.categoriesApi.getTree().subscribe({ next: tree => this.categoryIndex.set(this.flattenTree(tree)) });

    // Qidiruv input'i — matn signal darhol yangilanadi (responsive UI), URL/so'rov debounce bilan.
    this.queryInput$
      .pipe(debounceTime(400), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe(text => {
        this.currentPage = 1;
        this.nav({ q: text.trim() || null });
      });

    this.route.queryParams.subscribe(params => {
      this.queryText.set(params['q'] ?? '');
      this.selectedCategoryId.set(params['categoryId'] ?? null);
      this.filterPriceFrom.set(params['minPrice'] ?? '');
      this.filterPriceTo.set(params['maxPrice'] ?? '');
      this.selectedDifficulty.set(params['difficulty'] ?? null);
      this.selectedLightNeed.set(params['lightNeed'] ?? null);
      this.minRating.set(params['minRating'] ? +params['minRating'] : null);
      this.sortBy.set((params['sort'] ? +params['sort'] : ProductSort.Relevance) as ProductSort);
      this.selectedAttributes.set(this.parseAttributeParams(params));
      this.loadCategoryAttributes(params['categoryId'] ?? null);
      this.currentPage = 1;
      this.doSearch(false);
    });
  }

  /** URL'dagi `a_{slug}=v1,v2` paramlarini slug → qiymatlar lug'atiga aylantiradi. */
  private parseAttributeParams(params: Record<string, string>): Record<string, string[]> {
    const result: Record<string, string[]> = {};
    for (const [key, raw] of Object.entries(params)) {
      if (!key.startsWith('a_') || !raw) continue;
      const values = String(raw).split(',').filter(Boolean);
      if (values.length > 0) result[key.slice(2)] = values;
    }
    return result;
  }

  /** Tanlangan kategoriya (merosli) atributlarini label/tartib uchun yuklaydi — bir marta har kategoriya uchun. */
  private loadCategoryAttributes(categoryId: string | null): void {
    if (categoryId === this.attributesLoadedFor) return;
    this.attributesLoadedFor = categoryId;

    if (!categoryId) {
      this.categoryAttributes.set(new Map());
      return;
    }
    this.categoriesApi.getAttributes(categoryId).subscribe({
      next: attrs => this.categoryAttributes.set(
        new Map(attrs.filter(a => a.isFilterable).map(a => [a.slug, a]))),
      error: () => this.categoryAttributes.set(new Map()),
    });
  }

  /** Atribut nomi — kategoriya atributidan, bo'lmasa slug'dan. Chip va sarlavhalar uchun. */
  protected attributeLabel(slug: string): string {
    return this.categoryAttributes().get(slug)?.name ?? this.humanizeSlug(slug);
  }

  /**
   * Atribut nomini joriy tilga tarjima qiladi (`attr.n.<slug>`); topilmasa xom nomga (o'zbekcha) qaytadi.
   * Atribut nomlari/qiymatlari DB'da faqat o'zbekcha saqlanadi, shuning uchun uz uchun fallback yetarli.
   */
  protected attrName(slug: string): string {
    const key = 'attr.n.' + slug;
    const translated = this.i18n.t(key);
    return translated === key ? this.attributeLabel(slug) : translated;
  }

  /** Atribut qiymatini tarjima qiladi (`attr.v.<value>`); topilmasa xom qiymatga qaytadi. */
  protected attrValue(value: string): string {
    const key = 'attr.v.' + value;
    const translated = this.i18n.t(key);
    return translated === key ? value : translated;
  }

  private humanizeSlug(slug: string): string {
    const text = slug.replace(/[-_]+/g, ' ').trim();
    return text ? text[0].toUpperCase() + text.slice(1) : slug;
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
    for (const [slug, values] of Object.entries(this.selectedAttributes())) {
      p[`a_${slug}`] = values.join(',');
    }
    return { ...p, ...overrides };
  }

  /** Barcha tanlangan atribut paramlarini o'chiruvchi overrides (kategoriya o'zgarganda eski atributlar qolmasin). */
  private clearedAttributeParams(): Record<string, null> {
    const cleared: Record<string, null> = {};
    for (const slug of Object.keys(this.selectedAttributes())) cleared[`a_${slug}`] = null;
    return cleared;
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
        attributes: this.selectedAttributes(),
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
    // Kategoriya o'zgarsa/tozalansa uning atribut filtrlarini ham tozalaymiz.
    this.nav({
      ...this.clearedAttributeParams(),
      categoryId: this.selectedCategoryId() === id ? null : id,
    });
  }

  protected isAttributeSelected(slug: string, value: string): boolean {
    return this.selectedAttributes()[slug]?.includes(value) ?? false;
  }

  /** Atribut qiymatini tanlash/bekor qilish (multi-select: bir slug ichida OR). */
  protected toggleAttribute(slug: string, value: string): void {
    const current = this.selectedAttributes()[slug] ?? [];
    const next = current.includes(value)
      ? current.filter(v => v !== value)
      : [...current, value];
    this.nav({ [`a_${slug}`]: next.length > 0 ? next.join(',') : null });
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

  /** Qidiruv input'iga yozilganda — matn darhol ko'rinadi, so'rov debounce bilan yuboriladi. */
  protected onQueryInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.queryText.set(value);
    this.queryInput$.next(value);
  }

  /** Enter bosilganda — debounce'ni kutmasdan darhol qidiradi. */
  protected submitQuery(): void {
    this.currentPage = 1;
    this.nav();
  }

  protected clearQuery(): void {
    this.queryText.set('');
    this.currentPage = 1;
    this.nav({ q: null });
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
