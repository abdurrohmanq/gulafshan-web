import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { PagedList } from './models/paging.models';
import { AdminReview, MyReview, ProductReview, ReviewStatus } from './models/review.models';

/** Marketplace API — sharhlar (mijoz tomoni). */
@Injectable({ providedIn: 'root' })
export class ReviewsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/reviews`;
  private readonly productsUrl = `${environment.marketplaceApiUrl}/products`;

  /** `POST /reviews/my/list` — joriy mijoz yozgan sharhlar. */
  getMyReviews(): Observable<PagedList<MyReview>> {
    return this.http.post<PagedList<MyReview>>(`${this.baseUrl}/my/list`, { pageSize: 100 });
  }

  /** `POST /products/{id}/reviews/list` — mahsulot sharhlari (tasdiqlangan). */
  getProductReviews(productId: string, page = 1, pageSize = 8): Observable<PagedList<ProductReview>> {
    return this.http.post<PagedList<ProductReview>>(
      `${this.productsUrl}/${productId}/reviews/list`,
      { page: page - 1, pageSize },
    );
  }

  /**
   * `POST /reviews` — yetkazilgan buyurtma elementiga sharh yozish (verified purchase).
   * Faqat sotib olingan (Delivered) element uchun ruxsat beriladi.
   */
  createReview(orderItemId: string, rating: number, comment: string | null): Observable<string> {
    return this.http.post<string>(this.baseUrl, { orderItemId, rating, comment });
  }

  // ── Admin moderatsiyasi ──

  /** `POST /reviews/admin/list` — barcha sharhlar (ixtiyoriy status filtri). */
  getForAdmin(status: ReviewStatus | null, page = 1, pageSize = 50): Observable<PagedList<AdminReview>> {
    const body: Record<string, unknown> = { page: Math.max(0, page - 1), pageSize };
    if (status !== null) body['status'] = status;
    return this.http.post<PagedList<AdminReview>>(`${this.baseUrl}/admin/list`, body);
  }

  /** `POST /reviews/{id}/reject` — nomaqbul sharhni yashirish. */
  hideReview(id: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${id}/reject`, {});
  }

  /** `POST /reviews/{id}/approve` — yashirilgan sharhni qayta ko'rsatish. */
  showReview(id: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${id}/approve`, {});
  }
}
