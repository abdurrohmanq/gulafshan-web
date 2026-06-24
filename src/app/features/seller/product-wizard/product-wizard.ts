import { Component, OnDestroy, computed, effect, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, concatMap, from, toArray } from 'rxjs';

import { CategoriesApiService } from '@core/api/categories-api.service';
import { ProductsApiService } from '@core/api/products-api.service';
import { AttributeType, CategoryAttribute, CategoryTreeNode } from '@core/api/models/category.models';
import {
  AddVariantRequest,
  CareGuideData,
  CreateProductRequest,
  ProductAttributeData,
} from '@core/api/models/product-write.models';
import { I18nService } from '@core/i18n/i18n.service';

import { UiStepper } from '@shared/ui/stepper/stepper';
import { UiField } from '@shared/ui/form/field';
import { UiRadioPills } from '@shared/ui/form/radio-pills';
import { UiButton } from '@shared/ui/button/button';
import { UiIcon } from '@shared/ui/icon/icon';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { slugify } from '@shared/utils/slugify';
import {
  DIFFICULTY_OPTIONS,
  HUMIDITY_OPTIONS,
  LIGHT_OPTIONS,
  TOXICITY_OPTIONS,
  WATERING_OPTIONS,
} from '@features/seller/care-guide.options';

const STEP_KEYS = [
  'wizard.step.basic',
  'wizard.step.variants',
  'wizard.step.media',
  'wizard.step.care',
  'wizard.step.attributes',
] as const;

/** Backend MediaLimits bilan mos. */
const MAX_IMAGES = 10;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface MediaPreview {
  file: File;
  url: string;
  /** null = umumiy (barcha variantlar); 1+ = extra variant FormArray indeksi. */
  variantIndex: number | null;
}

