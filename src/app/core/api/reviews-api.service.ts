import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { PagedList } from './models/paging.models';
import { MyReview } from './models/review.models';

/** Marketplace API — sharhlar (mijoz tomoni). */
@Injectable({ providedIn: 'root' })
export class ReviewsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.marketplaceApiUrl}/reviews`;

  /** `POST /reviews/my/list` — joriy mijoz yozgan sharhlar. */
  getMyReviews(): Observable<PagedList<MyReview>> {
    return this.http.post<PagedList<MyReview>>(`${this.baseUrl}/my/list`, { pageSize: 100 });
  }
}
