import { Component, effect, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { ProductsApiService } from '@core/api/products-api.service';
import { ProductDetails } from '@core/api/models/product-detail.models';
import { CareGuideData, UpdateProductRequest } from '@core/api/models/product-write.models';
import { I18nService } from '@core/i18n/i18n.service';
import { UiField } from '@shared/ui/form/field';
import { UiButton } from '@shared/ui/button/button';
import { UiRadioPills } from '@shared/ui/form/radio-pills';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import {
  DIFFICULTY_OPTIONS,
  HUMIDITY_OPTIONS,
  LIGHT_OPTIONS,
  TOXICITY_OPTIONS,
  WATERING_OPTIONS,
} from '@features/seller/care-guide.options';

/**
 * Mahsulotni tahrirlash (asosiy maydonlar + asosiy variant narxi). Kategoriya o'zgarmaydi;
 * parvarish va atributlar saqlanadi (backendga null yuboriladi). Rasmlar — alohida sahifada.
 */
@Component({
  selector: 'app-product-edit',
  imports: [ReactiveFormsModule, RouterLink, UiField, UiButton, UiRadioPills, TranslatePipe],
  templateUrl: './product-edit.html',
})
export class ProductEdit {
  private readonly fb = inject(FormBuilder);
  private readonly productsApi = inject(ProductsApiService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);

  /** Route param (`withComponentInputBinding`). */
  readonly id = input.required<string>();

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly notFound = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly categoryName = signal('');

  protected readonly watering = WATERING_OPTIONS;
  protected readonly light = LIGHT_OPTIONS;
  protected readonly humidity = HUMIDITY_OPTIONS;
  protected readonly difficulty = DIFFICULTY_OPTIONS;
  protected readonly toxicity = TOXICITY_OPTIONS;

  private categoryId: string | null = null;

  protected readonly form = this.fb.group({
    name: this.fb.nonNullable.control('', Validators.required),
    slug: this.fb.nonNullable.control('', Validators.required),
    shortDescription: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(500)]),
    description: this.fb.nonNullable.control(''),
    price: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    compareAtPrice: this.fb.control<number | null>(null),
    stockQuantity: this.fb.control<number | null>(0, [Validators.required, Validators.min(0)]),
    potSize: this.fb.control<string | null>(null),
    heightCm: this.fb.control<number | null>(null),
    ageMonths: this.fb.control<number | null>(null),
    sku: this.fb.control<string | null>(null),
    careGuide: this.fb.group({
      watering: this.fb.control<number | null>(null),
      lightNeed: this.fb.control<number | null>(null),
      humidity: this.fb.control<number | null>(null),
      difficulty: this.fb.control<number | null>(null),
      toxicity: this.fb.control<number | null>(null),
      temperatureRange: this.fb.control<string | null>(null),
      soilType: this.fb.control<string | null>(null),
      additionalNotes: this.fb.control<string | null>(null),
    }),
  });

  constructor() {
    effect(() => this.load(this.id()));
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set(this.i18n.t('common.fillRequired'));
      return;
    }
    if (!this.categoryId) return;

    this.saving.set(true);
    this.errorMessage.set(null);

    const v = this.form.getRawValue();
    const request: UpdateProductRequest = {
      categoryId: this.categoryId,
      name: v.name,
      slug: v.slug,
      description: v.description || v.shortDescription,
      shortDescription: v.shortDescription,
      pricing: {
        price: v.price ?? 0,
        compareAtPrice: v.compareAtPrice,
        stockQuantity: this.toInt(v.stockQuantity) ?? 0,
        sku: v.sku || null,
        potSize: v.potSize || null,
        heightCm: this.toInt(v.heightCm),
        ageMonths: this.toInt(v.ageMonths),
      },
      careGuide: this.buildCareGuide(),
      attributes: null,
    };

    this.productsApi.update(this.id(), request).subscribe({
      next: () => {
        this.saving.set(false);
        void this.router.navigate(['/seller/products']);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.errorMessage.set(error.error?.detail ?? this.i18n.t('edit.saveFailed'));
      },
    });
  }

  private load(id: string): void {
    this.loading.set(true);
    this.notFound.set(false);
    this.productsApi.getById(id).subscribe({
      next: (product) => this.fill(product),
      error: () => {
        this.notFound.set(true);
        this.loading.set(false);
      },
    });
  }

  private fill(product: ProductDetails): void {
    this.categoryId = product.categoryId;
    this.categoryName.set(product.categoryName);
    const variant = product.variants.find((x) => x.isDefault) ?? product.variants[0];

    this.form.patchValue({
      name: product.name,
      slug: product.slug,
      shortDescription: product.shortDescription,
      description: product.description,
      price: variant?.price ?? null,
      compareAtPrice: variant?.compareAtPrice ?? null,
      stockQuantity: variant?.stockQuantity ?? 0,
      potSize: variant?.potSize ?? null,
      heightCm: variant?.heightCm ?? null,
      ageMonths: variant?.ageMonths ?? null,
      sku: variant?.sku ?? null,
    });

    if (product.careGuide) {
      this.form.controls.careGuide.patchValue({
        watering: product.careGuide.watering,
        lightNeed: product.careGuide.lightNeed,
        humidity: product.careGuide.humidity,
        difficulty: product.careGuide.difficulty,
        toxicity: product.careGuide.toxicity,
        temperatureRange: product.careGuide.temperatureRange,
        soilType: product.careGuide.soilType,
        additionalNotes: product.careGuide.additionalNotes,
      });
    }

    this.loading.set(false);
  }

  /** 5 ta daraja to'liq bo'lsa careGuide quramiz; aks holda null (backend tegmaydi). */
  private buildCareGuide(): CareGuideData | null {
    const c = this.form.controls.careGuide.getRawValue();
    if (c.watering == null || c.lightNeed == null || c.humidity == null || c.difficulty == null || c.toxicity == null) {
      return null;
    }
    return {
      watering: c.watering,
      lightNeed: c.lightNeed,
      humidity: c.humidity,
      difficulty: c.difficulty,
      toxicity: c.toxicity,
      temperatureRange: c.temperatureRange,
      soilType: c.soilType,
      additionalNotes: c.additionalNotes,
    };
  }

  private toInt(value: number | null): number | null {
    if (value == null || Number.isNaN(value)) return null;
    return Math.trunc(value);
  }
}
