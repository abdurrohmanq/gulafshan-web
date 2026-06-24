import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { PagedList } from './models/paging.models';
import { MyReview, ProductReview } from './models/review.models';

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

  /** `POST /reviews` — yangi sharh yozish (auth talab qilinadi). */
  createReview(productId: string, rating: number, comment: string | null): Observable<string> {
    return this.http.post<string>(this.baseUrl, { productId, rating, comment });
  }
}
