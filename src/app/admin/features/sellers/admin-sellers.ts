import { Component, inject, signal } from '@angular/core';
import { SellersApiService } from '@core/api/sellers-api.service';
import { SellerApplication, SellerStatus } from '@core/api/models/seller.models';
import { UiPaginator } from '@shared/ui/paginator/paginator';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { I18nService } from '@core/i18n/i18n.service';

const PAGE_SIZE = 15;

interface StatusTab {
  value: SellerStatus | null;
  labelKey: string;
}

interface StatusBadge {
  labelKey: string;
  chipClass: string;
}

const STATUS_TABS: readonly StatusTab[] = [
  { value: null, labelKey: 'adminSellers.tab.all' },
  { value: SellerStatus.Active, labelKey: 'seller.status.active' },
  { value: SellerStatus.Pending, labelKey: 'seller.status.pending' },
  { value: SellerStatus.Rejected, labelKey: 'seller.status.rejected' },
  { value: SellerStatus.Suspended, labelKey: 'seller.status.suspended' },
];

/** Admin — barcha sotuvchilar katalogi: status tab'lari + ism qidiruv + pagination. */
@Component({
  selector: 'app-admin-sellers',
  imports: [UiPaginator, TranslatePipe],
  templateUrl: './admin-sellers.html',
})
export class AdminSellers {
  private readonly api = inject(SellersApiService);
  private readonly i18n = inject(I18nService);

  protected readonly pageSize = PAGE_SIZE;
  protected readonly statusTabs = STATUS_TABS;

  protected readonly items = signal<SellerApplication[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(true);
  protected readonly page = signal(1);
  protected readonly search = signal('');
  protected readonly status = signal<SellerStatus | null>(null);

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

  protected selectStatus(value: SellerStatus | null): void {
    this.status.set(value);
    this.page.set(1);
    this.fetch();
  }

  protected onPage(page: number): void {
    this.page.set(page);
    this.fetch();
  }

  protected fullName(seller: SellerApplication): string {
    return `${seller.firstName} ${seller.lastName}`.trim();
  }

  protected statusBadge(status: SellerStatus): StatusBadge {
    switch (status) {
      case SellerStatus.Active:
        return { labelKey: 'seller.status.active', chipClass: 'bg-primary-100 text-primary-700' };
      case SellerStatus.Pending:
        return { labelKey: 'seller.status.pending', chipClass: 'bg-amber/20 text-neutral-900' };
      case SellerStatus.Rejected:
        return { labelKey: 'seller.status.rejected', chipClass: 'bg-terracotta/10 text-terracotta' };
      case SellerStatus.Suspended:
        return { labelKey: 'seller.status.suspended', chipClass: 'bg-neutral-200 text-neutral-700' };
      default:
        return { labelKey: 'seller.status.draft', chipClass: 'bg-neutral-100 text-neutral-500' };
    }
  }

  protected formatDate(iso: string): string {
    const d = new Date(iso);
    return `${d.getDate()}-${this.i18n.month(d.getMonth())}, ${d.getFullYear()}`;
  }

  private fetch(): void {
    this.loading.set(true);
    this.api.list(this.status(), this.search(), this.page(), this.pageSize).subscribe({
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
