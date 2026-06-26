import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '@env/environment';
import { PagedList } from './models/paging.models';
import { CreateSellerRequest, MySellerStatus, SellerApplication, SellerStatus } from './models/seller.models';

function statusFilterBody(status: SellerStatus, page: number, pageSize: number): Record<string, unknown> {
  return {
    filters: [{ field: 'Status', logic: 'equals', value: String(status), operator: 'and' }],
    page: Math.max(0, page - 1),
    pageSize,
  };
}

/** Marketplace API — sotuvchilar. */
@Injectable({ providedIn: 'root' })
export class SellersApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/sellers`;

  /** `POST /sellers` — joriy foydalanuvchi uchun sotuvchi profili (do'kon yaratilgach). Id qaytaradi. */
  create(request: CreateSellerRequest): Observable<string> {
    return this.http.post<string>(this.baseUrl, request);
  }

  /** `GET /sellers/me` — joriy foydalanuvchi arizasi holati. Ariza yo'q bo'lsa 404. */
  getMyStatus(): Observable<MySellerStatus> {
    return this.http.get<MySellerStatus>(`${this.baseUrl}/me`);
  }

  /** `POST /sellers/list` — admin: status bo'yicha, server pagination bilan. */
  listByStatus(status: SellerStatus, page: number, pageSize: number): Observable<PagedList<SellerApplication>> {
    return this.http.post<PagedList<SellerApplication>>(`${this.baseUrl}/list`, statusFilterBody(status, page, pageSize));
  }

  /** `POST /sellers/list` — admin: barcha sotuvchilar (status ixtiyoriy + ism bo'yicha qidiruv). */
  list(
    status: SellerStatus | null,
    search: string,
    page: number,
    pageSize: number,
  ): Observable<PagedList<SellerApplication>> {
    const filters: Record<string, string>[] = [];
    if (status !== null) {
      filters.push({ field: 'Status', logic: 'equals', value: String(status), operator: 'and' });
    }
    if (search.trim()) {
      filters.push({ field: 'FirstName', logic: 'contains', value: search.trim(), operator: 'and' });
    }

    const body: Record<string, unknown> = { page: Math.max(0, page - 1), pageSize };
    if (filters.length > 0) body['filters'] = filters;

    return this.http.post<PagedList<SellerApplication>>(`${this.baseUrl}/list`, body);
  }

  /** Status bo'yicha jami soni (tab badge'lari uchun). */
  countByStatus(status: SellerStatus): Observable<number> {
    return this.http
      .post<PagedList<SellerApplication>>(`${this.baseUrl}/list`, statusFilterBody(status, 1, 1))
      .pipe(map((result) => result.total));
  }

  /** `POST /sellers/{id}/approve` — admin: arizani tasdiqlash (Active + do'kon faollashadi). */
  approve(sellerId: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${sellerId}/approve`, {});
  }

  /** `POST /sellers/{id}/reject` — admin: arizani rad etish (sabab bilan). */
  reject(sellerId: string, reason: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${sellerId}/reject`, { reason });
  }
}
