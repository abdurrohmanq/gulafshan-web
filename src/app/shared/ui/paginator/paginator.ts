import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

/**
 * Oddiy sahifalovchi: "A–B / total" + oldingi/keyingi. Sahifa 1-based.
 * Bitta sahifadan kam bo'lsa ko'rsatilmaydi.
 */
@Component({
  selector: 'ui-paginator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (total() > pageSize()) {
      <div class="flex items-center justify-between gap-3 py-1">
        <span class="text-[12.5px] text-neutral-500">{{ from() }}–{{ to() }} / {{ total() }}</span>
        <div class="flex items-center gap-1.5">
          <button type="button" (click)="prev()" [disabled]="page() <= 1" aria-label="Oldingi"
            class="grid h-8 w-8 place-items-center rounded-md border border-neutral-200 text-neutral-700 transition-colors duration-fast hover:border-primary-500 hover:text-primary-700 disabled:opacity-40">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4 L6 8 L10 12" /></svg>
          </button>
          <span class="min-w-[64px] text-center text-[12.5px] font-medium text-neutral-700">{{ page() }} / {{ totalPages() }}</span>
          <button type="button" (click)="next()" [disabled]="page() >= totalPages()" aria-label="Keyingi"
            class="grid h-8 w-8 place-items-center rounded-md border border-neutral-200 text-neutral-700 transition-colors duration-fast hover:border-primary-500 hover:text-primary-700 disabled:opacity-40">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4 L10 8 L6 12" /></svg>
          </button>
        </div>
      </div>
    }
  `,
})
export class UiPaginator {
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly total = input.required<number>();
  readonly pageChange = output<number>();

  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  protected readonly from = computed(() => (this.total() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1));
  protected readonly to = computed(() => Math.min(this.page() * this.pageSize(), this.total()));

  protected prev(): void {
    if (this.page() > 1) this.pageChange.emit(this.page() - 1);
  }

  protected next(): void {
    if (this.page() < this.totalPages()) this.pageChange.emit(this.page() + 1);
  }
}
