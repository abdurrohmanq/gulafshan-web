import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductsApiService } from '@core/api/products-api.service';
import { BannersApiService } from '@core/api/banners-api.service';
import { CategoriesApiService } from '@core/api/categories-api.service';
import { CartActionService } from '@core/cart/cart-action.service';
import { WishlistStore } from '@core/wishlist/wishlist-store.service';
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
  protected readonly wishlist = inject(WishlistStore);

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

  /** Har bir bo'lim / "ko'proq ko'rish" bosishida yuklanadigan mahsulotlar soni. */
  private readonly PAGE_SIZE = 10;

  protected readonly featured = signal<ProductSummary[]>([]);
  protected readonly newest = signal<ProductSummary[]>([]);
  /** Mashhur — reyting/ko'rilgan bo'yicha (sotilishга bog'liq emas, doim ko'rinadi). */
  protected readonly mashhur = signal<ProductSummary[]>([]);
  /** Ko'p sotilganlar (best-seller) — faqat kamida bir marta sotilganlar. */
  protected readonly popular = signal<ProductSummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly skeletons = Array.from({ length: 5 });

  // ── "Yangi kelganlar" paginatsiyasi (Ko'proq ko'rish) ──
  private readonly newestTotal = signal(0);
  private newestPage = 1;
  protected readonly loadingMore = signal(false);
  /** Yana yuklanadigan yangi mahsulotlar bormi. */
  protected readonly hasMoreNewest = computed(() => this.newest().length < this.newestTotal());

  // ── "Mashhur" paginatsiyasi (Ko'proq ko'rish) ──
  private readonly mashhurTotal = signal(0);
  private mashhurPage = 1;
  protected readonly loadingMoreMashhur = signal(false);
  /** Yana yuklanadigan mashhur mahsulotlar bormi. */
  protected readonly hasMoreMashhur = computed(() => this.mashhur().length < this.mashhurTotal());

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
    // Yangi kelganlar (1-sahifa) — skeleton shu bo'yicha, "Ko'proq ko'rish" davomini yuklaydi.
    this.productsApi.search({ sort: ProductSort.Newest, pageSize: this.PAGE_SIZE, page: 1 }).subscribe({
      next: (result) => {
        this.newest.set(result.items.data);
        this.newestTotal.set(result.items.total);
        this.loading.set(false);
      },
      error: () => {
        this.newest.set([]);
        this.loading.set(false);
      },
    });

    // Mashhur — reyting bo'yicha (sotilishга bog'liq emas, hamma vaqt ko'rinadi).
    this.productsApi.search({ sort: ProductSort.RatingDesc, pageSize: this.PAGE_SIZE, page: 1 }).subscribe({
      next: (result) => {
        this.mashhur.set(result.items.data);
        this.mashhurTotal.set(result.items.total);
      },
      error: () => this.mashhur.set([]),
    });

    // Ko'p sotilganlar — faqat kamida bir marta sotilgan mahsulotlar (best-seller).
    this.productsApi.search({ sort: ProductSort.Popular, pageSize: this.PAGE_SIZE, soldOnly: true }).subscribe({
      next: (result) => this.popular.set(result.items.data),
      error: () => this.popular.set([]),
    });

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

  /** "Ko'proq ko'rish" — keyingi 10 ta yangi mahsulotni yuklab, ro'yxatga qo'shadi. */
  protected loadMoreNewest(): void {
    if (this.loadingMore() || !this.hasMoreNewest()) return;
    this.loadingMore.set(true);
    const nextPage = this.newestPage + 1;
    this.productsApi.search({ sort: ProductSort.Newest, pageSize: this.PAGE_SIZE, page: nextPage }).subscribe({
      next: (result) => {
        const seen = new Set(this.newest().map((p) => p.id));
        const fresh = result.items.data.filter((p) => !seen.has(p.id));
        this.newest.update((list) => [...list, ...fresh]);
        this.newestTotal.set(result.items.total);
        this.newestPage = nextPage;
        this.loadingMore.set(false);
      },
      error: () => this.loadingMore.set(false),
    });
  }

  /** "Ko'proq ko'rish" (Mashhur) — keyingi 10 ta mahsulotni yuklab, ro'yxatga qo'shadi. */
  protected loadMoreMashhur(): void {
    if (this.loadingMoreMashhur() || !this.hasMoreMashhur()) return;
    this.loadingMoreMashhur.set(true);
    const nextPage = this.mashhurPage + 1;
    this.productsApi.search({ sort: ProductSort.RatingDesc, pageSize: this.PAGE_SIZE, page: nextPage }).subscribe({
      next: (result) => {
        const seen = new Set(this.mashhur().map((p) => p.id));
        const fresh = result.items.data.filter((p) => !seen.has(p.id));
        this.mashhur.update((list) => [...list, ...fresh]);
        this.mashhurTotal.set(result.items.total);
        this.mashhurPage = nextPage;
        this.loadingMoreMashhur.set(false);
      },
      error: () => this.loadingMoreMashhur.set(false),
    });
  }
}
