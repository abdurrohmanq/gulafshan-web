import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { CategoryTreeNode } from '@core/api/models/category.models';
import { UiIcon } from '@shared/ui/icon/icon';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

export type CategoryNodeAction = (node: CategoryTreeNode) => void;

/** Kategoriya daraxti tuguni — o'zini rekursiv chaqiradi. Amallar funksiya-input orqali. */
@Component({
  selector: 'admin-category-node',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon, AdminCategoryNode, TranslatePipe],
  template: `
    <div>
      <div class="group flex items-center gap-2 rounded-md py-2 pr-2 transition-colors duration-fast hover:bg-neutral-100"
        [style.padding-left.px]="depth() * 20 + 8">
        @if (hasChildren()) {
          <button type="button" (click)="toggle()" [attr.aria-label]="'adminCats.expand' | translate"
            class="grid h-5 w-5 flex-shrink-0 place-items-center rounded text-neutral-500 hover:text-neutral-900">
            <span class="block transition-transform duration-fast" [class.-rotate-90]="!expanded()">
              <ui-icon name="chevron-down" [size]="14" />
            </span>
          </button>
        } @else {
          <span class="h-5 w-5 flex-shrink-0"></span>
        }

        <span class="min-w-0 flex-1 truncate text-[14px] font-medium text-neutral-900">
          {{ node().name }}
          <span class="font-mono text-[12px] font-normal text-neutral-500">/{{ node().slug }}</span>
        </span>

        @if (node().requiresCareGuide) {
          <span class="hidden flex-shrink-0 rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-medium text-primary-600 sm:inline">{{ 'adminCats.careBadge' | translate }}</span>
        }

        <div class="flex flex-shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-fast group-hover:opacity-100">
          <button type="button" (click)="onAdd()(node())" [attr.aria-label]="'adminCats.addChild' | translate"
            class="grid h-7 w-7 place-items-center rounded-md text-neutral-500 hover:bg-neutral-200 hover:text-primary-700"><ui-icon name="plus" [size]="15" /></button>
          <button type="button" (click)="onEdit()(node())" [attr.aria-label]="'common.edit' | translate"
            class="grid h-7 w-7 place-items-center rounded-md text-neutral-500 hover:bg-neutral-200 hover:text-primary-700"><ui-icon name="pencil" [size]="15" /></button>
          <button type="button" (click)="onDelete()(node())" [attr.aria-label]="'common.delete' | translate"
            class="grid h-7 w-7 place-items-center rounded-md text-neutral-500 hover:bg-terracotta/10 hover:text-terracotta"><ui-icon name="trash" [size]="15" /></button>
        </div>
      </div>

      @if (expanded()) {
        @for (child of node().children; track child.id) {
          <admin-category-node [node]="child" [depth]="depth() + 1" [onAdd]="onAdd()" [onEdit]="onEdit()" [onDelete]="onDelete()" />
        }
      }
    </div>
  `,
})
export class AdminCategoryNode {
  readonly node = input.required<CategoryTreeNode>();
  readonly depth = input(0);
  readonly onAdd = input.required<CategoryNodeAction>();
  readonly onEdit = input.required<CategoryNodeAction>();
  readonly onDelete = input.required<CategoryNodeAction>();

  protected readonly expanded = signal(true);
  protected readonly hasChildren = computed(() => this.node().children.length > 0);

  protected toggle(): void {
    this.expanded.update((v) => !v);
  }
}
