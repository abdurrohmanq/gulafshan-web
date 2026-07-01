import { Component, DestroyRef, WritableSignal, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductsApiService } from '@core/api/products-api.service';
import { BannersApiService } from '@core/api/banners-api.service';
import { CartActionService } from '@core/cart/cart-action.service';
import { ProductSort } from '@core/api/models/product-search.models';
import { ProductSummary } from '@core/api/models/product.models';
import { ActiveBanner } from '@core/api/models/banner.models';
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
  private readonly destroyRef = inject(DestroyRef);
  protected readonly cartAction = inject(CartActionService);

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
