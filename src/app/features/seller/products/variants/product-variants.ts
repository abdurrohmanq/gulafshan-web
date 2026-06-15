import { Component, effect, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { ProductsApiService } from '@core/api/products-api.service';
import { I18nService } from '@core/i18n/i18n.service';
import { ProductVariant } from '@core/api/models/product-detail.models';
import { AddVariantRequest, UpdateVariantRequest } from '@core/api/models/product-write.models';
import { UiField } from '@shared/ui/form/field';
import { UiButton } from '@shared/ui/button/button';
import { UiIcon } from '@shared/ui/icon/icon';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/** Mavjud mahsulot variantlarini boshqarish: ko'rish, qo'shish, tahrirlash, o'chirish. */
@Component({
  selector: 'app-product-variants',
  imports: [ReactiveFormsModule, RouterLink, UiField, UiButton, UiIcon, PricePipe, TranslatePipe],
  templateUrl: './product-variants.html',
})
export class ProductVariantsPage {
  private readonly fb = inject(FormBuilder);
  private readonly productsApi = inject(ProductsApiService);
  private readonly i18n = inject(I18nService);

  readonly id = input.required<string>();

  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly variants = signal<ProductVariant[]>([]);

  // Inline tahrirlash
  protected readonly editingId = signal<string | null>(null);
  protected readonly editSaving = signal(false);
  protected readonly editError = signal<string | null>(null);

  // Yangi variant
  protected readonly showAddForm = signal(false);
  protected readonly adding = signal(false);
  protected readonly addError = signal<string | null>(null);

  // O'chirish
  protected readonly deletingId = signal<string | null>(null);

  protected readonly editForm = this.fb.group({
    potSize: this.fb.control<string | null>(null),
    price: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    compareAtPrice: this.fb.control<number | null>(null),
    stockQuantity: this.fb.control<number | null>(0, [Validators.required, Validators.min(0)]),
    heightCm: this.fb.control<number | null>(null),
    ageMonths: this.fb.control<number | null>(null),
  });

  protected readonly addForm = this.fb.group({
    potSize: this.fb.control<string | null>(null),
    price: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    compareAtPrice: this.fb.control<number | null>(null),
    stockQuantity: this.fb.control<number | null>(0, [Validators.required, Validators.min(0)]),
    heightCm: this.fb.control<number | null>(null),
    ageMonths: this.fb.control<number | null>(null),
    sku: this.fb.control<string | null>(null),
  });

  constructor() {
    effect(() => this.load(this.id()));
  }

  private load(id: string): void {
    this.loading.set(true);
    this.notFound.set(false);
    this.productsApi.getById(id).subscribe({
      next: (product) => {
        this.variants.set(product.variants);
        this.loading.set(false);
      },
      error: () => {
        this.notFound.set(true);
        this.loading.set(false);
      },
    });
  }

  protected startEdit(variant: ProductVariant): void {
    this.editingId.set(variant.id);
    this.editError.set(null);
    this.editForm.patchValue({
      potSize: variant.potSize,
      price: variant.price,
      compareAtPrice: variant.compareAtPrice,
      stockQuantity: variant.stockQuantity,
      heightCm: variant.heightCm,
      ageMonths: variant.ageMonths,
    });
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
    this.editError.set(null);
  }

  protected saveEdit(variantId: string): void {
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }
    const v = this.editForm.getRawValue();
    const request: UpdateVariantRequest = {
      price: v.price ?? 0,
      compareAtPrice: v.compareAtPrice,
      stockQuantity: v.stockQuantity ?? 0,
      potSize: v.potSize || null,
      heightCm: this.toInt(v.heightCm),
      ageMonths: this.toInt(v.ageMonths),
    };

    this.editSaving.set(true);
    this.productsApi.updateVariant(variantId, request).subscribe({
      next: () => {
        this.editSaving.set(false);
        this.editingId.set(null);
        this.load(this.id());
      },
      error: (err: HttpErrorResponse) => {
        this.editSaving.set(false);
        this.editError.set(err.error?.detail ?? this.i18n.t('variants.updateFailed'));
      },
    });
  }

  protected deleteVariant(variant: ProductVariant): void {
    if (!confirm(this.i18n.t('variants.deleteConfirm'))) return;
    this.deletingId.set(variant.id);
    this.productsApi.removeVariant(variant.id).subscribe({
      next: () => {
        this.deletingId.set(null);
        this.load(this.id());
      },
      error: () => this.deletingId.set(null),
    });
  }

  protected toggleAdd(): void {
    this.showAddForm.update((v) => !v);
    if (!this.showAddForm()) {
      this.addError.set(null);
      this.addForm.reset({ stockQuantity: 0 });
    }
  }

  protected submitAdd(): void {
    if (this.addForm.invalid) {
      this.addForm.markAllAsTouched();
      return;
    }
    const v = this.addForm.getRawValue();
    const request: AddVariantRequest = {
      sku: v.sku || null,
      price: v.price ?? 0,
      compareAtPrice: v.compareAtPrice,
      stockQuantity: v.stockQuantity ?? 0,
      potSize: v.potSize || null,
      heightCm: this.toInt(v.heightCm),
      ageMonths: this.toInt(v.ageMonths),
    };

    this.adding.set(true);
    this.addError.set(null);
    this.productsApi.addVariant(this.id(), request).subscribe({
      next: () => {
        this.adding.set(false);
        this.showAddForm.set(false);
        this.addForm.reset({ stockQuantity: 0 });
        this.load(this.id());
      },
      error: (err: HttpErrorResponse) => {
        this.adding.set(false);
        this.addError.set(err.error?.detail ?? this.i18n.t('variants.addFailed'));
      },
    });
  }

  private toInt(value: number | null): number | null {
    if (value == null || Number.isNaN(value)) return null;
    return Math.trunc(value);
  }
}
