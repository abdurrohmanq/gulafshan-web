import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { PagedList } from './models/paging.models';
import { PaymentStatus } from './models/order.models';
import { AdminPayment } from './models/payment.models';

interface ListFilter {
  field: string;
  logic: string;
  value: string;
  operator: string;
}

/** Marketplace API — to'lovlar (admin tomoni). */
@Injectable({ providedIn: 'root' })
export class PaymentsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/payments`;

  /** `POST /payments/admin/list` — admin: barcha to'lovlar (status + tranzaksiya ID). */
  getAllPayments(
    status: PaymentStatus | null,
    search: string,
    page: number,
    pageSize: number,
  ): Observable<PagedList<AdminPayment>> {
    const filters: ListFilter[] = [];
    if (status) {
      filters.push({ field: 'Status', logic: 'equals', value: String(status), operator: 'and' });
    }
    if (search.trim()) {
      filters.push({ field: 'ExternalTransactionId', logic: 'contains', value: search.trim(), operator: 'and' });
    }

    const body: Record<string, unknown> = { page: Math.max(0, page - 1), pageSize };
    if (filters.length > 0) body['filters'] = filters;

    return this.http.post<PagedList<AdminPayment>>(`${this.baseUrl}/admin/list`, body);
  }
}
