import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { OrdersApiService } from '@core/api/orders-api.service';
import { OrderDetails } from '@core/api/models/order-detail.models';
import { OrderStatus, PaymentStatus } from '@core/api/models/order.models';
import { I18nService } from '@core/i18n/i18n.service';

import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

interface StatusBadge {
  labelKey: string;
  chipClass: string;
}

/**
 * Buyurtma tafsiloti `/orders/:id` — checkout'dan keyingi tasdiq sahifasi.
 * `?placed=1` bilan kelganda muvaffaqiyat banneri ko'rsatiladi.
 */
@Component({
  selector: 'app-order-detail',
  imports: [RouterLink, PricePipe, TranslatePipe],
  templateUrl: './order-detail.html',
})
export class OrderDetail {
  private readonly ordersApi = inject(OrdersApiService);
  private readonly i18n = inject(I18nService);

  readonly id = input.required<string>();
  readonly placed = input<string>();

  protected readonly order = signal<OrderDetails | null>(null);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);

  protected readonly justPlaced = computed(() => this.placed() === '1');

  constructor() {
    effect(() => {
      const id = this.id();
      if (id) this.load(id);
    });
  }

  private load(id: string): void {
    this.loading.set(true);
    this.notFound.set(false);
    this.ordersApi.getById(id).subscribe({
      next: (order) => {
        this.order.set(order);
        this.loading.set(false);
      },
      error: () => {
        this.notFound.set(true);
        this.loading.set(false);
      },
    });
  }

  protected statusBadge(status: OrderStatus): StatusBadge {
    switch (status) {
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

  protected readonly isPaid = computed(() => this.order()?.paymentStatus === PaymentStatus.Paid);

  protected fullAddress(order: OrderDetails): string {
    return `${order.cityName}, ${order.district}, ${order.street}, ${order.houseNumber}`;
  }

  protected formatDate(iso: string): string {
    const d = new Date(iso);
    const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    return `${d.getDate()}-${this.i18n.month(d.getMonth())}, ${time}`;
  }
}
