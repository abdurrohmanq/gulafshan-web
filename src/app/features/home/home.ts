import { Component, DestroyRef, WritableSignal, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductsApiService } from '@core/api/products-api.service';
import { BannersApiService } from '@core/api/banners-api.service';
import { CategoriesApiService } from '@core/api/categories-api.service';
import { CartActionService } from '@core/cart/cart-action.service';
import { I18nService } from '@core/i18n/i18n.service';
import { ProductSort } from '@core/api/models/product-search.models';
import { ProductSummary } from '@core/api/models/product.models';
import { ActiveBanner } from '@core/api/models/banner.models';
import { CategoryTreeNode } from '@core/api/models/category.models';
import { UiProductCard } from '@shared/ui/product-card/product-card';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { mediumImage } from '@shared/utils/image-url';

/** Hero fon rasmlari almashish oralig'i (ms). */
const HERO_ROTATE_MS = 4500;

/**
 * Bosh sahifa — kashfiyot. Hozir: hero + "Yangi kelganlar" + "Ko'p sotilganlar" gridlari.
 * Keyingi bosqichda: kategoriya chiplari, mavsumiy hero kartalar, do'konlar qatori.
 */
@Component({
  selector: 'app-home',
  imports: [RouterLink, UiProductCard, PricePipe, TranslatePipe],
  templateUrl: './home.html',
})
export class Home {
  private readonly productsApi = inject(ProductsApiService);
  private readonly bannersApi = inject(BannersApiService);
  private readonly categoriesApi = inject(CategoriesApiService);
  private readonly i18n = inject(I18nService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly cartAction = inject(CartActionService);

  /** Bosh sahifa kategoriya qatorida ko'rsatiladigan ildiz kategoriyalar soni (qolgani "Yana"da). */
  protected readonly categoryRowLimit = 8;

  /** Ildiz (asosiy) kategoriyalar — banner ostidagi qator + "Yana" ro'yxati uchun. */
  protected readonly categories = signal<CategoryTreeNode[]>([]);

  /** Qatorda ko'rinadigan qism (birinchi N ta). */
  protected readonly visibleCategories = computed(() => this.categories().slice(0, this.categoryRowLimit));

  /** "Yana" — barcha kategoriyalar ro'yxati modali ochiqmi. */
  protected readonly allCategoriesOpen = signal(false);

  /** Kategoriya nomini joriy tilga moslab tanlaydi. */
  protected categoryName(node: CategoryTreeNode): string {
    return this.i18n.pick(node.name, node.nameRu, node.nameEn);
  }

  protected readonly featured = signal<ProductSummary[]>([]);
  protected readonly newest = signal<ProductSummary[]>([]);
  protected readonly popular = signal<ProductSummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly skeletons = Array.from({ length: 5 });

  /** Admin boshqaradigan hero bannerlari (kategoriyaga bog'langan). Bo'lsa — mahsulot rasmlari o'rniga shular. */
  protected readonly banners = signal<ActiveBanner[]>([]);

  /** Banner bo'lmasa fallback: mahsulot rasmlari (medium sifat, takrorsiz, 5 tagacha). */
  protected readonly heroImages = computed(() => {
    const urls = [...this.popular(), ...this.newest()]
      .map((p) => p.thumbnailUrl)
      .filter((url): url is string => !!url)
      .map(mediumImage);
    return [...new Set(urls)].slice(0, 5);
  });
  protected readonly heroIndex = signal(0);

  /** Almashuvchi slaydlar soni — bannerlar bo'lsa shular, aks holda mahsulot rasmlari. */
  protected readonly slideCount = computed(() =>
    this.banners().length > 0 ? this.banners().length : this.heroImages().length,
  );

  /** Indikator nuqtalari uchun indekslar. */
  protected readonly slideDots = computed(() => Array.from({ length: this.slideCount() }, (_, i) => i));

  /** Oldingi slaydga o'tish (aylanma). */
  protected prevSlide(): void {
    const count = this.slideCount();
    if (count > 1) this.heroIndex.update((i) => (i - 1 + count) % count);
  }

  /** Keyingi slaydga o'tish (aylanma). */
  protected nextSlide(): void {
    const count = this.slideCount();
    if (count > 1) this.heroIndex.update((i) => (i + 1) % count);
  }

  constructor() {
    let pending = 2;
    const done = () => {
      if (--pending === 0) this.loading.set(false);
    };
    this.loadSection(ProductSort.Newest, this.newest, done);
    // "Ko'p sotilganlar" — faqat kamida bir marta sotilgan mahsulotlar.
    this.loadSection(ProductSort.Popular, this.popular, done, true);

    // Asosiy kategoriyalar qatori (banner ostida). Endpoint faqat faol kategoriyalarni tartib bilan qaytaradi.
    this.categoriesApi.getTree().subscribe({
      next: (tree) => this.categories.set(tree),
      error: () => this.categories.set([]),
    });

    // Admin bannerlarini yuklaymiz (bosh sahifa hero).
    this.bannersApi.getActive().subscribe({
      next: (banners) => {
        this.banners.set(banners);
        this.heroIndex.set(0);
      },
      error: () => this.banners.set([]),
    });

    // Hero slaydlarini avtomatik aylantirib turish.
    const timer = setInterval(() => {
      const count = this.slideCount();
      if (count > 1) this.heroIndex.update((i) => (i + 1) % count);
    }, HERO_ROTATE_MS);
    this.destroyRef.onDestroy(() => clearInterval(timer));

    // Admin tanlagan "tavsiya etilamiz" — bo'lsa hero o'ng ustunida ko'rsatiladi (2 ta).
    this.productsApi.search({ featuredOnly: true, sort: ProductSort.Popular, pageSize: 2 }).subscribe({
      next: (result) => this.featured.set(result.items.data),
      error: () => this.featured.set([]),
    });
  }

  private loadSection(
    sort: ProductSort,
    target: WritableSignal<ProductSummary[]>,
    done: () => void,
    soldOnly = false,
  ): void {
    this.productsApi.search({ sort, pageSize: 10, soldOnly }).subscribe({
      next: (result) => {
        target.set(result.items.data);
        done();
      },
      error: () => {
        target.set([]);
        done();
      },
    });
  }
}