/** Yangi mahsulot qo'shish wizardi (5 qadam). Dizayn: seller-product-wizard.jsx. */
@Component({
  selector: 'app-product-wizard',
  imports: [ReactiveFormsModule, UiStepper, UiField, UiRadioPills, UiButton, UiIcon, TranslatePipe],
  templateUrl: './product-wizard.html',
})
export class ProductWizard implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly categoriesApi = inject(CategoriesApiService);
  private readonly productsApi = inject(ProductsApiService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);

  protected readonly steps = computed(() => STEP_KEYS.map(k => this.i18n.t(k)));
  protected readonly watering = WATERING_OPTIONS;
  protected readonly light = LIGHT_OPTIONS;
  protected readonly humidity = HUMIDITY_OPTIONS;
  protected readonly difficulty = DIFFICULTY_OPTIONS;
  protected readonly toxicity = TOXICITY_OPTIONS;

  protected readonly step = signal(0);
  protected readonly publishing = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly isLastStep = computed(() => this.step() === STEP_KEYS.length - 1);

  // Media (rasmlar) — tanlangan fayllar preview + variant biriktirish bilan; publish'da yuklanadi.
  protected readonly media = signal<MediaPreview[]>([]);
  protected readonly maxImages = MAX_IMAGES;
  /** Media bosqichi uchun extra variantlar (FormArray index 1+). Bosqichga kirganda yangilanadi. */
  protected readonly extraVariantsForMedia = signal<{ index: number; label: string }[]>([]);

  // Kategoriyaga xos dinamik atributlar.
  protected readonly attributeType = AttributeType;
  protected readonly attributes = signal<CategoryAttribute[]>([]);
  protected readonly attributesLoading = signal(false);
  private readonly attrValues = signal<Record<string, string>>({});
  private lastAttrCategoryId: string | null = null;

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

    // Tanlangan kategoriyaga qarab dinamik atributlarni yuklaymiz.
    effect(() => this.loadAttributes(this.categoryId));
  }

  private loadAttributes(categoryId: string | null): void {
    if (categoryId === this.lastAttrCategoryId) return;
    this.lastAttrCategoryId = categoryId;
    this.attrValues.set({});

    if (!categoryId) {
      this.attributes.set([]);
      return;
    }

    this.attributesLoading.set(true);
    this.categoriesApi.getAttributes(categoryId).subscribe({
      next: (attrs) => {
        this.attributes.set([...attrs].sort((a, b) => a.sortOrder - b.sortOrder));
        this.attributesLoading.set(false);
      },
      error: () => {
        this.attributes.set([]);
        this.attributesLoading.set(false);
      },
    });
  }

  protected attrValue(attributeId: string): string {
    return this.attrValues()[attributeId] ?? '';
  }

  protected setAttr(attributeId: string, value: string): void {
    this.attrValues.update((map) => ({ ...map, [attributeId]: value }));
  }

  protected onAttrInput(attributeId: string, event: Event): void {
    this.setAttr(attributeId, (event.target as HTMLInputElement | HTMLSelectElement).value);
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
    if (this.step() < STEP_KEYS.length - 1) {
      this.step.update((s) => s + 1);
      if (this.step() === 2) this.snapshotVariantsForMedia();
    }
  }

  protected back(): void {
    if (this.step() > 0) {
      this.step.update((s) => s - 1);
      if (this.step() === 2) this.snapshotVariantsForMedia();
    }
  }

  /**
   * Media bosqichiga kirganda FormArray dan extra variantlar shart-nomlarini signal'ga yozadi.
   * index 0 (asosiy) "barcha variantlar" sifatida ishlatiladi — alohida tanlov sifatida ko'rinmaydi.
   */
  private snapshotVariantsForMedia(): void {
    const opts = this.variants.controls.slice(1).map((ctrl, i) => {
      const size = ((ctrl.get('potSize')?.value as string | null) ?? '').trim();
      const label = size || this.i18n.t('productForm.variant', { n: i + 2 });
      return { index: i + 1, label };
    });
    this.extraVariantsForMedia.set(opts);
  }

  /** Rasmdagi variant biriktirmasini yangilaydi (media signal ikonografik yangilanadi). */
  protected setMediaVariant(imageIndex: number, variantIndex: number | null): void {
    this.media.update((items) =>
      items.map((item, idx) => idx === imageIndex ? { ...item, variantIndex } : item),
    );
  }

  // ── Media (rasm) tanlash ──
  protected onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) this.addFiles(input.files);
    input.value = '';
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer?.files) this.addFiles(event.dataTransfer.files);
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  protected removeMedia(index: number): void {
    this.media.update((items) => {
      const target = items[index];
      if (target) URL.revokeObjectURL(target.url);
      return items.filter((_, i) => i !== index);
    });
  }

  private addFiles(list: FileList): void {
    const room = MAX_IMAGES - this.media().length;
    if (room <= 0) {
      this.errorMessage.set(this.i18n.t('wizard.error.maxImages', { max: MAX_IMAGES }));
      return;
    }

    const accepted: MediaPreview[] = [];
    for (const file of Array.from(list).slice(0, room)) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        this.errorMessage.set(this.i18n.t('wizard.error.imageType'));
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        this.errorMessage.set(this.i18n.t('wizard.error.imageSize'));
        continue;
      }
      accepted.push({ file, url: URL.createObjectURL(file), variantIndex: null });
    }

    if (accepted.length > 0) {
      this.errorMessage.set(null);
      this.media.update((items) => [...items, ...accepted]);
    }
  }

  ngOnDestroy(): void {
    for (const item of this.media()) URL.revokeObjectURL(item.url);
  }

  protected publish(): void {
    if (!this.categoryId) {
      this.step.set(0);
      this.errorMessage.set(this.i18n.t('wizard.error.categoryRequired'));
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set(this.i18n.t('common.fillRequired'));
      return;
    }

    const missingAttr = this.attributes().some(
      (a) => a.isRequired && this.attrValue(a.id).trim() === '',
    );
    if (missingAttr) {
      this.step.set(4);
      this.errorMessage.set(this.i18n.t('wizard.error.requiredAttrs'));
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
        stockQuantity: this.toInt(defaultVariant.stockQuantity) ?? 0,
        sku: defaultVariant.sku,
        potSize: defaultVariant.potSize,
        heightCm: this.toInt(defaultVariant.heightCm),
        ageMonths: this.toInt(defaultVariant.ageMonths),
      },
      careGuide: this.buildCareGuide(),
      attributes: this.buildAttributes(),
    };

    const extras: AddVariantRequest[] = value.variants.slice(1).map((v) => ({
      sku: v.sku,
      price: v.price ?? 0,
      compareAtPrice: v.compareAtPrice,
      stockQuantity: this.toInt(v.stockQuantity) ?? 0,
      potSize: v.potSize,
      heightCm: this.toInt(v.heightCm),
      ageMonths: this.toInt(v.ageMonths),
    }));

    this.productsApi.create(request).subscribe({
      next: (productId) => this.saveExtraVariantsThenMedia(productId, extras),
      error: (error: HttpErrorResponse) => this.handleError(error),
    });
  }

  /**
   * Extra variantlarni yaratadi (har biri variantId qaytaradi), so'ng rasmlarni yuklaymiz.
   * Tartib muhim: variantId'lar extras indeksi bilan mos kelishi kerak.
   */
  private saveExtraVariantsThenMedia(productId: string, extras: AddVariantRequest[]): void {
    if (extras.length === 0) {
      this.uploadMediaWithAssignments(productId, []);
      return;
    }
    from(extras)
      .pipe(
        concatMap((req) => this.productsApi.addVariant(productId, req)),
        toArray(),
      )
      .subscribe({
        next: (extraVariantIds) => this.uploadMediaWithAssignments(productId, extraVariantIds),
        error: (error: HttpErrorResponse) => this.handleError(error),
      });
  }

  /**
   * Har rasmni to'g'ri variantId bilan yuklaydi.
   * variantIndex 1 → extraVariantIds[0], 2 → extraVariantIds[1], null/0 → umumiy (null).
   */
  private uploadMediaWithAssignments(productId: string, extraVariantIds: string[]): void {
    const items = this.media();
    if (items.length === 0) {
      this.onPublished();
      return;
    }
    from(items)
      .pipe(
        concatMap((item) => {
          const variantId =
            item.variantIndex != null && item.variantIndex > 0
              ? (extraVariantIds[item.variantIndex - 1] ?? null)
              : null;
          return this.productsApi.uploadMedia(productId, item.file, variantId);
        }),
        toArray(),
      )
      .subscribe({
        next: () => this.onPublished(),
        error: (error: HttpErrorResponse) => this.handleError(error),
      });
  }

  /** To'ldirilgan atributlarni { attributeId, value } ko'rinishida yig'adi (bo'shlari tashlanadi). */
  private buildAttributes(): ProductAttributeData[] {
    return this.attributes()
      .map((a) => ({ attributeId: a.id, value: this.attrValue(a.id).trim() }))
      .filter((x) => x.value !== '');
  }

  /** Butun (int) maydonlar uchun: bo'sh/NaN → null, kasr → butun (backend int? talab qiladi). */
  private toInt(value: number | null): number | null {
    if (value == null || Number.isNaN(value)) return null;
    return Math.trunc(value);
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
    this.errorMessage.set(error.error?.detail ?? this.i18n.t('wizard.error.saveFailed'));
  }
}
