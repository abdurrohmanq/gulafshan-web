import { Component, computed, effect, inject, signal, ViewChild, ElementRef } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

import { StoresApiService } from '@core/api/stores-api.service';
import { SellerStatusService } from '@core/seller/seller-status.service';
import { I18nService } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { UiIcon } from '@shared/ui/icon/icon';

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

@Component({
  selector: 'app-seller-settings',
  imports: [TranslatePipe, UiIcon],
  templateUrl: './seller-settings.html',
})
export class SellerSettings {
  @ViewChild('fileInput') private readonly fileInput!: ElementRef<HTMLInputElement>;
  @ViewChild('coverInput') private readonly coverInput!: ElementRef<HTMLInputElement>;

  private readonly storesApi = inject(StoresApiService);
  private readonly sellerStatus = inject(SellerStatusService);
  private readonly i18n = inject(I18nService);

  protected readonly storeName = computed(
    () => this.sellerStatus.status()?.storeName ?? '',
  );
  protected readonly storeInitial = computed(() => this.storeName()[0]?.toUpperCase() ?? '');

  /** Hozirgi logo URL (service'dan — barcha sahifalar uchun umumiy). */
  protected readonly currentLogo = this.sellerStatus.logoUrl;

  /** Foydalanuvchi tanlagan fayl previewi (hali yuklanmagan). */
  protected readonly previewUrl = signal<string | null>(null);
  protected readonly selectedFile = signal<File | null>(null);

  protected readonly uploading = signal(false);
  protected readonly deleting = signal(false);
  protected readonly error = signal<string | null>(null);

  // ── Orqa fon (cover) ──
  protected readonly currentCover = signal<string | null>(null);
  protected readonly coverPreviewUrl = signal<string | null>(null);
  protected readonly coverFile = signal<File | null>(null);
  protected readonly coverUploading = signal(false);
  protected readonly coverDeleting = signal(false);
  protected readonly coverError = signal<string | null>(null);
  private coverLoaded = false;

  constructor() {
    effect(() => this.readPreview(this.selectedFile(), this.previewUrl));
    effect(() => this.readPreview(this.coverFile(), this.coverPreviewUrl));

    // Do'kon ma'lum bo'lgach hozirgi cover'ni bir marta yuklaymiz.
    effect(() => {
      const storeId = this.sellerStatus.status()?.storeId;
      if (storeId && !this.coverLoaded) {
        this.coverLoaded = true;
        this.storesApi.getById(storeId).subscribe({
          next: (store) => this.currentCover.set(store.coverImageUrl),
          error: () => {},
        });
      }
    });
  }

  private readPreview(file: File | null, target: ReturnType<typeof signal<string | null>>): void {
    if (!file) { target.set(null); return; }
    const reader = new FileReader();
    reader.onload = (e) => target.set(e.target?.result as string);
    reader.readAsDataURL(file);
  }

  /** Rasm turi/hajmini tekshiradi; xato bo'lsa false + xabar. */
  private validateImage(file: File, error: ReturnType<typeof signal<string | null>>): boolean {
    error.set(null);
    if (!ALLOWED.includes(file.type)) {
      error.set(this.i18n.t('sellerSettings.wrongType'));
      return false;
    }
    if (file.size > MAX_SIZE) {
      error.set(this.i18n.t('sellerSettings.tooLarge'));
      return false;
    }
    return true;
  }

  protected openPicker(): void {
    this.fileInput.nativeElement.value = '';
    this.fileInput.nativeElement.click();
  }

  protected onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (this.validateImage(file, this.error)) this.selectedFile.set(file);
  }

  protected cancelPreview(): void {
    this.selectedFile.set(null);
    this.error.set(null);
  }

  protected upload(): void {
    const file = this.selectedFile();
    if (!file) return;

    this.uploading.set(true);
    this.error.set(null);
    this.storesApi.uploadLogo(file).subscribe({
      next: () => {
        this.uploading.set(false);
        this.selectedFile.set(null);
        // Preview URL'ini service logosiga qo'yamiz, keyin servisdan reload
        this.reloadLogo();
      },
      error: (err: HttpErrorResponse) => {
        this.uploading.set(false);
        this.error.set(err.error?.detail ?? this.i18n.t('sellerSettings.uploadError'));
      },
    });
  }

  protected deleteLogo(): void {
    if (!confirm(this.i18n.t('sellerSettings.deleteConfirm'))) return;

    this.deleting.set(true);
    this.error.set(null);
    this.storesApi.deleteLogo().subscribe({
      next: () => {
        this.deleting.set(false);
        this.sellerStatus.setLogoUrl(null);
      },
      error: (err: HttpErrorResponse) => {
        this.deleting.set(false);
        this.error.set(err.error?.detail ?? this.i18n.t('sellerSettings.deleteError'));
      },
    });
  }

  private reloadLogo(): void {
    const storeId = this.sellerStatus.status()?.storeId;
    if (!storeId) return;
    this.storesApi.getById(storeId).subscribe({
      next: (store) => this.sellerStatus.setLogoUrl(store.logoThumbnailUrl ?? store.logoUrl),
      error: () => {},
    });
  }

  // ── Orqa fon (cover) metodlari ──
  protected openCoverPicker(): void {
    this.coverInput.nativeElement.value = '';
    this.coverInput.nativeElement.click();
  }

  protected onCoverSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (this.validateImage(file, this.coverError)) this.coverFile.set(file);
  }

  protected cancelCoverPreview(): void {
    this.coverFile.set(null);
    this.coverError.set(null);
  }

  protected uploadCover(): void {
    const file = this.coverFile();
    if (!file) return;

    this.coverUploading.set(true);
    this.coverError.set(null);
    this.storesApi.uploadCover(file).subscribe({
      next: () => {
        this.coverUploading.set(false);
        this.coverPreviewUrl.set(null);
        this.currentCover.set(URL.createObjectURL(file));
        this.coverFile.set(null);
      },
      error: (err: HttpErrorResponse) => {
        this.coverUploading.set(false);
        this.coverError.set(err.error?.detail ?? this.i18n.t('sellerSettings.uploadError'));
      },
    });
  }

  protected deleteCoverImage(): void {
    if (!confirm(this.i18n.t('sellerSettings.cover.deleteConfirm'))) return;

    this.coverDeleting.set(true);
    this.coverError.set(null);
    this.storesApi.deleteCover().subscribe({
      next: () => {
        this.coverDeleting.set(false);
        this.currentCover.set(null);
      },
      error: (err: HttpErrorResponse) => {
        this.coverDeleting.set(false);
        this.coverError.set(err.error?.detail ?? this.i18n.t('sellerSettings.deleteError'));
      },
    });
  }
}
