import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '@env/environment';
import { PagedList } from './models/paging.models';
import { AdminOrder, OrderItemStatus, OrderStatus, OrderSummary, PlaceOrderRequest, StoreOrderItem } from './models/order.models';
import { OrderDetails } from './models/order-detail.models';

interface ListFilter {
  field: string;
  logic: string;
  value: string;
  operator: string;
}

function statusFilterBody(status: OrderItemStatus, page: number, pageSize: number): Record<string, unknown> {
  return {
    filters: [{ field: 'Status', logic: 'equals', value: String(status), operator: 'and' }],
    page: Math.max(0, page - 1),
    pageSize,
  };
}

/** Marketplace API — buyurtmalar (mijoz tomoni). */
@Injectable({ providedIn: 'root' })
export class OrdersApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/orders`;

  /** `POST /orders` — savatdan buyurtma yaratish (checkout). Order Id qaytaradi. */
  placeOrder(request: PlaceOrderRequest): Observable<string> {
    return this.http.post<string>(this.baseUrl, request);
  }

  /** `GET /orders/{id}` — buyurtma tafsiloti. */
  getById(orderId: string): Observable<OrderDetails> {
    return this.http.get<OrderDetails>(`${this.baseUrl}/${orderId}`);
  }

  /** `POST /orders/admin/list` — admin: barcha buyurtmalar (status + raqam bo'yicha). */
  getAllOrders(
    status: OrderStatus | null,
    search: string,
    page: number,
    pageSize: number,
  ): Observable<PagedList<AdminOrder>> {
    const filters: ListFilter[] = [];
    if (status) {
      filters.push({ field: 'Status', logic: 'equals', value: String(status), operator: 'and' });
    }
    if (search.trim()) {
      filters.push({ field: 'OrderNumber', logic: 'contains', value: search.trim(), operator: 'and' });
    }

    const body: Record<string, unknown> = { page: Math.max(0, page - 1), pageSize };
    if (filters.length > 0) body['filters'] = filters;

    return this.http.post<PagedList<AdminOrder>>(`${this.baseUrl}/admin/list`, body);
  }

  /** `POST /orders/list` — joriy mijozning buyurtmalari. */
  getMyOrders(): Observable<PagedList<OrderSummary>> {
    return this.http.post<PagedList<OrderSummary>>(`${this.baseUrl}/list`, { pageSize: 100 });
  }

  /** `POST /orders/{id}/cancel` — buyurtmani bekor qilish. */
  cancel(orderId: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${orderId}/cancel`, {});
  }

  /**
   * DEV-only: `POST /dev/orders/{id}/simulate-payment` — kutilayotgan to'lovni "to'langan" deb
   * belgilaydi (Payme/Click ulanmaguncha lifecycle testi uchun). Faqat Development'da mavjud.
   */
  simulatePayment(orderId: string): Observable<void> {
    return this.http.post<void>(`${environment.marketplaceApiUrl}/dev/orders/${orderId}/simulate-payment`, {});
  }

  /** `POST /orders/store-items/list` — barcha elementlar (dashboard agregatlari uchun). */
  getStoreItems(): Observable<PagedList<StoreOrderItem>> {
    return this.http.post<PagedList<StoreOrderItem>>(`${this.baseUrl}/store-items/list`, { pageSize: 100 });
  }

  /** `POST /orders/store-items/list` — status bo'yicha, server pagination bilan (buyurtmalar sahifasi). */
  getStoreItemsByStatus(
    status: OrderItemStatus,
    page: number,
    pageSize: number,
  ): Observable<PagedList<StoreOrderItem>> {
    return this.http.post<PagedList<StoreOrderItem>>(
      `${this.baseUrl}/store-items/list`,
      statusFilterBody(status, page, pageSize),
    );
  }

  /** Status bo'yicha jami soni (tab badge'lari uchun). */
  countByStatus(status: OrderItemStatus): Observable<number> {
    return this.http
      .post<PagedList<StoreOrderItem>>(`${this.baseUrl}/store-items/list`, statusFilterBody(status, 1, 1))
      .pipe(map((result) => result.total));
  }

  /** `PUT /orders/items/{itemId}/status` — buyurtma elementi holatini o'zgartirish (jo'natishda trek raqam). */
  updateItemStatus(
    itemId: string,
    targetStatus: OrderItemStatus,
    trackingNumber?: string | null,
  ): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/items/${itemId}/status`, {
      targetStatus,
      trackingNumber: trackingNumber ?? null,
    });
  }
}
