import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { concatMap, from, toArray } from 'rxjs';
import { ProductsApiService } from '@core/api/products-api.service';
import { I18nService } from '@core/i18n/i18n.service';
import { ProductDetails, ProductMedia, ProductVariant } from '@core/api/models/product-detail.models';
import { UiIcon } from '@shared/ui/icon/icon';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

const MAX_IMAGES = 10;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Mahsulot rasmlarini boshqarish: yuklash, o'chirish, asosiy qilish, variantga biriktirish. */
@Component({
  selector: 'app-product-media',
  imports: [RouterLink, UiIcon, PricePipe, TranslatePipe],
  templateUrl: './product-media.html',
})
export class ProductMediaPage {
  private readonly productsApi = inject(ProductsApiService);
  private readonly i18n = inject(I18nService);

  /** Route param (`withComponentInputBinding`). */
  readonly id = input.required<string>();

  protected readonly product = signal<ProductDetails | null>(null);
  protected readonly loading = signal(true);
  protected readonly uploading = signal(false);
  protected readonly busyMediaId = signal<string | null>(null);
  protected readonly assigningMediaId = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly maxImages = MAX_IMAGES;
  protected readonly media = computed<ProductMedia[]>(() =>
    [...(this.product()?.media ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
  );
  protected readonly variants = computed<ProductVariant[]>(
    () => this.product()?.variants ?? [],
  );

  constructor() {
    effect(() => this.load(this.id()));
  }

  protected onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) this.uploadFiles(input.files);
    input.value = '';
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer?.files) this.uploadFiles(event.dataTransfer.files);
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  protected setPrimary(media: ProductMedia): void {
    if (media.isPrimary) return;
    this.busyMediaId.set(media.id);
    this.productsApi.setPrimaryMedia(this.id(), media.id).subscribe({
      next: () => this.reload(),
      error: () => this.busyMediaId.set(null),
    });
  }

  protected remove(media: ProductMedia): void {
    if (!confirm(this.i18n.t('productMedia.removeConfirm'))) return;
    this.busyMediaId.set(media.id);
    this.productsApi.deleteMedia(this.id(), media.id).subscribe({
      next: () => this.reload(),
      error: () => this.busyMediaId.set(null),
    });
  }

  protected assignVariant(media: ProductMedia, variantId: string | null): void {
    if (media.variantId === variantId) return;
    this.assigningMediaId.set(media.id);
    this.productsApi.assignMediaToVariant(this.id(), media.id, variantId).subscribe({
      next: () => {
        this.assigningMediaId.set(null);
        this.reload();
      },
      error: () => this.assigningMediaId.set(null),
    });
  }

  private uploadFiles(list: FileList): void {
    const room = MAX_IMAGES - this.media().length;
    if (room <= 0) {
      this.errorMessage.set(this.i18n.t('productMedia.error.max', { max: MAX_IMAGES }));
      return;
    }

    const valid: File[] = [];
    for (const file of Array.from(list).slice(0, room)) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        this.errorMessage.set(this.i18n.t('productMedia.error.type'));
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        this.errorMessage.set(this.i18n.t('productMedia.error.size'));
        continue;
      }
      valid.push(file);
    }

    if (valid.length === 0) return;

    this.errorMessage.set(null);
    this.uploading.set(true);
    from(valid)
      .pipe(
        concatMap((file) => this.productsApi.uploadMedia(this.id(), file)),
        toArray(),
      )
      .subscribe({
        next: () => {
          this.uploading.set(false);
          this.reload();
        },
        error: (error: HttpErrorResponse) => {
          this.uploading.set(false);
          this.errorMessage.set(error.error?.detail ?? this.i18n.t('productMedia.error.upload'));
          this.reload();
        },
      });
  }

  private load(id: string): void {
    this.loading.set(true);
    this.productsApi.getById(id).subscribe({
      next: (product) => {
        this.product.set(product);
        this.loading.set(false);
      },
      error: () => {
        this.product.set(null);
        this.loading.set(false);
      },
    });
  }

  private reload(): void {
    this.busyMediaId.set(null);
    this.productsApi.getById(this.id()).subscribe({
      next: (product) => this.product.set(product),
    });
  }
}
