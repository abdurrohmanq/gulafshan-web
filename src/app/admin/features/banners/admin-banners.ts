import { Component, inject, signal } from '@angular/core';
import { forkJoin, switchMap } from 'rxjs';
import { BannersApiService } from '@core/api/banners-api.service';
import { CategoriesApiService } from '@core/api/categories-api.service';
import { AdminBanner } from '@core/api/models/banner.models';
import { CategoryTreeNode } from '@core/api/models/category.models';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { UiImageCropper } from '@shared/ui/image-cropper/image-cropper';

interface CategoryOption {
  id: string;
  label: string;
}

/** Admin — bosh sahifa bannerlari: yaratish, rasm yuklash, faollashtirish, tartiblash, o'chirish. */
@Component({
  selector: 'app-admin-banners',
  imports: [TranslatePipe, UiImageCropper],
  templateUrl: './admin-banners.html',
})
export class AdminBanners {
  private readonly api = inject(BannersApiService);
  private readonly categoriesApi = inject(CategoriesApiService);

  protected readonly banners = signal<AdminBanner[]>([]);
  protected readonly categories = signal<CategoryOption[]>([]);
  protected readonly loading = signal(true);
  protected readonly busyId = signal<string | null>(null);

  // ── Yaratish formasi ──
  protected readonly showCreate = signal(false);
  protected readonly newCategoryId = signal('');
  protected readonly newTitle = signal('');
  protected readonly newFile = signal<File | null>(null);
  protected readonly newPreview = signal<string | null>(null);
  protected readonly creating = signal(false);
  protected readonly createError = signal<string | null>(null);

  /** Kropperga uzatiladigan rasm manbasi (dataURL). Null bo'lsa kropper yopiq. */
  protected readonly cropSrc = signal<string | null>(null);

  constructor() {
    this.categoriesApi.getTree().subscribe({
      next: (tree) => this.categories.set(this.flatten(tree, 0)),
      error: () => this.categories.set([]),
    });
    this.fetch();
  }

  private flatten(nodes: CategoryTreeNode[], depth: number): CategoryOption[] {
    return nodes.flatMap((n) => [
      { id: n.id, label: `${'— '.repeat(depth)}${n.name}` },
      ...this.flatten(n.children, depth + 1),
    ]);
  }

  private fetch(): void {
    this.loading.set(true);
    this.api.list().subscribe({
      next: (list) => {
        this.banners.set(list);
        this.loading.set(false);
        this.busyId.set(null);
      },
      error: () => {
        this.banners.set([]);
        this.loading.set(false);
        this.busyId.set(null);
      },
    });
  }

  // ── Yaratish ──
  protected openCreate(): void {
    this.showCreate.set(true);
    this.newCategoryId.set('');
    this.newTitle.set('');
    this.clearFile();
    this.createError.set(null);
  }

  protected closeCreate(): void {
    this.clearFile();
    this.cropSrc.set(null);
    this.showCreate.set(false);
  }

  protected onCategory(event: Event): void {
    this.newCategoryId.set((event.target as HTMLSelectElement).value);
  }

  protected onTitle(event: Event): void {
    this.newTitle.set((event.target as HTMLInputElement).value);
  }

  /** Rasm tanlanganда kropperni ochamiz (dataURL bilan). */
  protected onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    input.value = ''; // bir xil faylni qayta tanlashga ruxsat
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => this.cropSrc.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  /** Kropper natijasi — kesilgan rasm yuklashga tayyor. */
  protected onCropped(file: File): void {
    this.clearFile();
    this.newFile.set(file);
    this.newPreview.set(URL.createObjectURL(file));
    this.cropSrc.set(null);
  }

  protected onCropCancel(): void {
    this.cropSrc.set(null);
  }

  private clearFile(): void {
    const url = this.newPreview();
    if (url) URL.revokeObjectURL(url);
    this.newFile.set(null);
    this.newPreview.set(null);
  }

  protected submitCreate(): void {
    const categoryId = this.newCategoryId();
    const file = this.newFile();
    if (!categoryId || !file) {
      this.createError.set('adminBanners.create.required');
      return;
    }
    this.createError.set(null);
    this.creating.set(true);

    const title = this.newTitle().trim() || null;
    this.api
      .create(categoryId, title)
      .pipe(switchMap((id) => this.api.uploadImage(id, file)))
      .subscribe({
        next: () => {
          this.creating.set(false);
          this.closeCreate();
          this.fetch();
        },
        error: () => {
          this.creating.set(false);
          this.createError.set('adminBanners.create.error');
        },
      });
  }

  // ── Amallar ──
  protected toggleActive(banner: AdminBanner): void {
    this.busyId.set(banner.id);
    this.api
      .update(banner.id, {
        categoryId: banner.categoryId,
        title: banner.title,
        isActive: !banner.isActive,
        sortOrder: banner.sortOrder,
      })
      .subscribe({ next: () => this.fetch(), error: () => this.busyId.set(null) });
  }

  protected move(index: number, direction: -1 | 1): void {
    const list = this.banners();
    const other = index + direction;
    if (other < 0 || other >= list.length) return;

    const a = list[index];
    const b = list[other];
    this.busyId.set(a.id);
    forkJoin([
      this.api.update(a.id, { categoryId: a.categoryId, title: a.title, isActive: a.isActive, sortOrder: b.sortOrder }),
      this.api.update(b.id, { categoryId: b.categoryId, title: b.title, isActive: b.isActive, sortOrder: a.sortOrder }),
    ]).subscribe({ next: () => this.fetch(), error: () => this.busyId.set(null) });
  }

  protected remove(banner: AdminBanner): void {
    this.busyId.set(banner.id);
    this.api.remove(banner.id).subscribe({ next: () => this.fetch(), error: () => this.busyId.set(null) });
  }
}
