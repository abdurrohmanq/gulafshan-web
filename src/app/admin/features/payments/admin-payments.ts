import { Component, inject, signal } from '@angular/core';
import { PaymentsApiService } from '@core/api/payments-api.service';
import { PaymentMethod, PaymentStatus } from '@core/api/models/order.models';
import { AdminPayment, PaymentType } from '@core/api/models/payment.models';
import { UiPaginator } from '@shared/ui/paginator/paginator';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { I18nService } from '@core/i18n/i18n.service';

const PAGE_SIZE = 15;

interface StatusTab {
  value: PaymentStatus | null;
  labelKey: string;
}

interface StatusBadge {
  labelKey: string;
  chipClass: string;
}

const STATUS_TABS: readonly StatusTab[] = [
  { value: null, labelKey: 'adminPayments.tab.all' },
  { value: PaymentStatus.Paid, labelKey: 'payment.status.paid' },
  { value: PaymentStatus.Pending, labelKey: 'payment.status.pending' },
  { value: PaymentStatus.Failed, labelKey: 'payment.status.failed' },
  { value: PaymentStatus.Refunded, labelKey: 'payment.status.refunded' },
];

const METHOD_LABELS: { [k: number]: string } = {
  [PaymentMethod.Click]: 'payment.method.click',
  [PaymentMethod.Payme]: 'payment.method.payme',
  [PaymentMethod.Uzum]: 'payment.method.uzum',
  [PaymentMethod.Cash]: 'payment.method.cash',
};

/** Admin — barcha to'lovlar: status tab'lari + tranzaksiya ID qidiruv + pagination. */
@Component({
  selector: 'app-admin-payments',
  imports: [UiPaginator, PricePipe, TranslatePipe],
  templateUrl: './admin-payments.html',
})
export class AdminPayments {
  private readonly api = inject(PaymentsApiService);
  private readonly i18n = inject(I18nService);

  protected readonly pageSize = PAGE_SIZE;
  protected readonly statusTabs = STATUS_TABS;

  protected readonly items = signal<AdminPayment[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(true);
  protected readonly page = signal(1);
  protected readonly search = signal('');
  protected readonly status = signal<PaymentStatus | null>(null);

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

  protected selectStatus(value: PaymentStatus | null): void {
    this.status.set(value);
    this.page.set(1);
    this.fetch();
  }

  protected onPage(page: number): void {
    this.page.set(page);
    this.fetch();
  }

  protected methodLabel(method: PaymentMethod): string {
    return METHOD_LABELS[method] ?? 'payment.method.cash';
  }

  protected isRefund(payment: AdminPayment): boolean {
    return payment.type === PaymentType.Refund;
  }

  protected statusBadge(status: PaymentStatus): StatusBadge {
    switch (status) {
      case PaymentStatus.Paid:
        return { labelKey: 'payment.status.paid', chipClass: 'bg-primary-100 text-primary-700' };
      case PaymentStatus.Failed:
        return { labelKey: 'payment.status.failed', chipClass: 'bg-terracotta/10 text-terracotta' };
      case PaymentStatus.Refunded:
        return { labelKey: 'payment.status.refunded', chipClass: 'bg-neutral-100 text-neutral-700' };
      default:
        return { labelKey: 'payment.status.pending', chipClass: 'bg-amber/20 text-neutral-900' };
    }
  }

  protected formatDate(iso: string): string {
    const d = new Date(iso);
    const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    return `${d.getDate()}-${this.i18n.month(d.getMonth())}, ${time}`;
  }

  private fetch(): void {
    this.loading.set(true);
    this.api.getAllPayments(this.status(), this.search(), this.page(), this.pageSize).subscribe({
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
