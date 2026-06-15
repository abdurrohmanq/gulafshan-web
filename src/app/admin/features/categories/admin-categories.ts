import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CategoriesApiService } from '@core/api/categories-api.service';
import { Category, CategoryTreeNode } from '@core/api/models/category.models';
import { UiField } from '@shared/ui/form/field';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { I18nService } from '@core/i18n/i18n.service';
import { slugify } from '@shared/utils/slugify';
import { AdminCategoryNode } from './admin-category-node';

interface ModalState {
  mode: 'create' | 'edit';
  parentName: string | null;
}

/** Admin — kategoriyalar daraxti: qo'shish (root/ichki), tahrirlash, o'chirish. */
@Component({
  selector: 'app-admin-categories',
  imports: [ReactiveFormsModule, UiField, AdminCategoryNode, TranslatePipe],
  templateUrl: './admin-categories.html',
})
export class AdminCategories {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(CategoriesApiService);
  private readonly i18n = inject(I18nService);

  protected readonly tree = signal<CategoryTreeNode[]>([]);
  protected readonly loading = signal(true);

  protected readonly modal = signal<ModalState | null>(null);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  private editingId: string | null = null;
  private parentId: string | null = null;

  protected readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    nameRu: ['', Validators.required],
    nameEn: [''],
    nameKa: [''],
    slug: ['', Validators.required],
    description: [''],
    sortOrder: [0, [Validators.required, Validators.min(0)]],
    requiresCareGuide: [false],
    isActive: [true],
  });

  constructor() {
    this.loadTree();
    // Yaratishda nomdan slug avtomatik (foydalanuvchi tahrirlamaguncha).
    this.form.controls.name.valueChanges.subscribe((name) => {
      if (this.modal()?.mode === 'create' && !this.form.controls.slug.dirty) {
        this.form.controls.slug.setValue(slugify(name ?? ''), { emitEvent: false });
      }
    });
  }

  // Node action'lari (rekursiv tugunlarga uzatiladi).
  protected readonly addChild = (node: CategoryTreeNode): void => this.openCreate(node.id, node.name);
  protected readonly editNode = (node: CategoryTreeNode): void => this.openEdit(node.id);
  protected readonly deleteNode = (node: CategoryTreeNode): void => this.doDelete(node);

  protected openCreateRoot(): void {
    this.openCreate(null, null);
  }

  protected closeModal(): void {
    if (this.saving()) return;
    this.modal.set(null);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.errorMessage.set(null);

    const v = this.form.getRawValue();
    const base = {
      name: v.name,
      nameRu: v.nameRu,
      nameEn: v.nameEn || null,
      nameKa: v.nameKa || null,
      slug: v.slug,
      description: v.description || null,
      parentId: this.parentId,
      sortOrder: v.sortOrder ?? 0,
      requiresCareGuide: v.requiresCareGuide,
    };

    const request$: Observable<unknown> = this.editingId
      ? this.api.update(this.editingId, { ...base, isActive: v.isActive })
      : this.api.create(base);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.loadTree();
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.errorMessage.set(error.error?.detail ?? this.i18n.t('account.profile.saveError'));
      },
    });
  }

  private openCreate(parentId: string | null, parentName: string | null): void {
    this.editingId = null;
    this.parentId = parentId;
    this.errorMessage.set(null);
    this.form.reset({ name: '', nameRu: '', nameEn: '', nameKa: '', slug: '', description: '', sortOrder: 0, requiresCareGuide: false, isActive: true });
    this.modal.set({ mode: 'create', parentName });
  }

  private openEdit(id: string): void {
    this.errorMessage.set(null);
    this.api.getById(id).subscribe({
      next: (category: Category) => {
        this.editingId = category.id;
        this.parentId = category.parentId;
        this.form.reset({
          name: category.name,
          nameRu: category.nameRu,
          nameEn: category.nameEn ?? '',
          nameKa: category.nameKa ?? '',
          slug: category.slug,
          description: category.description ?? '',
          sortOrder: category.sortOrder,
          requiresCareGuide: category.requiresCareGuide,
          isActive: category.isActive,
        });
        this.modal.set({ mode: 'edit', parentName: null });
      },
    });
  }

  private doDelete(node: CategoryTreeNode): void {
    if (!confirm(this.i18n.t('adminCats.deleteConfirm', { name: node.name }))) return;
    this.api.delete(node.id).subscribe({
      next: () => this.loadTree(),
      error: (error: HttpErrorResponse) =>
        alert(error.error?.detail ?? this.i18n.t('adminCats.deleteError')),
    });
  }

  private loadTree(): void {
    this.loading.set(true);
    this.api.getTree().subscribe({
      next: (tree) => {
        this.tree.set(tree);
        this.loading.set(false);
      },
      error: () => {
        this.tree.set([]);
        this.loading.set(false);
      },
    });
  }
}
