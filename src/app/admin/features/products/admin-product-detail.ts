import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { ProductsApiService } from '@core/api/products-api.service';
import { ProductDetails } from '@core/api/models/product-detail.models';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { I18nService } from '@core/i18n/i18n.service';

interface CareRow {
  labelKey: string;
  valueKey: string;
}

// Backend enum qiymatlari → tarjima kalitlari (care-guide.options bilan mos, index = enum qiymati).
const WATERING = [null, 'care.watering.daily', 'care.watering.twiceWeek', 'care.watering.weekly', 'care.watering.biweekly', 'care.watering.monthly'];
const LIGHT = [null, 'care.light.direct', 'care.light.partial', 'care.light.diffuse', 'care.light.shade'];
const HUMIDITY = [null, 'care.humidity.low', 'care.humidity.medium', 'care.humidity.high'];
const DIFFICULTY = [null, 'care.difficulty.beginner', 'care.difficulty.medium', 'care.difficulty.experienced'];
const TOXICITY = [null, 'care.toxicity.safe', 'care.toxicity.mild', 'care.toxicity.toxic'];

/**
 * Admin mahsulot detali `/admin/products/:id` — read-only nazorat ko'rinishi.
 * Customer interfeysi (savatga qo'shish, sharh, sevimli) YO'Q — faqat ma'lumot.
 */
@Component({
  selector: 'app-admin-product-detail',
  imports: [RouterLink, DecimalPipe, PricePipe, TranslatePipe],
  templateUrl: './admin-product-detail.html',
})
export class AdminProductDetail {
  private readonly api = inject(ProductsApiService);
  private readonly i18n = inject(I18nService);

  readonly id = input.required<string>();

  protected readonly product = signal<ProductDetails | null>(null);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly activeImage = signal<string | null>(null);

  protected readonly images = computed(() =>
    (this.product()?.media ?? []).filter((m) => m.type === 1),
  );

  protected readonly careRows = computed<CareRow[]>(() => {
    const care = this.product()?.careGuide;
    if (!care) return [];
    const rows: CareRow[] = [];
    this.pushCare(rows, 'adminProduct.care.watering', WATERING[care.watering]);
    this.pushCare(rows, 'adminProduct.care.light', LIGHT[care.lightNeed]);
    this.pushCare(rows, 'adminProduct.care.humidity', HUMIDITY[care.humidity]);
    this.pushCare(rows, 'adminProduct.care.difficulty', DIFFICULTY[care.difficulty]);
    this.pushCare(rows, 'adminProduct.care.toxicity', TOXICITY[care.toxicity]);
    return rows;
  });

  constructor() {
    effect(() => {
      const id = this.id();
      if (id) this.load(id);
    });
  }

  private load(id: string): void {
    this.loading.set(true);
    this.notFound.set(false);
    this.api.getById(id).subscribe({
      next: (product) => {
        this.product.set(product);
        const primary = product.media.find((m) => m.isPrimary) ?? product.media[0];
        this.activeImage.set(primary?.mediumUrl ?? primary?.originalUrl ?? null);
        this.loading.set(false);
      },
      error: () => {
        this.notFound.set(true);
        this.loading.set(false);
      },
    });
  }

  protected selectImage(url: string | null): void {
    if (url) this.activeImage.set(url);
  }

  protected variantSpec(variant: ProductDetails['variants'][number]): string {
    const parts: string[] = [];
    if (variant.potSize) parts.push(variant.potSize);
    if (variant.heightCm != null) parts.push(`${variant.heightCm} sm`);
    if (variant.ageMonths != null) parts.push(`${variant.ageMonths} oy`);
    return parts.join(', ') || '—';
  }

  protected formatDate(iso: string): string {
    const d = new Date(iso);
    return `${d.getDate()}-${this.i18n.month(d.getMonth())}, ${d.getFullYear()}`;
  }

  private pushCare(rows: CareRow[], labelKey: string, valueKey: string | null): void {
    if (valueKey) rows.push({ labelKey, valueKey });
  }
}
