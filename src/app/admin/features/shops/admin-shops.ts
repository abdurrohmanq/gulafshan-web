import { Component, inject, signal } from '@angular/core';
import { StoresApiService } from '@core/api/stores-api.service';
import { StoreModel } from '@core/api/models/store.models';
import { UiPaginator } from '@shared/ui/paginator/paginator';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

const PAGE_SIZE = 15;

interface ActiveTab {
  value: boolean | null;
  labelKey: string;
}

const ACTIVE_TABS: readonly ActiveTab[] = [
  { value: null, labelKey: 'adminShops.tab.all' },
  { value: true, labelKey: 'adminShops.tab.active' },
  { value: false, labelKey: 'adminShops.tab.inactive' },
];

/** Admin — do'konlar katalogi: faollik tab'lari + nom qidiruv + pagination. */
@Component({
  selector: 'app-admin-shops',
  imports: [UiPaginator, TranslatePipe],
  templateUrl: './admin-shops.html',
})
export class AdminShops {
  private readonly api = inject(StoresApiService);

  protected readonly pageSize = PAGE_SIZE;
  protected readonly activeTabs = ACTIVE_TABS;

  protected readonly items = signal<StoreModel[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(true);
  protected readonly page = signal(1);
  protected readonly search = signal('');
  protected readonly active = signal<boolean | null>(null);

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.fetch();
  }

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.page.set(1);
      this.fetch();
    }, 350);
  }

  protected selectActive(value: boolean | null): void {
    this.active.set(value);
    this.page.set(1);
    this.fetch();
  }

  protected onPage(page: number): void {
    this.page.set(page);
    this.fetch();
  }

  protected cityLine(store: StoreModel): string {
    return [store.cityName, store.district].filter(Boolean).join(', ');
  }

  private fetch(): void {
    this.loading.set(true);
    this.api.list(this.active(), this.search(), this.page(), this.pageSize).subscribe({
      next: (result) => {
        this.items.set(result.data);
        this.total.set(result.total);
        this.loading.set(false);
      },
      error: () => {
        this.items.set([]);
        this.total.set(0);
        this.loading.set(false);
      },
    });
  }
}
