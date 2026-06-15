import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CategoriesApiService } from '@core/api/categories-api.service';
import {
  AttributeType,
  CategoryAttribute,
  CategoryTreeNode,
} from '@core/api/models/category.models';
import { UiField } from '@shared/ui/form/field';
import { slugify } from '@shared/utils/slugify';

interface FlatCategory {
  id: string;
  label: string;
}

const TYPE_OPTIONS: readonly { value: AttributeType; label: string }[] = [
  { value: AttributeType.Text, label: 'Matn' },
  { value: AttributeType.Number, label: 'Son' },
  { value: AttributeType.Boolean, label: "Ha/Yo'q" },
  { value: AttributeType.Select, label: 'Tanlov' },
];

/** Admin — kategoriya atributlari: kategoriya tanlab, atribut qo'shish/tahrirlash/o'chirish. */
@Component({
  selector: 'app-admin-attributes',
  imports: [ReactiveFormsModule, UiField],
  templateUrl: './admin-attributes.html',
})
export class AdminAttributes {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(CategoriesApiService);

  protected readonly attributeType = AttributeType;
  protected readonly typeOptions = TYPE_OPTIONS;

  protected readonly categories = signal<FlatCategory[]>([]);
  protected readonly selectedCategoryId = signal('');
  protected readonly attributes = signal<CategoryAttribute[]>([]);
  protected readonly loading = signal(false);

  protected readonly own = computed(() =>
    this.attributes().filter((a) => a.categoryId === this.selectedCategoryId()),
  );
  protected readonly inherited = computed(() =>
    this.attributes().filter((a) => a.categoryId !== this.selectedCategoryId()),
  );

  protected readonly modal = signal<'create' | 'edit' | null>(null);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  private editingId: string | null = null;

  protected readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    slug: ['', Validators.required],
    type: [AttributeType.Text as AttributeType],
    options: [''],
    unit: [''],
    sortOrder: [0, [Validators.required, Validators.min(0)]],
    isRequired: [false],
    isFilterable: [true],
  });

  constructor() {
    this.api.getTree().subscribe({
      next: (tree) => this.categories.set(this.flatten(tree, 0)),
    });
    this.form.controls.name.valueChanges.subscribe((name) => {
      if (this.modal() === 'create' && !this.form.controls.slug.dirty) {
        this.form.controls.slug.setValue(slugify(name ?? ''), { emitEvent: false });
      }
    });
  }

  protected onCategoryChange(event: Event): void {
    this.selectedCategoryId.set((event.target as HTMLSelectElement).value);
    this.loadAttributes();
  }

  protected typeLabel(type: AttributeType): string {
    return TYPE_OPTIONS.find((t) => t.value === type)?.label ?? '';
  }

  protected openCreate(): void {
    if (!this.selectedCategoryId()) return;
    this.editingId = null;
    this.errorMessage.set(null);
    this.form.reset({ name: '', slug: '', type: AttributeType.Text, options: '', unit: '', sortOrder: 0, isRequired: false, isFilterable: true });
    this.modal.set('create');
  }

  protected openEdit(attr: CategoryAttribute): void {
    this.editingId = attr.id;
    this.errorMessage.set(null);
    this.form.reset({
      name: attr.name,
      slug: attr.slug,
      type: attr.type,
      options: attr.options.join('\n'),
      unit: attr.unit ?? '',
      sortOrder: attr.sortOrder,
      isRequired: attr.isRequired,
      isFilterable: attr.isFilterable,
    });
    this.modal.set('edit');
  }

  protected closeModal(): void {
    if (this.saving()) return;
    this.modal.set(null);
  }

  protected delete(attr: CategoryAttribute): void {
    if (!confirm(`"${attr.name}" atributi o'chirilsinmi?`)) return;
    this.api.deleteAttribute(attr.id).subscribe({ next: () => this.loadAttributes() });
  }

  protected save(): void {
    const v = this.form.getRawValue();
    const isSelect = v.type === AttributeType.Select;
    const options = isSelect ? this.parseOptions(v.options) : [];

    if (this.form.invalid || (isSelect && options.length === 0)) {
      this.form.markAllAsTouched();
      this.errorMessage.set(isSelect && options.length === 0 ? 'Tanlov uchun kamida bitta variant kiriting.' : "Majburiy maydonlarni to'ldiring.");
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);

    const request = {
      name: v.name,
      slug: v.slug,
      type: v.type,
      options,
      unit: v.type === AttributeType.Number ? v.unit || null : null,
      sortOrder: v.sortOrder ?? 0,
      isRequired: v.isRequired,
      isFilterable: v.isFilterable,
    };

    const request$: Observable<unknown> = this.editingId
      ? this.api.updateAttribute(this.editingId, request)
      : this.api.createAttribute(this.selectedCategoryId(), request);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.loadAttributes();
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.errorMessage.set(error.error?.detail ?? 'Saqlashda xatolik yuz berdi.');
      },
    });
  }

  private parseOptions(text: string): string[] {
    return text
      .split(/[\n,]/)
      .map((o) => o.trim())
      .filter((o) => o.length > 0);
  }

  private loadAttributes(): void {
    const id = this.selectedCategoryId();
    if (!id) {
      this.attributes.set([]);
      return;
    }
    this.loading.set(true);
    this.api.getAttributes(id).subscribe({
      next: (attrs) => {
        this.attributes.set([...attrs].sort((a, b) => a.sortOrder - b.sortOrder));
        this.loading.set(false);
      },
      error: () => {
        this.attributes.set([]);
        this.loading.set(false);
      },
    });
  }

  private flatten(nodes: CategoryTreeNode[], depth: number): FlatCategory[] {
    const out: FlatCategory[] = [];
    for (const node of nodes) {
      out.push({ id: node.id, label: `${'  '.repeat(depth)}${node.name}` });
      if (node.children.length > 0) out.push(...this.flatten(node.children, depth + 1));
    }
    return out;
  }
}
