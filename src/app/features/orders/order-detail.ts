import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { OrdersApiService } from '@core/api/orders-api.service';
import { OrderDetails, OrderItem } from '@core/api/models/order-detail.models';
import { OrderItemStatus, OrderStatus, PaymentStatus } from '@core/api/models/order.models';
import { I18nService } from '@core/i18n/i18n.service';
import { environment } from '@env/environment';

import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { RefundRequestDialog } from './refund-request-dialog';
import { ReviewDialog } from './review-dialog';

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
  imports: [RouterLink, PricePipe, TranslatePipe, RefundRequestDialog, ReviewDialog],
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

  /** DEV rejimi — "To'lovni simulyatsiya qilish" tugmasi faqat shu paytda ko'rinadi. */
  protected readonly isDev = !environment.production;
  protected readonly simulating = signal(false);

  /** Test to'lovi mumkinmi: DEV + to'lanmagan + bekor qilinmagan. */
  protected readonly canSimulatePay = computed(() => {
    const o = this.order();
    return this.isDev && !!o
      && o.paymentStatus === PaymentStatus.Pending
      && o.status !== OrderStatus.Cancelled;
  });

  /** DEV: to'lovni simulyatsiya qiladi (Payme callback o'rniga), so'ng buyurtmani qayta yuklaydi. */
  protected simulatePay(): void {
    const id = this.id();
    if (!id || this.simulating()) return;
    this.simulating.set(true);
    this.ordersApi.simulatePayment(id).subscribe({
      next: () => { this.simulating.set(false); this.load(id); },
      error: () => this.simulating.set(false),
    });
  }

  /** Refund dialogi ochilgan element (yoki null). */
  protected readonly refundItem = signal<OrderItem | null>(null);
  /** Shu sessiyada refund so'rovi yuborilgan element id'lari. */
  protected readonly requestedItems = signal<ReadonlySet<string>>(new Set());

  /** Sharh dialogi ochilgan element (yoki null). */
  protected readonly reviewItem = signal<OrderItem | null>(null);
  /** Shu sessiyada sharh yozilgan element id'lari (HasReview'dan tashqari). */
  protected readonly reviewedItems = signal<ReadonlySet<string>>(new Set());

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

  /** Element (item) holati uchun rangli badge — seller o'zgartirganda mijoz ko'radi. */
  protected itemStatusBadge(status: OrderItemStatus): StatusBadge {
    switch (status) {
      case OrderItemStatus.Processing:
        return { labelKey: 'order.itemStatus.processing', chipClass: 'bg-amber/20 text-neutral-900' };
      case OrderItemStatus.Shipped:
        return { labelKey: 'order.itemStatus.shipped', chipClass: 'bg-sage/30 text-neutral-900' };
      case OrderItemStatus.Delivered:
        return { labelKey: 'order.itemStatus.delivered', chipClass: 'bg-primary-100 text-primary-700' };
      case OrderItemStatus.Cancelled:
        return { labelKey: 'order.itemStatus.cancelled', chipClass: 'bg-terracotta/10 text-terracotta' };
      default:
        return { labelKey: 'order.itemStatus.pending', chipClass: 'bg-neutral-100 text-neutral-600' };
    }
  }

  /** Yetkazilgan va hali so'rov yuborilmagan element uchun "Qaytarish" tugmasi ko'rinadi. */
  protected canRefund(item: OrderItem): boolean {
    return item.status === OrderItemStatus.Delivered && !this.requestedItems().has(item.id);
  }

  protected openRefund(item: OrderItem): void {
    this.refundItem.set(item);
  }

  protected closeRefund(): void {
    this.refundItem.set(null);
  }

  protected onRefundSubmitted(): void {
    const item = this.refundItem();
    if (item) this.requestedItems.update((set) => new Set(set).add(item.id));
    this.refundItem.set(null);
  }

  /** Yetkazilgan va hali sharh yozilmagan element uchun "Sharh yozish" tugmasi ko'rinadi. */
  protected canReview(item: OrderItem): boolean {
    return item.status === OrderItemStatus.Delivered
      && !item.hasReview
      && !this.reviewedItems().has(item.id);
  }

  /** Yetkazilgan element uchun sharh allaqachon yozilganmi (badge ko'rsatish uchun). */
  protected reviewDone(item: OrderItem): boolean {
    return item.status === OrderItemStatus.Delivered
      && (item.hasReview || this.reviewedItems().has(item.id));
  }

  protected openReview(item: OrderItem): void {
    this.reviewItem.set(item);
  }

  protected closeReview(): void {
    this.reviewItem.set(null);
  }

  protected onReviewSubmitted(): void {
    const item = this.reviewItem();
    if (item) this.reviewedItems.update((set) => new Set(set).add(item.id));
    this.reviewItem.set(null);
  }

  protected fullAddress(order: OrderDetails): string {
    return `${order.cityName}, ${order.district}, ${order.street}, ${order.houseNumber}`;
  }

  protected formatDate(iso: string): string {
    const d = new Date(iso);
    const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    return `${d.getDate()}-${this.i18n.month(d.getMonth())}, ${time}`;
  }
}
