import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { SellerStatusService } from '@core/seller/seller-status.service';
import { OrdersApiService } from '@core/api/orders-api.service';
import { InquiriesApiService } from '@core/api/inquiries-api.service';
import { ProductsApiService } from '@core/api/products-api.service';
import { OrderItemStatus, StoreOrderItem } from '@core/api/models/order.models';
import { InquirySummary } from '@core/api/models/inquiry.models';
import { PricePipe } from '@shared/pipes/price.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { I18nService } from '@core/i18n/i18n.service';

interface ItemBadge {
  labelKey: string;
  chipClass: string;
  dotClass: string;
}

/** Sotuvchi paneli bosh sahifasi: salomlashish + stat kartalar + so'nggi buyurtmalar. Dizayn: seller-dashboard.jsx. */
@Component({
  selector: 'app-seller-dashboard',
  imports: [RouterLink, PricePipe, TranslatePipe],
  templateUrl: './seller-dashboard.html',
})
export class SellerDashboard {
  private readonly auth = inject(AuthService);
  protected readonly sellerStatus = inject(SellerStatusService);
  private readonly ordersApi = inject(OrdersApiService);
  private readonly inquiriesApi = inject(InquiriesApiService);
  private readonly productsApi = inject(ProductsApiService);
  private readonly i18n = inject(I18nService);

  protected readonly storeItems = signal<StoreOrderItem[]>([]);
  protected readonly inquiries = signal<InquirySummary[]>([]);
  protected readonly productCount = signal<number | null>(null);
  protected readonly ordersLoading = signal(true);

  private productsRequested = false;

  protected readonly greetingName = computed(() => {
    const name = this.auth.currentUser()?.fullName?.trim();
    return name ? name.split(/\s+/)[0] : this.i18n.t('sellerDash.defaultName');
  });

  protected readonly today = computed(() => {
    const d = new Date();
    return `${d.getDate()}-${this.i18n.month(d.getMonth())} · ${this.i18n.weekday(d.getDay())}`;
  });

  /** Bugun joylashtirilgan (bekor qilinmagan) elementlar summasi. */
  protected readonly todaySales = computed(() => {
    const now = new Date();
    return this.storeItems()
      .filter((item) => item.status !== OrderItemStatus.Cancelled && this.isSameDay(new Date(item.placedAtUtc), now))
      .reduce((sum, item) => sum + item.totalPrice, 0);
  });

  protected readonly newOrders = computed(
    () => this.storeItems().filter((item) => item.status === OrderItemStatus.Pending).length,
  );

  protected readonly unanswered = computed(
    () => this.inquiries().filter((inquiry) => !inquiry.isAnswered).length,
  );

  protected readonly recentItems = computed(() =>
    [...this.storeItems()]
      .sort((a, b) => new Date(b.placedAtUtc).getTime() - new Date(a.placedAtUtc).getTime())
      .slice(0, 6),
  );

  constructor() {
    this.sellerStatus.load();
    this.loadOrders();
    this.loadInquiries();

    effect(() => {
      const storeId = this.sellerStatus.status()?.storeId;
      if (storeId && !this.productsRequested) {
        this.productsRequested = true;
        this.loadProductCount(storeId);
      }
    });
  }

  private loadOrders(): void {
    this.ordersLoading.set(true);
    this.ordersApi.getStoreItems().subscribe({
      next: (result) => {
        this.storeItems.set(result.data);
        this.ordersLoading.set(false);
      },
      error: () => {
        this.storeItems.set([]);
        this.ordersLoading.set(false);
      },
    });
  }

  private loadInquiries(): void {
    this.inquiriesApi.getStoreInquiries().subscribe({
      next: (result) => this.inquiries.set(result.data),
      error: () => this.inquiries.set([]),
    });
  }

  private loadProductCount(storeId: string): void {
    this.productsApi.search({ storeId, pageSize: 1 }).subscribe({
      next: (result) => this.productCount.set(result.items.total),
      error: () => this.productCount.set(0),
    });
  }

  protected itemBadge(status: OrderItemStatus): ItemBadge {
    switch (status) {
      case OrderItemStatus.Processing:
        return { labelKey: 'orderItem.badge.processing', chipClass: 'bg-neutral-100 text-neutral-700', dotClass: 'bg-neutral-500' };
      case OrderItemStatus.Shipped:
        return { labelKey: 'orderItem.badge.shipped', chipClass: 'bg-amber/20 text-neutral-900', dotClass: 'bg-amber' };
      case OrderItemStatus.Delivered:
        return { labelKey: 'orderItem.badge.delivered', chipClass: 'bg-primary-100 text-primary-700', dotClass: 'bg-primary-500' };
      case OrderItemStatus.Cancelled:
        return { labelKey: 'orderItem.badge.cancelled', chipClass: 'bg-terracotta/10 text-terracotta', dotClass: 'bg-terracotta' };
      default:
        return { labelKey: 'orderItem.badge.pending', chipClass: 'bg-neutral-100 text-neutral-700', dotClass: 'bg-neutral-500' };
    }
  }

  protected itemTime(iso: string): string {
    const d = new Date(iso);
    if (this.isSameDay(d, new Date())) {
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }
    return `${d.getDate()}-${this.i18n.month(d.getMonth())}`;
  }

  private isSameDay(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }
}
