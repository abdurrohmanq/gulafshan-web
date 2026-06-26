import { Component, inject, signal } from '@angular/core';
import { CustomersApiService } from '@core/api/customers-api.service';
import { AdminCustomer } from '@core/api/models/customer.models';
import { UiPaginator } from '@shared/ui/paginator/paginator';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { I18nService } from '@core/i18n/i18n.service';

const PAGE_SIZE = 15;

/** Admin — xaridorlar katalogi: ism qidiruv + buyurtmalar soni + pagination. */
@Component({
  selector: 'app-admin-customers',
  imports: [UiPaginator, TranslatePipe],
  templateUrl: './admin-customers.html',
})
export class AdminCustomers {
  private readonly api = inject(CustomersApiService);
  private readonly i18n = inject(I18nService);

  protected readonly pageSize = PAGE_SIZE;

  protected readonly items = signal<AdminCustomer[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(true);
  protected readonly page = signal(1);
  protected readonly search = signal('');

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

  protected onPage(page: number): void {
    this.page.set(page);
    this.fetch();
  }

  protected fullName(customer: AdminCustomer): string {
    return `${customer.firstName} ${customer.lastName}`.trim();
  }

  protected formatDate(iso: string): string {
    const d = new Date(iso);
    return `${d.getDate()}-${this.i18n.month(d.getMonth())}, ${d.getFullYear()}`;
  }

  private fetch(): void {
    this.loading.set(true);
    this.api.getAllCustomers(this.search(), this.page(), this.pageSize).subscribe({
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
