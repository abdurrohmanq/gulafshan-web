import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { ProductsApiService } from '@core/api/products-api.service';
import { ReviewsApiService } from '@core/api/reviews-api.service';
import { CartApiService } from '@core/api/cart-api.service';
import { CartStore } from '@core/cart/cart-store.service';
import { CartActionService } from '@core/cart/cart-action.service';
import { AuthService } from '@core/auth/auth.service';
import { AuthDialogService } from '@core/auth/auth-dialog.service';
import { I18nService } from '@core/i18n/i18n.service';
import { ProductDetails, ProductVariant } from '@core/api/models/product-detail.models';
import { ProductSummary } from '@core/api/models/product.models';
import { ProductSort } from '@core/api/models/product-search.models';
import { ProductReview } from '@core/api/models/review.models';
import { IconName } from '@shared/ui/icon/icon';
import { UiIcon } from '@shared/ui/icon/icon';
import { UiRating } from '@shared/ui/rating/rating';
import { UiProductCard } from '@shared/ui/product-card/product-card';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/** O'xshash/tavsiya etilgan mahsulotlar soni (har bo'lim). */
const RELATED_LIMIT = 6;

const WATERING: Record<number, string> = {
  1: 'care.watering.daily',
  2: 'care.watering.twiceWeek',
  3: 'care.watering.weekly',
  4: 'care.watering.biweekly',
  5: 'care.watering.monthly',
};
const LIGHT: Record<number, string> = {
  1: 'care.light.direct',
  2: 'care.light.partial',
  3: 'care.light.diffuse',
  4: 'care.light.shade',
};
const TOXICITY: Record<number, string> = {
  1: 'care.toxicity.safe',
  2: 'care.toxicity.mild',
  3: 'care.toxicity.toxic',
};

interface CareCard { icon: IconName; label: string; value: string }
type ProductTab = 'tavsif' | 'parvarish' | 'sharhlar';

@Component({
  selector: 'app-product-page',
  imports: [RouterLink, UiIcon, UiRating, UiProductCard, PricePipe, TranslatePipe],
  templateUrl: './product-page.html',
})
export class ProductPage {
  private readonly productsApi = inject(ProductsApiService);
  private readonly reviewsApi = inject(ReviewsApiService);
  private readonly cartApi = inject(CartApiService);
  private readonly cartStore = inject(CartStore);
  protected readonly cartAction = inject(CartActionService);
  protected readonly auth = inject(AuthService);
  protected readonly authDialog = inject(AuthDialogService);
  private readonly i18n = inject(I18nService);

  readonly slug = input.required<string>();

  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly product = signal<ProductDetails | null>(null);

  // ── O'xshash / analog mahsulotlar (scroll pastda) ──
  /** Nomiga o'xshash mahsulotlar (ES matn qidiruvi). */
  protected readonly similar = signal<ProductSummary[]>([]);
  private readonly sameCategoryRaw = signal<ProductSummary[]>([]);
  /** Shu turkumdagi boshqa mahsulotlar (joriy + "o'xshash"da chiqqanlarsiz). */
  protected readonly sameCategory = computed(() => {
    const currentId = this.product()?.id;
    const shown = new Set(this.similar().map((p) => p.id));
    return this.sameCategoryRaw()
      .filter((p) => p.id !== currentId && !shown.has(p.id))
      .slice(0, RELATED_LIMIT);
  });

  // Variant
  protected readonly selectedVariantId = signal<string | null>(null);
  protected readonly selectedVariant = computed<ProductVariant | null>(() => {
    const variants = this.product()?.variants ?? [];
    const id = this.selectedVariantId();
    return variants.find((v) => v.id === id) ?? variants.find((v) => v.isDefault) ?? variants[0] ?? null;
  });
  protected readonly activeVariants = computed(() =>
    this.product()?.variants.filter((v) => v.isActive) ?? [],
  );
  protected readonly hasMultipleVariants = computed(() => this.activeVariants().length > 1);

