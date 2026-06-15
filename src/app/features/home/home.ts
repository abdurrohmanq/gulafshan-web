import { Component, WritableSignal, inject, signal } from '@angular/core';
import { ProductsApiService } from '@core/api/products-api.service';
import { ProductSort } from '@core/api/models/product-search.models';
import { ProductSummary } from '@core/api/models/product.models';
import { UiProductCard } from '@shared/ui/product-card/product-card';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/**
 * Bosh sahifa — kashfiyot. Hozir: hero + "Yangi kelganlar" + "Ko'p sotilganlar" gridlari.
 * Keyingi bosqichda: kategoriya chiplari, mavsumiy hero kartalar, do'konlar qatori.
 */
@Component({
  selector: 'app-home',
  imports: [UiProductCard, TranslatePipe],
  templateUrl: './home.html',
})
export class Home {
  private readonly productsApi = inject(ProductsApiService);

  protected readonly newest = signal<ProductSummary[]>([]);
  protected readonly popular = signal<ProductSummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly skeletons = Array.from({ length: 5 });

  constructor() {
    let pending = 2;
    const done = () => {
      if (--pending === 0) this.loading.set(false);
    };
    this.loadSection(ProductSort.Newest, this.newest, done);
    this.loadSection(ProductSort.Popular, this.popular, done);
  }

  private loadSection(
    sort: ProductSort,
    target: WritableSignal<ProductSummary[]>,
    done: () => void,
  ): void {
    this.productsApi.search({ sort, pageSize: 10 }).subscribe({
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
