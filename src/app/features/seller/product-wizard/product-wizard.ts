import { Component, computed, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { concatMap, from, toArray } from 'rxjs';

import { CategoriesApiService } from '@core/api/categories-api.service';
import { ProductsApiService } from '@core/api/products-api.service';
import { CategoryTreeNode } from '@core/api/models/category.models';
import {
  AddVariantRequest,
  CareGuideData,
  CreateProductRequest,
} from '@core/api/models/product-write.models';

import { UiStepper } from '@shared/ui/stepper/stepper';
import { UiField } from '@shared/ui/form/field';
import { UiRadioPills, PillOption } from '@shared/ui/form/radio-pills';
import { UiButton } from '@shared/ui/button/button';
import { UiIcon } from '@shared/ui/icon/icon';
import { slugify } from '@shared/utils/slugify';

const STEPS = ['Asosiy', 'Variantlar', 'Media', 'Parvarish', 'Atributlar'];

const WATERING: PillOption[] = [
  { value: 1, label: 'Har kuni' }, { value: 2, label: 'Haftada 2' },
  { value: 3, label: 'Haftada 1' }, { value: 4, label: '2 haftada' }, { value: 5, label: 'Oyda 1' },
];
const LIGHT: PillOption[] = [
  { value: 1, label: "To'g'ri quyosh" }, { value: 2, label: 'Yarim soya' },
  { value: 3, label: 'Tarqoq' }, { value: 4, label: 'Soya' },
];
const HUMIDITY: PillOption[] = [
  { value: 1, label: 'Past' }, { value: 2, label: "O'rta" }, { value: 3, label: 'Yuqori' },
];
const DIFFICULTY: PillOption[] = [
  { value: 1, label: "Boshlang'ich" }, { value: 2, label: "O'rta" }, { value: 3, label: 'Tajribali' },
];
const TOXICITY: PillOption[] = [
  { value: 1, label: 'Xavfsiz' }, { value: 2, label: 'Biroz' }, { value: 3, label: 'Zaharli' },
];

/** Yangi mahsulot qo'shish wizardi (5 qadam). Dizayn: seller-product-wizard.jsx. */
@Component({
  selector: 'app-product-wizard',
  imports: [ReactiveFormsModule, UiStepper, UiField, UiRadioPills, UiButton, UiIcon],
  templateUrl: './product-wizard.html',
})
export class ProductWizard {
  private readonly fb = inject(FormBuilder);
  private readonly categoriesApi = inject(CategoriesApiService);
  private readonly productsApi = inject(ProductsApiService);
  private readonly router = inject(Router);

  protected readonly steps = STEPS;
  protected readonly watering = WATERING;
  protected readonly light = LIGHT;
  protected readonly humidity = HUMIDITY;
  protected readonly difficulty = DIFFICULTY;
  protected readonly toxicity = TOXICITY;

  protected readonly step = signal(0);
  protected readonly publishing = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly isLastStep = computed(() => this.step() === STEPS.length - 1);

  // Kategoriya kaskadi (ierarxiya).
  protected readonly tree = signal<CategoryTreeNode[]>([]);
  protected readonly selectedPath = signal<CategoryTreeNode[]>([]);
  /** Har daraja uchun tanlovlar: [roots, level1Children, ...]. */
  protected readonly levels = computed<CategoryTreeNode[][]>(() => {
    const result: CategoryTreeNode[][] = [this.tree()];
    for (const node of this.selectedPath()) {
      if (node.children.length > 0) result.push(node.children);
    }
    return result;
  });

  protected readonly form = this.fb.group({
    name: this.fb.control('', Validators.required),
    slug: this.fb.control('', Validators.required),
    shortDescription: this.fb.control('', [Validators.required, Validators.maxLength(500)]),
    description: this.fb.control(''),
    variants: this.fb.array([this.createVariant()]),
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
    this.categoriesApi.getTree().subscribe({
      next: (tree) => this.tree.set(tree),
      error: () => this.tree.set([]),
    });

    // Nomdan slug avtomatik (foydalanuvchi keyin tahrirlashi mumkin).
    this.form.controls.name.valueChanges.subscribe((name) => {
      if (!this.form.controls.slug.dirty) {
        this.form.controls.slug.setValue(slugify(name ?? ''), { emitEvent: false });
      }
    });
  }

  protected get variants(): FormArray {
    return this.form.controls.variants;
  }

  protected get categoryId(): string | null {
    const path = this.selectedPath();
    return path.length > 0 ? path[path.length - 1].id : null;
  }

  private createVariant() {
    return this.fb.group({
      potSize: this.fb.control<string | null>(null),
      price: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
      compareAtPrice: this.fb.control<number | null>(null),
      stockQuantity: this.fb.control(0, [Validators.required, Validators.min(0)]),
      heightCm: this.fb.control<number | null>(null),
      ageMonths: this.fb.control<number | null>(null),
      sku: this.fb.control<string | null>(null),
    });
  }

  protected selectCategory(level: number, node: CategoryTreeNode): void {
    this.selectedPath.update((path) => [...path.slice(0, level), node]);
  }

  protected onCategoryChange(level: number, event: Event): void {
    const id = (event.target as HTMLSelectElement).value;
    const node = this.levels()[level]?.find((n) => n.id === id);
    if (node) {
      this.selectCategory(level, node);
    }
  }

  protected addVariant(): void {
    this.variants.push(this.createVariant());
  }

  protected removeVariant(index: number): void {
    if (this.variants.length > 1) this.variants.removeAt(index);
  }

  protected next(): void {
    if (this.step() < STEPS.length - 1) this.step.update((s) => s + 1);
  }

  protected back(): void {
    if (this.step() > 0) this.step.update((s) => s - 1);
  }

  protected publish(): void {
    if (!this.categoryId) {
      this.step.set(0);
      this.errorMessage.set('Kategoriya tanlanishi kerak.');
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set("Majburiy maydonlarni to'ldiring.");
      return;
    }

    this.publishing.set(true);
    this.errorMessage.set(null);

    const value = this.form.getRawValue();
    const defaultVariant = value.variants[0];

    const request: CreateProductRequest = {
      categoryId: this.categoryId,
      name: value.name ?? '',
      slug: value.slug ?? '',
      description: value.description || value.shortDescription || '',
      shortDescription: value.shortDescription ?? '',
      pricing: {
        price: defaultVariant.price ?? 0,
        compareAtPrice: defaultVariant.compareAtPrice,
        stockQuantity: defaultVariant.stockQuantity ?? 0,
        sku: defaultVariant.sku,
        potSize: defaultVariant.potSize,
        heightCm: defaultVariant.heightCm,
        ageMonths: defaultVariant.ageMonths,
      },
      careGuide: this.buildCareGuide(),
      attributes: [],
    };

    const extras: AddVariantRequest[] = value.variants.slice(1).map((v) => ({
      sku: v.sku,
      price: v.price ?? 0,
      compareAtPrice: v.compareAtPrice,
      stockQuantity: v.stockQuantity ?? 0,
      potSize: v.potSize,
      heightCm: v.heightCm,
      ageMonths: v.ageMonths,
    }));

    this.productsApi.create(request).subscribe({
      next: (productId) => this.saveExtraVariants(productId, extras),
      error: (error: HttpErrorResponse) => this.handleError(error),
    });
  }

  private saveExtraVariants(productId: string, extras: AddVariantRequest[]): void {
    if (extras.length === 0) {
      this.onPublished();
      return;
    }

    from(extras)
      .pipe(
        concatMap((request) => this.productsApi.addVariant(productId, request)),
        toArray(),
      )
      .subscribe({
        next: () => this.onPublished(),
        error: (error: HttpErrorResponse) => this.handleError(error),
      });
  }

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

  private onPublished(): void {
    this.publishing.set(false);
    void this.router.navigate(['/seller/products']);
  }

  private handleError(error: HttpErrorResponse): void {
    this.publishing.set(false);
    this.errorMessage.set(error.error?.detail ?? "Mahsulotni saqlashda xatolik yuz berdi.");
  }
}