  // Gallery — variant tanlanganda xos rasmlar oldinda, keyin umumiy
  protected readonly displayedMedia = computed(() => {
    const all = this.product()?.media ?? [];
    const variantId = this.selectedVariantId();
    const variantSpecific = all
      .filter((m) => variantId !== null && m.variantId === variantId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const common = all
      .filter((m) => m.variantId === null)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    return [...variantSpecific, ...common];
  });
  protected readonly activeIndex = signal(0);
  protected readonly activeMedia = computed(() => this.displayedMedia()[this.activeIndex()] ?? null);

  // Quantity
  protected readonly quantity = signal(1);

  // Cart
  protected readonly adding = signal(false);
  protected readonly added = signal(false);

  // Tabs
  protected readonly activeTab = signal<ProductTab>('tavsif');

  // Care cards (reactive — changes with language)
  protected readonly careCards = computed<CareCard[]>(() => {
    const care = this.product()?.careGuide;
    if (!care) return [];
    const t = (k: string) => this.i18n.t(k);
    const cards: CareCard[] = [];
    if (care.watering && WATERING[care.watering])
      cards.push({ icon: 'drop', label: t('product.care.watering'), value: t(WATERING[care.watering]) });
    if (care.lightNeed && LIGHT[care.lightNeed])
      cards.push({ icon: 'sun', label: t('product.care.light'), value: t(LIGHT[care.lightNeed]) });
    if (care.temperatureRange)
      cards.push({ icon: 'thermometer', label: t('product.care.temperature'), value: care.temperatureRange });
    if (care.toxicity && TOXICITY[care.toxicity])
      cards.push({ icon: 'shield-check', label: t('product.care.toxicity'), value: t(TOXICITY[care.toxicity]) });
    return cards;
  });

  // Reviews
  protected readonly reviews = signal<ProductReview[]>([]);
  protected readonly reviewsLoading = signal(false);
  protected readonly reviewTotal = signal(0);

  // Review form
  protected readonly reviewRating = signal(0);
  protected readonly hoverRating = signal(0);
  protected readonly reviewComment = signal('');
  protected readonly reviewSubmitting = signal(false);
  protected readonly reviewSuccess = signal(false);
  protected readonly reviewError = signal<string | null>(null);

  protected readonly stars = [1, 2, 3, 4, 5] as const;

  constructor() {
    effect(() => this.loadProduct(this.slug()));
  }

  private loadProduct(slug: string): void {
    this.loading.set(true);
    this.notFound.set(false);
    this.product.set(null);
    this.similar.set([]);
    this.sameCategoryRaw.set([]);
    this.activeIndex.set(0);
    this.selectedVariantId.set(null);
    this.productsApi.getBySlug(slug).subscribe({
      next: (product) => {
        this.loading.set(false);
        if (!product) { this.notFound.set(true); return; }
        this.product.set(product);
        const def = product.variants.find((v) => v.isDefault) ?? product.variants[0];
        if (def) this.selectedVariantId.set(def.id);
        this.loadRelated(product);
      },
      error: () => {
        this.loading.set(false);
        this.notFound.set(true);
      },
    });
  }

  /** O'xshash (ES more_like_this) va shu turkumdagi boshqa mahsulotlarni yuklaydi. */
  private loadRelated(product: ProductDetails): void {
    // Haqiqiy o'xshashlik — nom, tavsif va kategoriya matnlari bo'yicha (backend "more_like_this").
    this.productsApi.getSimilar(product.id, RELATED_LIMIT).subscribe({
      next: (items) => this.similar.set(items.filter((p) => p.id !== product.id)),
      error: () => this.similar.set([]),
    });

    // Shu turkumdagi ommabop mahsulotlar.
    this.productsApi.search({ categoryId: product.categoryId, sort: ProductSort.Popular, pageSize: 12 }).subscribe({
      next: (result) => this.sameCategoryRaw.set(result.items.data),
      error: () => this.sameCategoryRaw.set([]),
    });
  }

  protected selectVariant(id: string): void {
    this.selectedVariantId.set(id);
    this.activeIndex.set(0);   // variant o'zgarganda galereya boshiga qaytadi
    this.quantity.set(1);
    this.added.set(false);
  }

  protected increment(): void {
    const max = this.selectedVariant()?.availableQuantity ?? 99;
    this.quantity.update((q) => Math.min(q + 1, max));
  }

  protected decrement(): void {
    this.quantity.update((q) => Math.max(1, q - 1));
  }

  protected addToCart(): void {
    if (!this.auth.isAuthenticated()) {
      this.authDialog.open();
      return;
    }
    const variantId = this.selectedVariant()?.id;
    if (!variantId) return;

    this.adding.set(true);
    this.added.set(false);
    this.cartApi.addItem(variantId, this.quantity()).subscribe({
      next: () => {
        this.adding.set(false);
        this.added.set(true);
        this.cartStore.load();
        setTimeout(() => this.added.set(false), 2500);
      },
      error: () => this.adding.set(false),
    });
  }

  protected selectTab(tab: ProductTab): void {
    this.activeTab.set(tab);
    if (tab === 'sharhlar' && this.reviews().length === 0) {
      this.loadReviews();
    }
  }

  private loadReviews(): void {
    const id = this.product()?.id;
    if (!id) return;
    this.reviewsLoading.set(true);
    this.reviewsApi.getProductReviews(id).subscribe({
      next: (result) => {
        this.reviews.set(result.data);
        this.reviewTotal.set(result.total);
        this.reviewsLoading.set(false);
      },
      error: () => this.reviewsLoading.set(false),
    });
  }

  protected submitReview(): void {
    if (!this.auth.isAuthenticated()) {
      this.authDialog.open();
      return;
    }
    if (this.reviewRating() === 0) return;
    const id = this.product()?.id;
    if (!id) return;

    this.reviewSubmitting.set(true);
    this.reviewError.set(null);
    this.reviewsApi.createReview(id, this.reviewRating(), this.reviewComment() || null).subscribe({
      next: () => {
        this.reviewSubmitting.set(false);
        this.reviewSuccess.set(true);
        this.reviewRating.set(0);
        this.reviewComment.set('');
      },
      error: (err: HttpErrorResponse) => {
        this.reviewSubmitting.set(false);
        this.reviewError.set(err.error?.detail ?? this.i18n.t('product.review.error'));
      },
    });
  }

  protected formatDate(iso: string): string {
    const d = new Date(iso);
    return `${d.getDate()}-${this.i18n.month(d.getMonth())}, ${d.getFullYear()}`;
  }

  protected tabs = [
    { key: 'tavsif' as ProductTab, labelKey: 'product.page.tab.tavsif' },
    { key: 'parvarish' as ProductTab, labelKey: 'product.page.tab.parvarish' },
    { key: 'sharhlar' as ProductTab, labelKey: 'product.page.tab.sharhlar' },
  ];
}
