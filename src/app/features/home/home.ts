import { Component, DestroyRef, WritableSignal, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductsApiService } from '@core/api/products-api.service';
import { CartActionService } from '@core/cart/cart-action.service';
import { ProductSort } from '@core/api/models/product-search.models';
import { ProductSummary } from '@core/api/models/product.models';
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
  private readonly destroyRef = inject(DestroyRef);
  protected readonly cartAction = inject(CartActionService);

  protected readonly featured = signal<ProductSummary[]>([]);
  protected readonly newest = signal<ProductSummary[]>([]);
  protected readonly popular = signal<ProductSummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly skeletons = Array.from({ length: 5 });

  /** Hero chap tomonida almashib turadigan mahsulot rasmlari (medium sifat, takrorsiz, 5 tagacha). */
  protected readonly heroImages = computed(() => {
    const urls = [...this.popular(), ...this.newest()]
      .map((p) => p.thumbnailUrl)
      .filter((url): url is string => !!url)
      .map(mediumImage);
    return [...new Set(urls)].slice(0, 5);
  });
  protected readonly heroIndex = signal(0);

  constructor() {
    let pending = 2;
    const done = () => {
      if (--pending === 0) this.loading.set(false);
    };
    this.loadSection(ProductSort.Newest, this.newest, done);
    // "Ko'p sotilganlar" — faqat kamida bir marta sotilgan mahsulotlar.
    this.loadSection(ProductSort.Popular, this.popular, done, true);

    // Hero rasmlarini avtomatik aylantirib turish.
    const timer = setInterval(() => {
      const count = this.heroImages().length;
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
