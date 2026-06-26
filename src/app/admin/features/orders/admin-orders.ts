import { Component, inject, signal } from '@angular/core';
import { OrdersApiService } from '@core/api/orders-api.service';
import { AdminOrder, OrderStatus, PaymentStatus } from '@core/api/models/order.models';
import { UiPaginator } from '@shared/ui/paginator/paginator';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { I18nService } from '@core/i18n/i18n.service';

const PAGE_SIZE = 15;

interface StatusTab {
  value: OrderStatus | null;
  labelKey: string;
}

interface StatusBadge {
  labelKey: string;
  chipClass: string;
}

const STATUS_TABS: readonly StatusTab[] = [
  { value: null, labelKey: 'adminOrders.tab.all' },
  { value: OrderStatus.Pending, labelKey: 'order.badge.confirming' },
  { value: OrderStatus.Confirmed, labelKey: 'order.badge.preparing' },
  { value: OrderStatus.Shipped, labelKey: 'order.badge.shipped' },
  { value: OrderStatus.Delivered, labelKey: 'order.badge.delivered' },
  { value: OrderStatus.Cancelled, labelKey: 'order.badge.cancelled' },
];

/** Admin — barcha buyurtmalar: status tab'lari + raqam bo'yicha qidiruv + pagination. */
@Component({
  selector: 'app-admin-orders',
  imports: [UiPaginator, PricePipe, TranslatePipe],
  templateUrl: './admin-orders.html',
})
export class AdminOrders {
  private readonly api = inject(OrdersApiService);
  private readonly i18n = inject(I18nService);

  protected readonly pageSize = PAGE_SIZE;
  protected readonly statusTabs = STATUS_TABS;

  protected readonly items = signal<AdminOrder[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(true);
  protected readonly page = signal(1);
  protected readonly search = signal('');
  protected readonly status = signal<OrderStatus | null>(null);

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

  protected selectStatus(value: OrderStatus | null): void {
    this.status.set(value);
    this.page.set(1);
    this.fetch();
  }

  protected onPage(page: number): void {
    this.page.set(page);
    this.fetch();
  }

  protected statusBadge(order: AdminOrder): StatusBadge {
    switch (order.status) {
      case OrderStatus.Cancelled:
        return { labelKey: 'order.badge.cancelled', chipClass: 'bg-terracotta/10 text-terracotta' };
      case OrderStatus.Confirmed:
        return { labelKey: 'order.badge.preparing', chipClass: 'bg-neutral-100 text-neutral-700' };
      case OrderStatus.Shipped:
        return { labelKey: 'order.badge.shipped', chipClass: 'bg-amber/20 text-neutral-900' };
      case OrderStatus.Delivered:
        return { labelKey: 'order.badge.delivered', chipClass: 'bg-primary-100 text-primary-700' };
      default:
        return { labelKey: 'order.badge.confirming', chipClass: 'bg-neutral-100 text-neutral-700' };
    }
  }

  protected isPaid(order: AdminOrder): boolean {
    return order.paymentStatus === PaymentStatus.Paid;
  }

  protected formatDate(iso: string): string {
    const d = new Date(iso);
    const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    return `${d.getDate()}-${this.i18n.month(d.getMonth())}, ${time}`;
  }

  private fetch(): void {
    this.loading.set(true);
    this.api.getAllOrders(this.status(), this.search(), this.page(), this.pageSize).subscribe({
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
