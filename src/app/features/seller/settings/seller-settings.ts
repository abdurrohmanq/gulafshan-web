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

  constructor() {
    effect(() => {
      const f = this.selectedFile();
      if (!f) { this.previewUrl.set(null); return; }
      const reader = new FileReader();
      reader.onload = (e) => this.previewUrl.set(e.target?.result as string);
      reader.readAsDataURL(f);
    });
  }

  protected openPicker(): void {
    this.fileInput.nativeElement.value = '';
    this.fileInput.nativeElement.click();
  }

  protected onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    this.error.set(null);
    if (!ALLOWED.includes(file.type)) {
      this.error.set(this.i18n.t('sellerSettings.wrongType'));
      return;
    }
    if (file.size > MAX_SIZE) {
      this.error.set(this.i18n.t('sellerSettings.tooLarge'));
      return;
    }
    this.selectedFile.set(file);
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
}
