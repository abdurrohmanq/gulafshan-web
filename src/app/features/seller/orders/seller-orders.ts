import { Component, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { OrdersApiService } from '@core/api/orders-api.service';
import { OrderItemStatus, StoreOrderItem } from '@core/api/models/order.models';
import { UiButton } from '@shared/ui/button/button';
import { UiPaginator } from '@shared/ui/paginator/paginator';
import { PricePipe } from '@shared/pipes/price.pipe';

interface OrderGroup {
  orderId: string;
  orderNumber: string;
  placedAtUtc: string;
  city: string;
  district: string;
  items: StoreOrderItem[];
  total: number;
}

interface StatusTab {
  status: OrderItemStatus;
  label: string;
}

const TABS: readonly StatusTab[] = [
  { status: OrderItemStatus.Pending, label: 'Yangi' },
  { status: OrderItemStatus.Processing, label: 'Tayyorlanmoqda' },
  { status: OrderItemStatus.Shipped, label: "Jo'natilgan" },
  { status: OrderItemStatus.Delivered, label: 'Yetkazilgan' },
  { status: OrderItemStatus.Cancelled, label: 'Bekor qilingan' },
];

const PAGE_SIZE = 10;

const UZ_MONTHS = [
  'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
  'iyul', 'avgust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr',
];

/**
 * Sotuvchi buyurtmalari: status tablari (server pagination) + buyurtma kartalari (faqat o'z itemlari).
 * Oqim: Yangi → Tayyorlanmoqda → Jo'natilgan → Yetkazilgan. Bekor — faqat istisno.
 */
@Component({
  selector: 'app-seller-orders',
  imports: [UiButton, UiPaginator, PricePipe],
  templateUrl: './seller-orders.html',
})
export class SellerOrders {
  private readonly ordersApi = inject(OrdersApiService);

  protected readonly status = OrderItemStatus;
  protected readonly tabs = TABS;
  protected readonly pageSize = PAGE_SIZE;

  protected readonly items = signal<StoreOrderItem[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(true);
  protected readonly activeTab = signal<OrderItemStatus>(OrderItemStatus.Pending);
  protected readonly page = signal(1);
  protected readonly busyOrderId = signal<string | null>(null);
  protected readonly trackingInputs = signal<Record<string, string>>({});
  protected readonly counts = signal<Record<number, number>>({});

  /** Joriy sahifadagi itemlar buyurtma bo'yicha guruhlanadi (hammasi bir xil statusda). */
  protected readonly groups = computed<OrderGroup[]>(() => {
    const map = new Map<string, StoreOrderItem[]>();
    for (const item of this.items()) {
      const list = map.get(item.orderId) ?? [];
      list.push(item);
      map.set(item.orderId, list);
    }
    return [...map.entries()].map(([orderId, items]) => ({
      orderId,
      orderNumber: items[0].orderNumber,
      placedAtUtc: items[0].placedAtUtc,
      city: items[0].cityName,
      district: items[0].district,
      items,
      total: items.reduce((sum, i) => sum + i.totalPrice, 0),
    }));
  });

  constructor() {
    this.loadCounts();
    this.fetch();
  }

  protected count(status: OrderItemStatus): number {
    return this.counts()[status] ?? 0;
  }

  protected selectTab(status: OrderItemStatus): void {
    if (status === this.activeTab()) return;
    this.activeTab.set(status);
    this.page.set(1);
    this.fetch();
  }

  protected onPage(page: number): void {
    this.page.set(page);
    this.fetch();
  }

  protected trackingValue(orderId: string): string {
    return this.trackingInputs()[orderId] ?? '';
  }

  protected onTrackingInput(orderId: string, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.trackingInputs.update((map) => ({ ...map, [orderId]: value }));
  }

  protected startProcessing(group: OrderGroup): void {
    this.bulkUpdate(group, OrderItemStatus.Processing);
  }

  protected ship(group: OrderGroup): void {
    const tracking = this.trackingValue(group.orderId).trim();
    if (!tracking) return;
    this.bulkUpdate(group, OrderItemStatus.Shipped, tracking);
  }

  protected deliver(group: OrderGroup): void {
    this.bulkUpdate(group, OrderItemStatus.Delivered);
  }

  protected cancel(group: OrderGroup): void {
    if (!confirm("Buyurtma bekor qilinsinmi? Bu faqat mahsulot mavjud bo'lmaganda ishlatiladi va reytingga ta'sir qiladi.")) {
      return;
    }
    this.bulkUpdate(group, OrderItemStatus.Cancelled);
  }

  protected formatDate(iso: string): string {
    const d = new Date(iso);
    const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    return `${d.getDate()}-${UZ_MONTHS[d.getMonth()]}, ${time}`;
  }

  private bulkUpdate(group: OrderGroup, target: OrderItemStatus, tracking?: string): void {
    this.busyOrderId.set(group.orderId);
    forkJoin(
      group.items.map((item) => this.ordersApi.updateItemStatus(item.id, target, tracking)),
    ).subscribe({
      next: () => {
        // Oxirgi karta o'tib ketsa, oldingi sahifaga.
        if (this.groups().length === 1 && this.page() > 1) this.page.update((p) => p - 1);
        this.loadCounts();
        this.fetch();
      },
      error: () => this.busyOrderId.set(null),
    });
  }

  private loadCounts(): void {
    forkJoin(TABS.map((tab) => this.ordersApi.countByStatus(tab.status))).subscribe({
      next: (totals) => {
        const map: Record<number, number> = {};
        TABS.forEach((tab, i) => (map[tab.status] = totals[i]));
        this.counts.set(map);
      },
    });
  }

  private fetch(): void {
    this.loading.set(true);
    this.ordersApi.getStoreItemsByStatus(this.activeTab(), this.page(), this.pageSize).subscribe({
      next: (result) => {
        this.items.set(result.data);
        this.total.set(result.total);
        this.busyOrderId.set(null);
        this.loading.set(false);
      },
      error: () => {
        this.items.set([]);
        this.total.set(0);
        this.busyOrderId.set(null);
        this.loading.set(false);
      },
    });
  }
}
